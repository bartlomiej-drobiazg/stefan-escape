window.StefanGame = window.StefanGame || {};

(function (SG) {
  'use strict';

  var CFG = SG.CONFIG;
  var T = CFG.TILE;
  var W = CFG.WIDTH;
  var H = CFG.HEIGHT;
  var PH = CFG.PHYSICS;
  var SPR = SG.sprites;
  var PHY = SG.physics;
  var AUD = SG.audio;

  // Stany gry
  var STATES = {
    MENU: 'MENU',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    LEVEL_COMPLETE: 'LEVEL_COMPLETE',
    GAME_OVER: 'GAME_OVER',
    VICTORY: 'VICTORY'
  };

  // Elementy DOM
  var canvas = document.getElementById('game-canvas');
  var ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  var dom = {
    hud: document.getElementById('hud'),
    hearts: document.querySelectorAll('#hud-hearts .heart'),
    hudLevel: document.getElementById('hud-level'),
    hudCanes: document.getElementById('hud-canes'),
    hudTimer: document.getElementById('hud-timer'),
    btnMute: document.getElementById('btn-mute'),
    btnMuteMenu: document.getElementById('btn-mute-menu'),
    btnRestartHud: document.getElementById('btn-restart-hud'),
    btnPauseHud: document.getElementById('btn-pause-hud'),

    banner: document.getElementById('level-banner'),
    bannerNum: document.getElementById('level-banner-num'),
    bannerName: document.getElementById('level-banner-name'),

    overlayMenu: document.getElementById('overlay-menu'),
    overlayPause: document.getElementById('overlay-pause'),
    overlayComplete: document.getElementById('overlay-level-complete'),
    overlayGameOver: document.getElementById('overlay-game-over'),
    overlayVictory: document.getElementById('overlay-victory'),

    pauseLevelName: document.getElementById('pause-level-name'),
    completeTitle: document.getElementById('complete-title'),
    completeCanes: document.getElementById('complete-canes'),
    completeTime: document.getElementById('complete-time'),
    victoryTime: document.getElementById('victory-time'),
    victoryCanes: document.getElementById('victory-canes'),

    btnPlay: document.getElementById('btn-play'),
    btnResume: document.getElementById('btn-resume'),
    btnPauseRestart: document.getElementById('btn-pause-restart'),
    btnPauseMenu: document.getElementById('btn-pause-menu'),
    btnNextLevel: document.getElementById('btn-next-level'),
    btnCompleteReplay: document.getElementById('btn-complete-replay'),
    btnRetry: document.getElementById('btn-retry'),
    btnGameoverMenu: document.getElementById('btn-gameover-menu'),
    btnPlayAgain: document.getElementById('btn-play-again'),
    btnVictoryMenu: document.getElementById('btn-victory-menu')
  };

  // Stan uruchomieniowy
  var state = STATES.MENU;
  var currentLevelIndex = 0;
  var level = null;
  var player = null;
  var hearts = CFG.MAX_HEARTS;
  var levelTime = 0;
  var totalTime = 0;
  var levelBestCanes = []; // najlepsza liczba lasek na każdym ukończonym poziomie (dla sumy X/30)
  var hazards = [];
  var spawners = [];
  var reindeers = [];
  var particles = [];
  var snowflakes = [];
  var globalTime = 0;
  var shakeTimer = 0;
  var shakeStrength = 0;
  var bannerTimeout = null;
  var lastFrameTime = 0;

  // Stan wejścia klawiatury
  var keys = {
    left: false,
    right: false,
    jumpHold: false,
    interactHold: false
  };
  var inputEdges = {
    jumpPressed: false,
    jumpReleased: false,
    interactPressed: false
  };

  // Inicjalizacja płatków śniegu (tło finału i menu)
  function initSnowflakes() {
    snowflakes = [];
    for (var i = 0; i < 70; i++) {
      snowflakes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        speed: 14 + Math.random() * 26,
        drift: 6 + Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
        size: Math.random() < 0.28 ? 2 : 1,
        a: 0.45 + Math.random() * 0.55
      });
    }
  }

  function formatTime(sec) {
    var s = Math.max(0, Math.floor(sec));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
  }

  /** Klonuje definicję poziomu do czystego stanu roboczego */
  function loadLevel(index, keepTotalTime) {
    var def = SG.LEVELS[index];
    currentLevelIndex = index;

    if (!keepTotalTime) {
      totalTime = 0;
      levelBestCanes = new Array(SG.LEVELS.length).fill(0);
    }

    // Zbuduj siatkę znaków o wymiarach dokładnie 17×30
    var grid = [];
    for (var r = 0; r < CFG.ROWS; r++) {
      var raw = def.tilemap[r] || '';
      var padded = raw.length < CFG.COLS
        ? raw + ' '.repeat(CFG.COLS - raw.length)
        : raw.slice(0, CFG.COLS);
      grid.push(padded.split(''));
    }

    level = {
      id: def.id,
      name: def.name,
      theme: def.theme || 0,
      grid: grid,
      exit: { x: def.exit.x, y: def.exit.y },
      crates: (def.crates || []).map(function (c) {
        return {
          x: c.x * T + (T - PH.CRATE_W) / 2,
          y: c.y * T + (T - PH.CRATE_H),
          w: PH.CRATE_W,
          h: PH.CRATE_H,
          vy: 0,
          grounded: true
        };
      }),
      levers: (def.levers || []).map(function (lv) {
        return {
          x: lv.x,
          y: lv.y,
          link: lv.link || 'gold',
          active: Boolean(lv.active)
        };
      }),
      buttons: (def.buttons || []).map(function (b) {
        return {
          x: b.x,
          y: b.y,
          link: b.link || 'cyan',
          pressed: false
        };
      }),
      gates: (def.gates || []).map(function (g) {
        var open = Boolean(g.openByDefault);
        return {
          x: g.x,
          y: g.y,
          height: g.height || 2,
          link: g.link || 'gold',
          openByDefault: open,
          isOpen: open,
          openAmount: open ? 1 : 0
        };
      }),
      conveyors: (def.conveyors || []).map(function (cv) {
        return {
          x: cv.x,
          y: cv.y,
          width: cv.width,
          baseDir: cv.dir || 1,
          dir: cv.dir || 1,
          link: cv.link || null
        };
      }),
      canes: (def.canes || []).map(function (cn) {
        return {
          x: cn.x,
          y: cn.y,
          collected: false
        };
      })
    };

    // Spawnerzy spadających przedmiotów
    spawners = (def.spawners || []).map(function (sp) {
      return {
        x: sp.x,
        y: sp.y,
        type: sp.type || 'block',
        interval: sp.interval || 3.2,
        timer: sp.initialDelay != null ? sp.initialDelay : 1.5
      };
    });

    hazards = [];
    reindeers = (SG.reindeer && def.reindeerSpawns)
      ? SG.reindeer.createList(def.reindeerSpawns)
      : [];
    particles = [];

    player = {
      x: def.player.x * T + (T - PH.PLAYER_W) / 2,
      y: def.player.y * T + (T - PH.PLAYER_H),
      w: PH.PLAYER_W,
      h: PH.PLAYER_H,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      invulnTimer: 0,
      knockbackTimer: 0,
      pushing: false,
      grabbing: false,
      grabbedCrate: null
    };

    hearts = CFG.MAX_HEARTS;
    levelTime = 0;
    shakeTimer = 0;
    shakeStrength = 0;
    inputEdges.jumpPressed = false;
    inputEdges.jumpReleased = false;
    inputEdges.interactPressed = false;

    recomputeLinks();
    updateHUD(false);
    showLevelBanner(def);
  }

  function showLevelBanner(def) {
    if (bannerTimeout) clearTimeout(bannerTimeout);
    dom.bannerNum.textContent = 'POZIOM ' + def.id + '/' + SG.LEVELS.length;
    dom.bannerName.textContent = def.name;
    dom.banner.classList.remove('hidden');
    // Restart animacji CSS
    void dom.banner.offsetWidth;
    dom.banner.style.animation = 'none';
    void dom.banner.offsetWidth;
    dom.banner.style.animation = '';
    bannerTimeout = setTimeout(function () {
      dom.banner.classList.add('hidden');
    }, CFG.LEVEL_BANNER_TIME * 1000);
  }

  function setState(newState) {
    state = newState;

    dom.overlayMenu.classList.toggle('hidden', newState !== STATES.MENU);
    dom.overlayPause.classList.toggle('hidden', newState !== STATES.PAUSED);
    dom.overlayComplete.classList.toggle('hidden', newState !== STATES.LEVEL_COMPLETE);
    dom.overlayGameOver.classList.toggle('hidden', newState !== STATES.GAME_OVER);
    dom.overlayVictory.classList.toggle('hidden', newState !== STATES.VICTORY);

    var showHud = newState !== STATES.MENU && newState !== STATES.VICTORY;
    dom.hud.classList.toggle('hidden', !showHud);

    if (newState === STATES.PAUSED && level) {
      dom.pauseLevelName.textContent = 'Poziom ' + level.id + ' – ' + level.name;
    }

    if (newState === STATES.PLAYING) {
      canvas.focus();
    }
  }

  function updateHUD(pulseHeartIndex) {
    for (var i = 0; i < dom.hearts.length; i++) {
      var el = dom.hearts[i];
      var full = i < hearts;
      el.classList.toggle('full', full);
      el.classList.toggle('empty', !full);
      if (pulseHeartIndex === i) {
        el.classList.remove('pulse');
        void el.offsetWidth;
        el.classList.add('pulse');
      }
    }

    if (level) {
      dom.hudLevel.textContent = (currentLevelIndex + 1) + '/' + SG.LEVELS.length;
      var got = countCollectedCanes();
      dom.hudCanes.textContent = got + '/' + level.canes.length;
    }
    dom.hudTimer.textContent = formatTime(levelTime);

    var muted = AUD.muted;
    dom.btnMute.textContent = muted ? '🔇' : '🔊';
    dom.btnMute.classList.toggle('muted', muted);
    dom.btnMuteMenu.textContent = muted ? 'Dźwięk: WYŁ' : 'Dźwięk: WŁ';
  }

  function countCollectedCanes() {
    if (!level) return 0;
    var n = 0;
    for (var i = 0; i < level.canes.length; i++) {
      if (level.canes[i].collected) n++;
    }
    return n;
  }

  function getTotalCollectedCanes() {
    var sum = 0;
    for (var i = 0; i < levelBestCanes.length; i++) {
      sum += levelBestCanes[i] || 0;
    }
    return sum;
  }

  function getTotalCanesInGame() {
    var sum = 0;
    for (var i = 0; i < SG.LEVELS.length; i++) {
      sum += (SG.LEVELS[i].canes || []).length;
    }
    return sum;
  }

  /** Przelicza stan bram i kierunek taśmociągów na podstawie dźwigni i przycisków */
  function recomputeLinks() {
    var activeLinks = {};
    for (var i = 0; i < level.levers.length; i++) {
      if (level.levers[i].active) activeLinks[level.levers[i].link] = true;
    }
    for (var j = 0; j < level.buttons.length; j++) {
      if (level.buttons[j].pressed) activeLinks[level.buttons[j].link] = true;
    }

    for (var g = 0; g < level.gates.length; g++) {
      var gate = level.gates[g];
      var triggered = Boolean(activeLinks[gate.link]);
      gate.isOpen = gate.openByDefault ? !triggered : triggered;
    }

    for (var c = 0; c < level.conveyors.length; c++) {
      var cv = level.conveyors[c];
      if (cv.link) {
        cv.dir = activeLinks[cv.link] ? -cv.baseDir : cv.baseDir;
      } else {
        cv.dir = cv.baseDir;
      }
    }
  }

  /** Cząsteczki (pył, wióry, iskierki, konfetti prezentowe) */
  function spawnParticles(x, y, count, colorList, opts) {
    var o = opts || {};
    var speed = o.speed || 55;
    var life = o.life || 0.45;
    var grav = o.gravity == null ? 180 : o.gravity;
    for (var i = 0; i < count; i++) {
      var angle = Math.random() * Math.PI * 2;
      var spd = speed * (0.35 + Math.random() * 0.85);
      particles.push({
        x: x,
        y: y,
        vx: (o.vxBase || 0) + Math.cos(angle) * spd,
        vy: (o.vyBase != null ? o.vyBase : -25) + Math.sin(angle) * spd * 0.7,
        size: Math.random() < 0.35 ? 3 : 2,
        color: colorList[Math.floor(Math.random() * colorList.length)],
        life: life * (0.65 + Math.random() * 0.6),
        maxLife: life,
        gravity: grav
      });
    }
  }

  function shake(amount, duration) {
    shakeStrength = Math.max(shakeStrength, amount);
    shakeTimer = Math.max(shakeTimer, duration);
  }

  function findNearbyLever() {
    var px = player.x + player.w / 2;
    var py = player.y + player.h / 2;
    for (var i = 0; i < level.levers.length; i++) {
      var lv = level.levers[i];
      var lx = lv.x * T + 8;
      var ly = lv.y * T + 8;
      if (Math.hypot(px - lx, py - ly) <= 22) {
        return lv;
      }
    }
    return null;
  }

  /** Obsługa interakcji z dźwigniami (przycisk E / F / Shift) */
  function handleInteractPress() {
    var lv = findNearbyLever();
    if (lv) {
      lv.active = !lv.active;
      recomputeLinks();
      AUD.playLever();
      var colObj = CFG.PALETTE.links[lv.link] || CFG.PALETTE.links.gold;
      spawnParticles(lv.x * T + 8, lv.y * T + 8, 8, [colObj.light, colObj.main, '#ffffff'], {
        speed: 45,
        life: 0.35,
        gravity: 90
      });
      shake(1.5, 0.1);
    }
  }

  /** Zadaje obrażenia Stefanowi po trafieniu spadającym przedmiotem */
  function damagePlayer(sourceX) {
    if (player.invulnTimer > 0 || state !== STATES.PLAYING) return;
    hearts = Math.max(0, hearts - 1);
    player.invulnTimer = CFG.INVULN_TIME;
    player.knockbackTimer = 0.22;

    var dir = (player.x + player.w / 2) < sourceX ? -1 : 1;
    player.vx = dir * PH.KNOCKBACK_X;
    player.vy = PH.KNOCKBACK_Y;
    player.grounded = false;

    AUD.playHurt();
    shake(3.5, 0.22);
    spawnParticles(player.x + player.w / 2, player.y + player.h / 2, 12, ['#ff5c6c', '#ffd166', '#ffffff'], {
      speed: 85,
      life: 0.45,
      gravity: 160
    });
    updateHUD(hearts);

    if (hearts <= 0) {
      AUD.playGameOver();
      setState(STATES.GAME_OVER);
    }
  }

  /** Aktualizacja spawnerów i spadających przedmiotów */
  function updateHazards(dt) {
    // Nowe ostrzeżenia
    for (var i = 0; i < spawners.length; i++) {
      var sp = spawners[i];
      sp.timer -= dt;
      if (sp.timer <= 0) {
        sp.timer = sp.interval;
        var hx = sp.x * T + 2;
        var hy = sp.y * T;
        hazards.push({
          type: sp.type,
          x: hx,
          y: hy,
          spawnY: hy,
          size: 12,
          vy: 0,
          rot: 0,
          state: 'warning',
          timer: CFG.HAZARD_WARN_TIME,
          dustTimer: 0
        });
        AUD.playWarn();
      }
    }

    // Aktualizacja aktywnych przedmiotów
    var solids = PHY.getSolidRects(level, null);
    for (var h = hazards.length - 1; h >= 0; h--) {
      var hz = hazards[h];

      if (hz.state === 'warning') {
        hz.timer -= dt;
        hz.dustTimer -= dt;
        if (hz.dustTimer <= 0) {
          hz.dustTimer = 0.085;
          spawnParticles(hz.x + hz.size / 2, hz.spawnY + 3, 2, ['#c4d1e8', '#8d9cb8'], {
            speed: 18,
            vyBase: 14,
            life: 0.35,
            gravity: 120
          });
        }
        if (hz.timer <= 0) {
          hz.state = 'falling';
          hz.vy = 20;
        }
        continue;
      }

      // Stan 'falling'
      hz.vy = Math.min(CFG.HAZARD_MAX_SPEED, hz.vy + CFG.HAZARD_GRAVITY * dt);
      hz.y += hz.vy * dt;
      if (hz.type === 'gear') {
        hz.rot += dt * 7;
      }

      // Trafienie gracza (wyłącznie w trakcie spadania!)
      if (PHY.aabbOverlap(hz.x + 1, hz.y + 1, hz.size - 2, hz.size - 2, player.x, player.y, player.w, player.h)) {
        damagePlayer(hz.x + hz.size / 2);
        burstHazard(hz);
        hazards.splice(h, 1);
        continue;
      }

      // Uderzenie w podłogę, platformę, taśmociąg, skrzynię lub bramę
      var hitSolid = false;
      for (var s = 0; s < solids.length; s++) {
        var sol = solids[s];
        if (PHY.aabbOverlap(hz.x, hz.y, hz.size, hz.size, sol.x, sol.y, sol.w, sol.h)) {
          hitSolid = true;
          break;
        }
      }

      if (hitSolid || hz.y > H) {
        burstHazard(hz);
        hazards.splice(h, 1);
      }
    }
  }

  function burstHazard(hz) {
    AUD.playHazardHit(hz.type);
    shake(1.8, 0.12);
    var colors;
    if (hz.type === 'gear') {
      colors = ['#a4b6d1', '#ffd166', '#697899'];
    } else if (hz.type === 'gift') {
      colors = ['#e65571', '#ffd166', '#ffffff', '#52b788'];
    } else {
      colors = ['#b8763e', '#dea162', '#69401d'];
    }
    spawnParticles(hz.x + hz.size / 2, hz.y + hz.size / 2, 10, colors, {
      speed: 75,
      vyBase: -38,
      life: 0.45,
      gravity: 240
    });
  }

  function updateParticles(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  function updateSnowflakes(dt) {
    for (var i = 0; i < snowflakes.length; i++) {
      var fl = snowflakes[i];
      fl.y += fl.speed * dt;
      fl.x += Math.sin(globalTime * 1.1 + fl.phase) * fl.drift * dt;
      if (fl.y > H + 4) {
        fl.y = -4;
        fl.x = Math.random() * W;
      }
      if (fl.x < -4) fl.x = W + 4;
      if (fl.x > W + 4) fl.x = -4;
    }
  }

  function updateGame(dt) {
    if (state === STATES.PLAYING) {
      levelTime += dt;

      // Interakcja (dźwignie)
      if (inputEdges.interactPressed) {
        handleInteractPress();
      }

      // Płynne otwieranie / zamykanie bram
      for (var g = 0; g < level.gates.length; g++) {
        var gate = level.gates[g];
        var target = gate.isOpen ? 1 : 0;
        if (gate.openAmount < target) {
          gate.openAmount = Math.min(target, gate.openAmount + dt * 3.8);
        } else if (gate.openAmount > target) {
          gate.openAmount = Math.max(target, gate.openAmount - dt * 3.8);
        }
      }

      // Skrzynie i fizyka gracza
      PHY.updateCrates(level, dt, player);
      PHY.updatePlayer(player, {
        left: keys.left,
        right: keys.right,
        jumpPressed: inputEdges.jumpPressed,
        jumpReleased: inputEdges.jumpReleased,
        interactHold: keys.interactHold
      }, level, dt, {
        onJump: function (p) {
          AUD.playJump();
          spawnParticles(p.x + p.w / 2, p.y + p.h, 5, ['#dce6f7', '#a8b8d4'], {
            speed: 32,
            vyBase: -8,
            life: 0.25,
            gravity: 60
          });
        },
        onLand: function (p) {
          AUD.playLand();
          spawnParticles(p.x + p.w / 2, p.y + p.h, 4, ['#9ab0cf', '#dce6f7'], {
            speed: 26,
            vyBase: -6,
            life: 0.22,
            gravity: 50
          });
        },
        onPush: function (cr) {
          AUD.playPush();
          if (Math.random() < 0.25) {
            spawnParticles(cr.x + cr.w / 2, cr.y + cr.h, 1, ['#9c6632', '#c48a4e'], {
              speed: 18,
              vyBase: -10,
              life: 0.25,
              gravity: 90
            });
          }
        }
      });

      // Przyciski naciskowe
      PHY.updateButtons(level, player, function (btn, pressed) {
        recomputeLinks();
        AUD.playButton(pressed);
        var colObj = CFG.PALETTE.links[btn.link] || CFG.PALETTE.links.cyan;
        spawnParticles(btn.x * T + 8, btn.y * T + 12, 6, [colObj.light, colObj.main], {
          speed: 35,
          vyBase: -18,
          life: 0.3,
          gravity: 100
        });
      });

      // Zbieranie cukrowych lasek
      for (var c = 0; c < level.canes.length; c++) {
        var cane = level.canes[c];
        if (cane.collected) continue;
        if (PHY.aabbOverlap(player.x, player.y, player.w, player.h, cane.x * T + 2, cane.y * T + 1, 12, 14)) {
          cane.collected = true;
          AUD.playCane();
          spawnParticles(cane.x * T + 8, cane.y * T + 8, 10, ['#ffffff', '#e83b48', '#ffe07d'], {
            speed: 55,
            vyBase: -20,
            life: 0.45,
            gravity: 80
          });
          updateHUD(false);
        }
      }

      // Spadające przedmioty
      updateHazards(dt);

      // Renifery (jeśli poziom posiada `reindeerSpawns`)
      if (SG.reindeer && reindeers.length) {
        SG.reindeer.updateAll(reindeers, level, player, dt, {
          onHit: function (sourceX) {
            damagePlayer(sourceX);
          },
          onDust: function (x, y, dir, isStrong) {
            spawnParticles(x, y, isStrong ? 2 : 1, ['#d9b65f', '#a68238', '#e6d8be'], {
              speed: isStrong ? 36 : 20,
              vxBase: dir * (isStrong ? 26 : 10),
              vyBase: -14,
              life: 0.28,
              gravity: 110
            });
          },
          onBump: function (x, y) {
            shake(2.0, 0.12);
            spawnParticles(x, y, 7, ['#e6c57a', '#9c6632', '#fff3d1'], {
              speed: 55,
              vyBase: -22,
              life: 0.34,
              gravity: 180
            });
          }
        });
      }

      // Sprawdzenie dotarcia do drzwi wyjściowych
      var ex = level.exit.x * T + 2;
      var ey = (level.exit.y - 1) * T + 4;
      if (PHY.aabbOverlap(player.x, player.y, player.w, player.h, ex, ey, T - 4, 28)) {
        completeLevel();
      }

      updateParticles(dt);
      updateHUD(false);
    } else if (state === STATES.MENU || state === STATES.VICTORY) {
      updateSnowflakes(dt);
    }

    if (shakeTimer > 0) {
      shakeTimer = Math.max(0, shakeTimer - dt);
      if (shakeTimer === 0) shakeStrength = 0;
    }

    // Wyczyść jednorazowe zdarzenia klawiszy
    inputEdges.jumpPressed = false;
    inputEdges.jumpReleased = false;
    inputEdges.interactPressed = false;
  }

  function completeLevel() {
    var got = countCollectedCanes();
    if (got > (levelBestCanes[currentLevelIndex] || 0)) {
      levelBestCanes[currentLevelIndex] = got;
    }
    totalTime += levelTime;

    var isLastLevel = currentLevelIndex >= SG.LEVELS.length - 1;
    if (isLastLevel) {
      AUD.playVictory();
      dom.victoryTime.textContent = formatTime(totalTime);
      dom.victoryCanes.textContent = getTotalCollectedCanes() + '/' + getTotalCanesInGame();
      setState(STATES.VICTORY);
    } else {
      AUD.playDoorOpen();
      dom.completeTitle.textContent = 'Poziom ' + level.id + ' ukończony!';
      dom.completeCanes.textContent = got + '/' + level.canes.length;
      dom.completeTime.textContent = formatTime(levelTime);
      setState(STATES.LEVEL_COMPLETE);
    }
  }

  function render() {
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (shakeTimer > 0) {
      var sx = Math.round((Math.random() * 2 - 1) * shakeStrength);
      var sy = Math.round((Math.random() * 2 - 1) * shakeStrength);
      ctx.translate(sx, sy);
    }

    if (state === STATES.VICTORY || state === STATES.MENU) {
      if (state === STATES.VICTORY) {
        SPR.drawSantaCottageScene(ctx, globalTime, snowflakes);
      } else {
        // W ekranie startowym klimatyczne tło fabryki z padającym śniegiem i Stefanem!
        SPR.drawFactoryBackground(ctx, globalTime, 0);
        // Mała podłoga dekoracyjna i Stefan biegnący w miejscu
        var menuGrid = [];
        for (var mr = 0; mr < CFG.ROWS; mr++) {
          menuGrid.push(mr >= 15 ? '#'.repeat(CFG.COLS).split('') : ' '.repeat(CFG.COLS).split(''));
        }
        for (var gx = 0; gx < CFG.COLS; gx++) {
          SPR.drawTile(ctx, '#', gx, 15, menuGrid);
          SPR.drawTile(ctx, '#', gx, 16, menuGrid);
        }
        SPR.drawExitDoor(ctx, { x: 24, y: 14 }, true, globalTime);
        SPR.drawCrate(ctx, { x: 96, y: 226, w: 14, h: 14 }, false);
        SPR.drawCandyCane(ctx, { x: 7, y: 12 }, globalTime);
        SPR.drawStefan(ctx, {
          x: 160 + Math.sin(globalTime * 0.8) * 34,
          y: 226,
          w: 10,
          h: 14,
          vx: Math.cos(globalTime * 0.8) * 40,
          facing: Math.cos(globalTime * 0.8) >= 0 ? 1 : -1,
          grounded: true,
          invulnTimer: 0,
          pushing: false,
          grabbing: false
        }, globalTime);
        // Delikatne płatki śniegu
        ctx.fillStyle = '#ffffff';
        for (var s = 0; s < snowflakes.length; s++) {
          var fl = snowflakes[s];
          ctx.globalAlpha = fl.a * 0.4;
          ctx.fillRect(Math.round(fl.x), Math.round(fl.y), 1, 1);
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      return;
    }

    // Rysowanie aktywnego poziomu
    if (level.theme === 'stable' && SPR.drawStableBackground) {
      SPR.drawStableBackground(ctx, globalTime);
    } else {
      SPR.drawFactoryBackground(ctx, globalTime, level.theme);
    }

    // Kafelki statyczne
    for (var gy = 0; gy < level.grid.length; gy++) {
      var row = level.grid[gy];
      for (var gx = 0; gx < row.length; gx++) {
        if (row[gx] !== ' ') {
          SPR.drawTile(ctx, row[gx], gx, gy, level.grid);
        }
      }
    }

    // Taśmociągi
    for (var cv = 0; cv < level.conveyors.length; cv++) {
      SPR.drawConveyor(ctx, level.conveyors[cv], globalTime);
    }

    // Drzwi wyjściowe
    SPR.drawExitDoor(ctx, level.exit, true, globalTime);

    // Bramy
    for (var g = 0; g < level.gates.length; g++) {
      SPR.drawGate(ctx, level.gates[g]);
    }

    // Przyciski naciskowe
    for (var b = 0; b < level.buttons.length; b++) {
      SPR.drawButton(ctx, level.buttons[b]);
    }

    // Dźwignie (z podpowiedzią klawisza E, gdy Stefan jest obok)
    var nearbyLever = findNearbyLever();
    for (var lv = 0; lv < level.levers.length; lv++) {
      var lever = level.levers[lv];
      SPR.drawLever(ctx, lever, state === STATES.PLAYING && lever === nearbyLever);
    }

    // Cukrowe laski
    for (var cn = 0; cn < level.canes.length; cn++) {
      SPR.drawCandyCane(ctx, level.canes[cn], globalTime);
    }

    // Skrzynie
    for (var cr = 0; cr < level.crates.length; cr++) {
      var crate = level.crates[cr];
      SPR.drawCrate(ctx, crate, crate === player.grabbedCrate);
    }

    // Renifery
    if (SG.reindeer && reindeers.length) {
      SG.reindeer.drawAll(ctx, reindeers, globalTime);
    }

    // Elf Stefan
    SPR.drawStefan(ctx, player, globalTime);

    // Spadające przedmioty i ostrzeżenia [!]
    for (var h = 0; h < hazards.length; h++) {
      SPR.drawHazard(ctx, hazards[h]);
    }

    // Cząsteczki
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  function loop(now) {
    if (!lastFrameTime) lastFrameTime = now;
    var dt = Math.min(CFG.MAX_DT, (now - lastFrameTime) / 1000);
    lastFrameTime = now;
    globalTime += dt;

    updateGame(dt);
    render();
    requestAnimationFrame(loop);
  }

  // --- Obsługa klawiatury ---
  function onKeyDown(e) {
    AUD.unlock();
    var code = e.code;

    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    if (code === 'KeyM') {
      AUD.toggleMute();
      updateHUD(false);
      return;
    }

    if (code === 'KeyP' || code === 'Escape') {
      if (state === STATES.PLAYING) {
        setState(STATES.PAUSED);
      } else if (state === STATES.PAUSED) {
        setState(STATES.PLAYING);
      }
      return;
    }

    if (code === 'KeyR' && (state === STATES.PLAYING || state === STATES.GAME_OVER || state === STATES.PAUSED)) {
      loadLevel(currentLevelIndex, true);
      setState(STATES.PLAYING);
      return;
    }

    if (code === 'Enter' && state === STATES.MENU) {
      startNewGame();
      return;
    }

    if (code === 'KeyA' || code === 'ArrowLeft') keys.left = true;
    if (code === 'KeyD' || code === 'ArrowRight') keys.right = true;

    if (code === 'KeyW' || code === 'Space' || code === 'ArrowUp') {
      if (!keys.jumpHold) inputEdges.jumpPressed = true;
      keys.jumpHold = true;
    }

    if (code === 'KeyE' || code === 'KeyF' || code === 'ShiftLeft' || code === 'ShiftRight') {
      if (!keys.interactHold) inputEdges.interactPressed = true;
      keys.interactHold = true;
    }
  }

  function onKeyUp(e) {
    var code = e.code;
    if (code === 'KeyA' || code === 'ArrowLeft') keys.left = false;
    if (code === 'KeyD' || code === 'ArrowRight') keys.right = false;

    if (code === 'KeyW' || code === 'Space' || code === 'ArrowUp') {
      if (keys.jumpHold) inputEdges.jumpReleased = true;
      keys.jumpHold = false;
    }

    if (code === 'KeyE' || code === 'KeyF' || code === 'ShiftLeft' || code === 'ShiftRight') {
      keys.interactHold = false;
    }
  }

  function resetKeys() {
    keys.left = false;
    keys.right = false;
    keys.jumpHold = false;
    keys.interactHold = false;
  }

  function startNewGame() {
    AUD.unlock();
    resetKeys();
    loadLevel(0, false);
    setState(STATES.PLAYING);
  }

  function toggleMute() {
    AUD.unlock();
    AUD.toggleMute();
    updateHUD(false);
  }

  // --- Podpięcie przycisków UI ---
  dom.btnPlay.addEventListener('click', startNewGame);
  dom.btnMuteMenu.addEventListener('click', toggleMute);
  dom.btnMute.addEventListener('click', toggleMute);

  dom.btnRestartHud.addEventListener('click', function () {
    AUD.unlock();
    if (level) {
      loadLevel(currentLevelIndex, true);
      setState(STATES.PLAYING);
    }
  });

  dom.btnPauseHud.addEventListener('click', function () {
    AUD.unlock();
    if (state === STATES.PLAYING) setState(STATES.PAUSED);
    else if (state === STATES.PAUSED) setState(STATES.PLAYING);
  });

  dom.btnResume.addEventListener('click', function () {
    AUD.unlock();
    setState(STATES.PLAYING);
  });

  dom.btnPauseRestart.addEventListener('click', function () {
    AUD.unlock();
    loadLevel(currentLevelIndex, true);
    setState(STATES.PLAYING);
  });

  dom.btnPauseMenu.addEventListener('click', function () {
    setState(STATES.MENU);
  });

  dom.btnNextLevel.addEventListener('click', function () {
    AUD.unlock();
    resetKeys();
    loadLevel(currentLevelIndex + 1, true);
    setState(STATES.PLAYING);
  });

  dom.btnCompleteReplay.addEventListener('click', function () {
    AUD.unlock();
    totalTime = Math.max(0, totalTime - levelTime);
    resetKeys();
    loadLevel(currentLevelIndex, true);
    setState(STATES.PLAYING);
  });

  dom.btnRetry.addEventListener('click', function () {
    AUD.unlock();
    resetKeys();
    loadLevel(currentLevelIndex, true);
    setState(STATES.PLAYING);
  });

  dom.btnGameoverMenu.addEventListener('click', function () {
    setState(STATES.MENU);
  });

  dom.btnPlayAgain.addEventListener('click', startNewGame);
  dom.btnVictoryMenu.addEventListener('click', function () {
    setState(STATES.MENU);
  });

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', resetKeys);

  // Start aplikacji
  initSnowflakes();
  updateHUD(false);
  setState(STATES.MENU);
  requestAnimationFrame(loop);
})(window.StefanGame);
