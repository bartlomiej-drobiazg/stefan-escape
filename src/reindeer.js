window.StefanGame = window.StefanGame || {};

(function (SG) {
  'use strict';

  var T = SG.CONFIG.TILE;
  var W = SG.CONFIG.WIDTH;
  var PHY = SG.physics;
  var AUD = SG.audio;

  // Domyślne parametry zachowania renifera
  var DEFAULTS = {
    w: 18,
    h: 15,
    patrolSpeed: 38,
    chargeSpeed: 122,
    detectRange: 92,      // zasięg wzroku w poziomie (px)
    heightTolerance: 22,  // tolerancja różnicy wysokości (px)
    telegraphTime: 0.42,  // sygnalizacja [!] i tupnięcie przed szarżą (s)
    chargeDuration: 0.68, // maksymalny czas trwania szarży (s)
    cooldownTime: 0.62    // krótka przerwa po szarży (s)
  };

  /**
   * Tworzy listę instancji reniferów na podstawie `reindeerSpawns` z definicji poziomu.
   * Współrzędne x, y, minX, maxX podawane są w kafelkach (kolumna / wiersz).
   */
  function createList(spawns) {
    if (!spawns || !spawns.length) return [];
    return spawns.map(function (sp) {
      var minPx = (sp.minX != null ? sp.minX : Math.max(1, sp.x - 4)) * T;
      var maxPx = (sp.maxX != null ? sp.maxX + 1 : Math.min(29, sp.x + 5)) * T - DEFAULTS.w;
      var startX = sp.x * T;
      var startY = sp.y * T + (T - DEFAULTS.h);
      var dir = sp.dir === -1 ? -1 : 1;

      return {
        x: Math.max(minPx, Math.min(maxPx, startX)),
        y: startY,
        w: DEFAULTS.w,
        h: DEFAULTS.h,
        minX: minPx,
        maxX: maxPx,
        dir: dir,
        chargeDir: dir,
        state: 'patrol', // 'patrol' | 'telegraph' | 'charge' | 'cooldown'
        timer: 0,
        dustTimer: 0,
        animTime: Math.random() * 6,
        patrolSpeed: sp.patrolSpeed || DEFAULTS.patrolSpeed,
        chargeSpeed: sp.chargeSpeed || DEFAULTS.chargeSpeed,
        detectRange: sp.detectRange || DEFAULTS.detectRange,
        telegraphTime: sp.telegraphTime != null ? sp.telegraphTime : DEFAULTS.telegraphTime,
        chargeDuration: sp.chargeDuration || DEFAULTS.chargeDuration,
        cooldownTime: sp.cooldownTime || DEFAULTS.cooldownTime
      };
    });
  }

  /**
   * Sprawdza, czy pomiędzy reniferem a Stefanem nie ma ściany ani zamkniętej bramy (zagrody).
   */
  function hasLineOfSight(deer, player, level) {
    var deerCy = deer.y + deer.h / 2;
    var left = Math.min(deer.x + deer.w / 2, player.x + player.w / 2);
    var right = Math.max(deer.x + deer.w / 2, player.x + player.w / 2);

    // Kafelki muru
    var row = Math.floor(deerCy / T);
    if (row >= 0 && row < level.grid.length) {
      var startCol = Math.max(0, Math.floor(left / T));
      var endCol = Math.min(level.grid[row].length - 1, Math.floor(right / T));
      for (var col = startCol; col <= endCol; col++) {
        if (level.grid[row][col] !== ' ') return false;
      }
    }

    // Zamknięte bramy (zagrody) zasłaniają wzrok renifera
    for (var g = 0; g < level.gates.length; g++) {
      var gate = level.gates[g];
      var closedH = (gate.height || 2) * T * (1 - gate.openAmount);
      if (closedH <= 6) continue;
      var gx = gate.x * T + 2;
      var gy = gate.y * T;
      var gw = T - 4;
      if (right > gx && left < gx + gw && deerCy > gy && deerCy < gy + closedH) {
        return false;
      }
    }

    return true;
  }

  /**
   * Zbiera poziome przeszkody dla renifera: ściany, zamknięte bramy i skrzynie.
   * Renifer odbija się od skrzyń i NIGDY ich nie niszczy.
   */
  function getObstacles(level) {
    var obs = [];
    var grid = level.grid;
    for (var gy = 0; gy < grid.length; gy++) {
      var row = grid[gy];
      for (var gx = 0; gx < row.length; gx++) {
        if (row[gx] !== ' ') {
          obs.push({ x: gx * T, y: gy * T, w: T, h: T, kind: 'tile' });
        }
      }
    }
    for (var g = 0; g < level.gates.length; g++) {
      var gate = level.gates[g];
      var closedH = (gate.height || 2) * T * (1 - gate.openAmount);
      if (closedH > 6) {
        obs.push({ x: gate.x * T + 2, y: gate.y * T, w: T - 4, h: closedH, kind: 'gate' });
      }
    }
    for (var c = 0; c < level.crates.length; c++) {
      var cr = level.crates[c];
      obs.push({ x: cr.x, y: cr.y, w: cr.w, h: cr.h, kind: 'crate' });
    }
    return obs;
  }

  /** Przesuwa renifera w poziomie i zwraca informację o kolizji (lub null) */
  function moveX(deer, dx, obs) {
    deer.x += dx;
    var hit = null;

    if (deer.x < deer.minX) {
      deer.x = deer.minX;
      hit = { kind: 'bound' };
    } else if (deer.x > deer.maxX) {
      deer.x = deer.maxX;
      hit = { kind: 'bound' };
    }

    if (deer.x < 0) {
      deer.x = 0;
      hit = { kind: 'bound' };
    } else if (deer.x + deer.w > W) {
      deer.x = W - deer.w;
      hit = { kind: 'bound' };
    }

    for (var i = 0; i < obs.length; i++) {
      var o = obs[i];
      if (PHY.aabbOverlap(deer.x, deer.y, deer.w, deer.h, o.x, o.y, o.w, o.h)) {
        if (dx > 0) {
          deer.x = o.x - deer.w;
        } else if (dx < 0) {
          deer.x = o.x + o.w;
        } else {
          // Jeśli brama zamknęła się na reniferze, wysuń go na bliższą stronę
          var dCenter = deer.x + deer.w / 2;
          var oCenter = o.x + o.w / 2;
          deer.x = dCenter < oCenter ? o.x - deer.w : o.x + o.w;
        }
        hit = o;
      }
    }
    return hit;
  }

  function safeWarnSound() {
    if (AUD && typeof AUD.playReindeerWarn === 'function') {
      AUD.playReindeerWarn();
    } else if (AUD && typeof AUD.playWarn === 'function') {
      AUD.playWarn();
    }
  }

  function safeThudSound() {
    if (AUD && typeof AUD.playHazardHit === 'function') {
      AUD.playHazardHit('block');
    } else if (AUD && typeof AUD.playLand === 'function') {
      AUD.playLand();
    }
  }

  /** Sprawdza, czy renifer widzi Stefana na swoim torze */
  function canSeePlayer(deer, player, level) {
    var dBottom = deer.y + deer.h;
    var pBottom = player.y + player.h;
    if (Math.abs(dBottom - pBottom) > DEFAULTS.heightTolerance) return false;

    var dCx = deer.x + deer.w / 2;
    var pCx = player.x + player.w / 2;
    var dx = pCx - dCx;
    var dist = Math.abs(dx);
    if (dist > deer.detectRange) return false;

    // Wykrywa z przodu w pełnym zasięgu lub bardzo blisko z tyłu (np. po zeskoku)
    var inFront = (dx * deer.dir) >= -6;
    if (!inFront && dist > 30) return false;

    return hasLineOfSight(deer, player, level);
  }

  /**
   * Aktualizuje wszystkie renifery na poziomie.
   * `callbacks`: { onHit(sourceX), onDust(x, y, dir, isStrong), onBump(x, y) }
   */
  function updateAll(list, level, player, dt, callbacks) {
    if (!list || !list.length) return;
    var obs = getObstacles(level);

    for (var i = 0; i < list.length; i++) {
      var d = list[i];
      d.animTime += dt;

      // Wysunięcie, jeśli brama zamknęła się bezpośrednio na pozycji renifera
      moveX(d, 0, obs);

      if (d.state === 'patrol') {
        var hit = moveX(d, d.dir * d.patrolSpeed * dt, obs);
        if (hit) {
          d.dir = -d.dir;
        }
        if (canSeePlayer(d, player, level)) {
          var pCx = player.x + player.w / 2;
          var dCx = d.x + d.w / 2;
          d.chargeDir = pCx >= dCx ? 1 : -1;
          d.dir = d.chargeDir;
          d.state = 'telegraph';
          d.timer = d.telegraphTime;
          d.dustTimer = 0;
          safeWarnSound();
        }
      } else if (d.state === 'telegraph') {
        d.timer -= dt;
        d.dustTimer -= dt;
        if (d.dustTimer <= 0) {
          d.dustTimer = 0.095;
          if (callbacks && callbacks.onDust) {
            callbacks.onDust(d.x + (d.dir > 0 ? 4 : d.w - 4), d.y + d.h, -d.dir, false);
          }
        }
        if (d.timer <= 0) {
          d.state = 'charge';
          d.timer = d.chargeDuration;
          d.dustTimer = 0;
        }
      } else if (d.state === 'charge') {
        d.timer -= dt;
        d.dustTimer -= dt;
        if (d.dustTimer <= 0) {
          d.dustTimer = 0.06;
          if (callbacks && callbacks.onDust) {
            callbacks.onDust(d.x + (d.chargeDir > 0 ? 2 : d.w - 2), d.y + d.h, -d.chargeDir, true);
          }
        }

        var cHit = moveX(d, d.chargeDir * d.chargeSpeed * dt, obs);
        if (cHit) {
          // Zderzenie ze ścianą, bramą zagrody lub skrzynią (skrzynia zostaje cała!)
          safeThudSound();
          if (callbacks && callbacks.onBump) {
            var bx = d.chargeDir > 0 ? d.x + d.w : d.x;
            callbacks.onBump(bx, d.y + d.h / 2);
          }
          d.dir = -d.chargeDir;
          d.state = 'cooldown';
          d.timer = d.cooldownTime;
        } else if (d.timer <= 0) {
          d.state = 'cooldown';
          d.timer = d.cooldownTime;
        }
      } else if (d.state === 'cooldown') {
        d.timer -= dt;
        if (d.timer <= 0) {
          d.state = 'patrol';
        }
      }

      // Kontakt ze Stefanem: 1 serduszko obrażeń (z wykorzystaniem istniejącego handlera)
      if (PHY.aabbOverlap(
        d.x + 2, d.y + 2, d.w - 4, d.h - 2,
        player.x, player.y, player.w, player.h
      )) {
        if (callbacks && callbacks.onHit) {
          callbacks.onHit(d.x + d.w / 2);
        }
      }
    }
  }

  /** Rysuje wszystkie renifery za pomocą funkcji z `SG.sprites` */
  function drawAll(ctx, list, time) {
    if (!list || !list.length || !SG.sprites || !SG.sprites.drawReindeer) return;
    for (var i = 0; i < list.length; i++) {
      SG.sprites.drawReindeer(ctx, list[i], time);
    }
  }

  SG.reindeer = {
    createList: createList,
    updateAll: updateAll,
    drawAll: drawAll
  };
})(window.StefanGame);
