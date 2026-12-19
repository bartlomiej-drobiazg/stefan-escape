window.StefanGame = window.StefanGame || {};

(function (SG) {
  'use strict';

  var P = SG.CONFIG.PALETTE;
  var T = SG.CONFIG.TILE;
  var W = SG.CONFIG.WIDTH;
  var H = SG.CONFIG.HEIGHT;

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function getLinkColor(linkId) {
    if (!linkId) return P.links.gold;
    return P.links[linkId] || P.links.gold;
  }

  /**
   * Klimatyczne tło wnętrza fabryki zabawek (ściana ceglana, okna ze śniegiem,
   * kręcące się koła zębate w oddali, półki z zabawkami, lampki).
   */
  function drawFactoryBackground(ctx, time, themeIndex) {
    var grad = ctx.createLinearGradient(0, 0, 0, H);
    if (themeIndex === 1) {
      grad.addColorStop(0, '#101b30');
      grad.addColorStop(1, '#1c2c47');
    } else if (themeIndex === 2) {
      grad.addColorStop(0, '#16142b');
      grad.addColorStop(1, '#26213f');
    } else {
      grad.addColorStop(0, '#141c30');
      grad.addColorStop(1, '#222a42');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtelny wzór boazerii / muru z tyłu
    ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
    for (var bx = 0; bx < W; bx += 32) {
      ctx.fillRect(bx, 0, 1, H);
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    for (var by = 24; by < H; by += 24) {
      ctx.fillRect(0, by, W, 1);
    }

    // Duże łukowe / fabryczne okna z nocnym niebem i śniegiem za szybą
    var windowXs = [52, 196, 344];
    for (var i = 0; i < windowXs.length; i++) {
      var wx = windowXs[i];
      var wy = 34;
      var ww = 66;
      var wh = 56;
      px(ctx, wx - 3, wy - 3, ww + 6, wh + 6, '#362730');
      px(ctx, wx, wy, ww, wh, '#102145');
      px(ctx, wx, wy + 34, ww, 22, '#1b3563');

      // Zarys sosen i śniegu za oknem
      px(ctx, wx, wy + 46, ww, 10, '#c8daf5');
      px(ctx, wx + 8, wy + 36, 12, 12, '#1f4252');
      px(ctx, wx + 10, wy + 30, 8, 8, '#1f4252');
      px(ctx, wx + 12, wy + 26, 4, 5, '#dcebff');
      px(ctx, wx + 46, wy + 38, 12, 10, '#1a3847');
      px(ctx, wx + 48, wy + 32, 8, 8, '#1a3847');
      px(ctx, wx + 50, wy + 28, 4, 5, '#dcebff');

      // Padający śnieg za szybą
      ctx.fillStyle = '#edf5ff';
      for (var s = 0; s < 10; s++) {
        var sx = wx + ((s * 17 + Math.sin(time * 0.8 + s + i) * 5 + 66) % ww);
        var sy = wy + ((s * 13 + time * (10 + (s % 3) * 4)) % (wh - 2));
        ctx.fillRect(Math.round(sx), Math.round(sy), 1, 1);
      }

      // Szprosy okienne
      px(ctx, wx + ww / 2 - 1, wy, 3, wh, '#362730');
      px(ctx, wx, wy + wh / 2 - 1, ww, 3, '#362730');
      // Parapet ze śniegiem
      px(ctx, wx - 4, wy + wh, ww + 8, 4, '#543c32');
      px(ctx, wx - 2, wy + wh - 1, ww + 4, 2, '#9eb5d9');
    }

    // Duże dekoracyjne koła zębate obracające się w tle
    drawBgGear(ctx, 146, 118, 22, time * 0.45, '#252f4d', '#1c243d');
    drawBgGear(ctx, 178, 142, 14, -time * 0.72, '#2b3657', '#1c243d');
    drawBgGear(ctx, 310, 126, 20, -time * 0.5, '#252f4d', '#1c243d');
    if (themeIndex >= 1) {
      drawBgGear(ctx, 430, 88, 18, time * 0.6, '#2e3859', '#1c243d');
    }

    // Girlandy lampek pod sufitem
    var lampColors = ['#ff595e', '#ffd166', '#52b788', '#4cc9f0'];
    for (var lx = 16; lx < W - 16; lx += 16) {
      var sag = Math.round(Math.sin((lx % 96) / 96 * Math.PI) * 5);
      px(ctx, lx, 16 + sag, 16, 1, '#313d59');
      if (lx % 32 === 16) {
        var c = lampColors[(Math.floor(lx / 32) + Math.floor(time * 1.4)) % lampColors.length];
        ctx.fillStyle = c;
        ctx.globalAlpha = 0.3;
        ctx.fillRect(lx + 5, 16 + sag, 7, 7);
        ctx.globalAlpha = 1;
        px(ctx, lx + 7, 17 + sag, 3, 3, c);
      }
    }

    // Dekoracyjne drewniane półki w tle
    px(ctx, 20, 134, 48, 3, '#3c2a26');
    px(ctx, 26, 126, 7, 8, '#7d3a45');
    px(ctx, 35, 128, 6, 6, '#396b54');
    px(ctx, 45, 124, 9, 10, '#8f6b2e');

    px(ctx, 404, 152, 52, 3, '#3c2a26');
    px(ctx, 412, 144, 8, 8, '#3d5a80');
    px(ctx, 424, 141, 10, 11, '#7d3a45');
    px(ctx, 439, 145, 8, 7, '#a37b36');

    // Ciepłe słupy światła z sufitu (delikatne)
    ctx.save();
    ctx.fillStyle = 'rgba(255, 224, 150, 0.045)';
    var beams = [96, 240, 384];
    for (var k = 0; k < beams.length; k++) {
      ctx.beginPath();
      ctx.moveTo(beams[k] - 10, 16);
      ctx.lineTo(beams[k] + 10, 16);
      ctx.lineTo(beams[k] + 46, H);
      ctx.lineTo(beams[k] - 46, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBgGear(ctx, cx, cy, r, angle, color, holeColor) {
    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy));
    ctx.rotate(angle);
    ctx.fillStyle = color;
    var teeth = 8;
    for (var i = 0; i < teeth; i++) {
      ctx.save();
      ctx.rotate((Math.PI * 2 * i) / teeth);
      ctx.fillRect(-3, -r - 4, 6, 7);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = holeColor;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(4, r * 0.42), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * Rysowanie pojedynczego kafelka terenu:
   * '#' - ceglany mur / podłoga fabryki
   * '=' - drewniano-stalowy podest / platforma
   * 'M' - stalowy dźwigar (sufit / filar)
   */
  function drawTile(ctx, tile, gx, gy, grid) {
    var x = gx * T;
    var y = gy * T;
    var hasTop = Boolean(gy > 0 && grid && grid[gy - 1] && grid[gy - 1][gx] && grid[gy - 1][gx] !== ' ');
    var hasBottom = Boolean(gy < grid.length - 1 && grid && grid[gy + 1] && grid[gy + 1][gx] && grid[gy + 1][gx] !== ' ');

    if (tile === '#') {
      // Ciemny mur fabryki z cegłami i subtelnym światłem na górnej krawędzi
      px(ctx, x, y, T, T, P.brickMortar);
      px(ctx, x, y, 7, 7, (gx + gy) % 2 === 0 ? P.brickA : P.brickB);
      px(ctx, x + 8, y, 7, 7, (gx + gy) % 2 === 0 ? P.brickB : P.brickA);
      px(ctx, x, y + 8, 3, 7, P.brickB);
      px(ctx, x + 4, y + 8, 7, 7, P.brickA);
      px(ctx, x + 12, y + 8, 4, 7, P.brickB);

      if (!hasTop) {
        // Listwa / gzyms na wierzchu podłogi dla czytelnego kontrastu
        px(ctx, x, y, T, 3, '#5d6e8f');
        px(ctx, x, y, T, 1, '#8ea4cc');
        px(ctx, x, y + 3, T, 1, '#262f45');
      }
      if (!hasBottom) {
        px(ctx, x, y + T - 2, T, 2, '#1b1d2e');
      }
    } else if (tile === '=') {
      // Platforma robocza: drewniany blat + stalowe wsporniki
      px(ctx, x, y, T, 6, P.beamMid);
      px(ctx, x, y, T, 2, P.beamLight);
      px(ctx, x, y + 5, T, 2, P.beamDark);
      px(ctx, x, y + 7, T, 3, P.steelDark);
      px(ctx, x + 2, y + 7, 2, 2, P.rivet);
      px(ctx, x + 12, y + 7, 2, 2, P.rivet);
      // Cień / kratownica pod spodem
      px(ctx, x + 1, y + 10, 2, 4, '#242c42');
      px(ctx, x + 13, y + 10, 2, 4, '#242c42');
      px(ctx, x + 4, y + 10, 8, 2, '#2c354f');
    } else if (tile === 'M') {
      // Stalowy dźwigar sufitowy / kolumna
      px(ctx, x, y, T, T, P.steelDark);
      px(ctx, x + 1, y + 1, T - 2, T - 2, P.steelMid);
      px(ctx, x + 2, y + 2, T - 4, T - 4, '#3e4c66');
      // Nity
      px(ctx, x + 2, y + 2, 2, 2, P.rivet);
      px(ctx, x + T - 4, y + 2, 2, 2, P.rivet);
      px(ctx, x + 2, y + T - 4, 2, 2, P.rivet);
      px(ctx, x + T - 4, y + T - 4, 2, 2, P.rivet);
      if (!hasBottom) {
        px(ctx, x, y + T - 2, T, 2, '#232c3d');
      }
      if (!hasTop) {
        px(ctx, x, y, T, 1, P.steelLight);
      }
    }
  }

  /** Taśmociąg z animowanymi rolkami i strzałkami kierunku */
  function drawConveyor(ctx, conv, time) {
    var x = conv.x * T;
    var y = conv.y * T;
    var w = conv.width * T;
    var h = T;
    var dir = conv.dir;
    var linkCol = conv.link ? getLinkColor(conv.link) : null;

    // Rama boczna i wnętrze pasa
    px(ctx, x, y, w, h, '#191f2e');
    px(ctx, x + 1, y + 1, w - 2, 5, P.beltBody);
    px(ctx, x + 1, y + 6, w - 2, h - 7, '#343c50');

    // Górna animowana bieżnia (wypustki jadące w kierunku dir)
    var offset = ((Math.floor(time * SG.CONFIG.PHYSICS.CONVEYOR_SPEED) * dir) % 8 + 8) % 8;
    for (var rx = 1 + offset; rx < w - 2; rx += 8) {
      px(ctx, x + rx, y, 3, 2, '#99abc9');
      px(ctx, x + rx, y + 2, 3, 2, P.beltLight);
    }

    // Wyraźne strzałki kierunku w środku taśmociągu
    var arrowColor = linkCol ? linkCol.light : '#ffd166';
    var shift = ((Math.floor(time * 24) * dir) % 16 + 16) % 16;
    for (var ax = -8 + shift; ax < w - 4; ax += 16) {
      var cx = Math.round(x + ax);
      if (cx < x + 3 || cx > x + w - 7) continue;
      if (dir > 0) {
        px(ctx, cx, y + 7, 2, 1, arrowColor);
        px(ctx, cx + 1, y + 8, 2, 1, arrowColor);
        px(ctx, cx + 2, y + 9, 2, 1, arrowColor);
        px(ctx, cx + 1, y + 10, 2, 1, arrowColor);
        px(ctx, cx, y + 11, 2, 1, arrowColor);
      } else {
        px(ctx, cx + 2, y + 7, 2, 1, arrowColor);
        px(ctx, cx + 1, y + 8, 2, 1, arrowColor);
        px(ctx, cx, y + 9, 2, 1, arrowColor);
        px(ctx, cx + 1, y + 10, 2, 1, arrowColor);
        px(ctx, cx + 2, y + 11, 2, 1, arrowColor);
      }
    }

    // Obracające się rolki na końcach
    px(ctx, x + 2, y + 6, 4, 4, P.beltRoller);
    px(ctx, x + w - 6, y + 6, 4, 4, P.beltRoller);
    px(ctx, x + 3, y + 7, 2, 2, linkCol ? linkCol.main : '#2a3347');
    px(ctx, x + w - 5, y + 7, 2, 2, linkCol ? linkCol.main : '#2a3347');
  }

  /** Drewniana skrzynia do popychania / ciągnięcia */
  function drawCrate(ctx, crate, isGrabbed) {
    var x = Math.round(crate.x);
    var y = Math.round(crate.y);
    var w = crate.w;
    var h = crate.h;

    if (isGrabbed) {
      px(ctx, x - 1, y - 1, w + 2, h + 2, '#ffe18c');
    } else {
      px(ctx, x, y, w, h, P.crateNail);
    }
    px(ctx, x, y, w, h, P.crateDark);
    px(ctx, x + 1, y + 1, w - 2, h - 2, P.crateMid);
    // Górna krawędź (highlight)
    px(ctx, x + 1, y + 1, w - 2, 2, P.crateLight);
    px(ctx, x + 1, y + 1, 2, h - 2, P.crateLight);
    // Deski ukośne / krzyżak
    px(ctx, x + 3, y + 3, w - 6, h - 6, P.crateDark);
    px(ctx, x + 4, y + 4, w - 8, h - 8, P.crateMid);
    for (var i = 0; i < 6; i++) {
      px(ctx, x + 4 + i, y + 4 + i, 1, 1, P.crateLight);
      px(ctx, x + w - 5 - i, y + 4 + i, 1, 1, P.crateDark);
    }
    // Gwoździe
    px(ctx, x + 2, y + 2, 1, 1, P.crateNail);
    px(ctx, x + w - 3, y + 2, 1, 1, P.crateNail);
    px(ctx, x + 2, y + h - 3, 1, 1, P.crateNail);
    px(ctx, x + w - 3, y + h - 3, 1, 1, P.crateNail);
  }

  /** Dźwignia na podłodze z kolorową kulką odpowiadającą bramie lub taśmociągowi */
  function drawLever(ctx, lever, nearby) {
    var x = Math.round(lever.x * T);
    var y = Math.round(lever.y * T);
    var col = getLinkColor(lever.link);

    // Podstawa
    px(ctx, x + 2, y + 12, 12, 4, '#252c3d');
    px(ctx, x + 3, y + 11, 10, 2, '#5a6b8c');
    // Lampka koloru powiązania
    px(ctx, x + 6, y + 13, 4, 2, lever.active ? col.light : col.dark);

    // Ramię dźwigni
    ctx.save();
    ctx.translate(x + 8, y + 11);
    ctx.rotate(lever.active ? 0.52 : -0.52);
    px(ctx, -1, -9, 2, 9, '#9ab0cf');
    px(ctx, -3, -12, 6, 4, col.dark);
    px(ctx, -2, -11, 4, 2, lever.active ? col.light : col.main);
    ctx.restore();

    if (nearby) {
      drawKeyHint(ctx, x + 8, y - 5, 'E');
    }
  }

  /** Przycisk naciskowy na podłodze */
  function drawButton(ctx, btn) {
    var x = Math.round(btn.x * T);
    var y = Math.round(btn.y * T);
    var col = getLinkColor(btn.link);

    // Metalowa rama podstawy
    px(ctx, x + 1, y + 14, 14, 2, '#222836');
    px(ctx, x + 2, y + 13, 12, 2, '#566482');

    if (btn.pressed) {
      px(ctx, x + 3, y + 12, 10, 2, col.light);
    } else {
      px(ctx, x + 3, y + 10, 10, 3, col.main);
      px(ctx, x + 4, y + 10, 8, 1, col.light);
      px(ctx, x + 3, y + 12, 10, 1, col.dark);
    }
  }

  /** Pionowa brama z kolorowym oznaczeniem powiązania */
  function drawGate(ctx, gate) {
    var x = Math.round(gate.x * T);
    var y = Math.round(gate.y * T);
    var hTiles = gate.height || 2;
    var fullH = hTiles * T;
    var col = getLinkColor(gate.link);
    var closedH = Math.round(fullH * (1 - gate.openAmount));

    // Prowadnice boczne i górna skrzynia mechanizmu
    px(ctx, x, y, 2, fullH, '#232b40');
    px(ctx, x + T - 2, y, 2, fullH, '#232b40');
    px(ctx, x, y - 2, T, 4, col.dark);
    px(ctx, x + 2, y - 1, T - 4, 2, col.main);

    if (closedH > 2) {
      px(ctx, x + 2, y, T - 4, closedH, '#2a3245');
      // Kraty pionowe
      px(ctx, x + 4, y, 2, closedH, '#697899');
      px(ctx, x + 10, y, 2, closedH, '#697899');
      // Paski ostrzegawcze / kolor powiązania
      for (var sy = 4; sy < closedH - 2; sy += 10) {
        px(ctx, x + 2, y + sy, T - 4, 3, col.dark);
        px(ctx, x + 3, y + sy + 1, T - 6, 1, col.main);
      }
      // Dolna belka bramy
      px(ctx, x + 1, y + closedH - 3, T - 2, 3, col.main);
      px(ctx, x + 2, y + closedH - 2, T - 4, 1, col.light);
    } else {
      // Subtelny wskaźnik otwartej bramy
      ctx.fillStyle = col.main;
      ctx.globalAlpha = 0.25;
      for (var dy = 4; dy < fullH; dy += 8) {
        ctx.fillRect(x + 6, y + dy, 4, 2);
      }
      ctx.globalAlpha = 1;
    }
  }

  /** Cukrowa laska (znajdźka) z delikatnym unoszeniem się i blaskiem */
  function drawCandyCane(ctx, cane, time) {
    if (cane.collected) return;
    var bob = Math.sin(time * 4.2 + cane.x) * 2;
    var x = Math.round(cane.x * T + 4);
    var y = Math.round(cane.y * T + 2 + bob);

    // Miękki błysk za laską
    ctx.fillStyle = 'rgba(255, 240, 200, 0.16)';
    ctx.fillRect(x - 1, y - 1, 10, 13);

    // Kontur ciemny
    px(ctx, x + 1, y, 5, 2, '#2d141c');
    px(ctx, x, y + 1, 2, 4, '#2d141c');
    px(ctx, x + 4, y + 1, 3, 10, '#2d141c');
    px(ctx, x + 3, y + 10, 4, 2, '#2d141c');

    // Wnętrze biało-czerwone w paski
    px(ctx, x + 1, y + 1, 4, 2, P.caneWhite);
    px(ctx, x + 1, y + 2, 1, 2, P.caneRed);
    px(ctx, x + 4, y + 1, 2, 2, P.caneRed);
    px(ctx, x + 4, y + 3, 2, 2, P.caneWhite);
    px(ctx, x + 4, y + 5, 2, 2, P.caneRed);
    px(ctx, x + 4, y + 7, 2, 2, P.caneWhite);
    px(ctx, x + 4, y + 9, 2, 2, P.caneRed);
    // Iskierka
    if (Math.sin(time * 7 + cane.y * 3) > 0.55) {
      px(ctx, x + 7, y + 1, 1, 3, '#fff9db');
      px(ctx, x + 6, y + 2, 3, 1, '#fff9db');
    }
  }

  /** Wyjściowe drzwi fabryki (z wieńcem i światłem za szparami) */
  function drawExitDoor(ctx, exit, unlocked, time) {
    var x = Math.round(exit.x * T);
    var y = Math.round((exit.y - 1) * T); // 2 kafelki wysokości (16×32)

    // Śniegowa rama / zewnętrzny łuk
    px(ctx, x - 3, y - 3, T + 6, 35, '#2b3347');
    px(ctx, x - 2, y - 2, T + 4, 34, unlocked ? '#f5be41' : '#586787');
    px(ctx, x, y, T, 32, unlocked ? '#ffe6a3' : '#241a18');

    if (unlocked) {
      // Uchylone drzwi z ciepłym światłem wyjścia
      var glow = 0.22 + Math.sin(time * 5) * 0.08;
      ctx.fillStyle = 'rgba(255, 224, 130, ' + glow.toFixed(3) + ')';
      ctx.fillRect(x - 10, y - 6, T + 20, 42);
      px(ctx, x + 1, y + 1, T - 2, 30, '#ffd470');
      px(ctx, x + 4, y + 4, T - 8, 26, '#fff4c9');
      // Płatki śniegu w progu
      px(ctx, x + 3, y + 28, 10, 4, P.snow);
      // Strzałka „wyjście” nad drzwiami
      var bob = Math.sin(time * 6) * 1.5;
      px(ctx, x + 6, y - 10 + bob, 4, 2, '#6ee787');
      px(ctx, x + 4, y - 8 + bob, 8, 2, '#6ee787');
      px(ctx, x + 6, y - 6 + bob, 4, 1, '#6ee787');
    } else {
      // Zamknięte drewniane drzwi ze świątecznym wieńcem
      px(ctx, x + 1, y + 1, T - 2, 30, P.doorWood);
      px(ctx, x + 2, y + 2, T - 4, 12, P.doorLight);
      px(ctx, x + 2, y + 16, T - 4, 14, P.doorLight);
      px(ctx, x + 11, y + 15, 2, 2, P.doorGold);
      // Wieniec
      px(ctx, x + 5, y + 5, 6, 6, '#2f8a4c');
      px(ctx, x + 7, y + 7, 2, 2, P.doorLight);
      px(ctx, x + 7, y + 4, 2, 2, '#e03c4b');
    }
  }

  /** Spadające przedmioty: drewniany klocek, koło zębate, pudełko z prezentem */
  function drawHazard(ctx, hazard) {
    var x = Math.round(hazard.x);
    var y = Math.round(hazard.y);
    var s = hazard.size;

    if (hazard.state === 'warning') {
      var blink = Math.floor(hazard.timer * 14) % 2 === 0;
      var cx = Math.round(x + s / 2);
      var wy = Math.round(hazard.spawnY + 2);

      // Przerywana linia toru spadania
      ctx.fillStyle = blink ? 'rgba(255, 76, 92, 0.32)' : 'rgba(255, 209, 102, 0.16)';
      for (var ly = wy + 12; ly < H - 16; ly += 8) {
        ctx.fillRect(cx - 1, ly, 2, 4);
      }

      // Migający znak ostrzegawczy [!]
      px(ctx, cx - 5, wy, 10, 10, blink ? P.warnRed : '#5c1a24');
      px(ctx, cx - 4, wy + 1, 8, 8, blink ? P.warnYellow : '#a63341');
      px(ctx, cx - 1, wy + 2, 2, 4, '#241118');
      px(ctx, cx - 1, wy + 7, 2, 1, '#241118');
      return;
    }

    if (hazard.type === 'block') {
      // Ciężki drewniany klocek z namalowaną gwiazdką/ramką
      px(ctx, x, y, s, s, '#3b2010');
      px(ctx, x + 1, y + 1, s - 2, s - 2, '#b8763e');
      px(ctx, x + 1, y + 1, s - 2, 2, '#dea162');
      px(ctx, x + 2, y + 2, s - 4, s - 4, '#8f5528');
      px(ctx, x + 3, y + 3, s - 6, s - 6, '#e04850');
      px(ctx, x + 5, y + 4, 2, 4, '#ffe5a3');
      px(ctx, x + 4, y + 5, 4, 2, '#ffe5a3');
    } else if (hazard.type === 'gear') {
      // Metalowe koło zębate
      ctx.save();
      ctx.translate(x + s / 2, y + s / 2);
      ctx.rotate(hazard.rot || 0);
      ctx.fillStyle = '#334054';
      ctx.fillRect(-6, -2, 12, 4);
      ctx.fillRect(-2, -6, 4, 12);
      ctx.save();
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-5, -2, 10, 4);
      ctx.fillRect(-2, -5, 4, 10);
      ctx.restore();
      ctx.fillStyle = '#a4b6d1';
      ctx.fillRect(-4, -4, 8, 8);
      ctx.fillStyle = '#5c6f8f';
      ctx.fillRect(-3, -3, 6, 6);
      ctx.fillStyle = '#1b2436';
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    } else {
      // Pudełko z prezentem
      px(ctx, x, y + 1, s, s - 1, '#29121e');
      px(ctx, x + 1, y + 2, s - 2, s - 3, '#c93855');
      px(ctx, x + 1, y + 2, s - 2, 2, '#e65571');
      // Złota wstążka i kokarda
      px(ctx, x + 5, y + 1, 2, s - 1, '#ffd166');
      px(ctx, x + 1, y + 5, s - 2, 2, '#ffd166');
      px(ctx, x + 3, y, 2, 2, '#ffe599');
      px(ctx, x + 7, y, 2, 2, '#ffe599');
    }
  }

  /**
   * Elf Stefan – czytelna pixel-artowa postać (czerwono-zielona czapka,
   * biały pompon, złoty pasek, brązowe buty, animacja biegu, skoku i bezruchu).
   */
  function drawStefan(ctx, player, time) {
    // Miganie w trakcie nieśmiertelności po obrażeniach
    if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 16) % 2 === 0) {
      return;
    }

    var cx = Math.round(player.x + player.w / 2);
    var bottom = Math.round(player.y + player.h);
    var facing = player.facing || 1;
    var isRunning = player.grounded && Math.abs(player.vx) > 8;
    var runFrame = isRunning ? Math.floor(time * 12) % 4 : 0;
    var idleBob = (!isRunning && player.grounded && Math.sin(time * 4) > 0.4) ? 1 : 0;

    ctx.save();
    ctx.translate(cx, bottom);
    ctx.scale(facing, 1);

    // Delikatny cień pod stopami
    if (player.grounded) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.fillRect(-5, -1, 10, 2);
    }

    // Nogi i buty
    if (!player.grounded) {
      px(ctx, -4, -3, 3, 3, P.elfBoot);
      px(ctx, 1, -4, 3, 3, P.elfBoot);
    } else if (isRunning) {
      var leftX = (runFrame === 0 || runFrame === 1) ? -4 : -1;
      var rightX = (runFrame === 0 || runFrame === 1) ? 1 : -2;
      if (runFrame === 2) {
        leftX = 1;
        rightX = -4;
      }
      px(ctx, leftX, -3, 3, 3, P.elfBoot);
      px(ctx, rightX, -3, 3, 3, P.elfBoot);
    } else {
      px(ctx, -4, -3, 3, 3, P.elfBoot);
      px(ctx, 1, -3, 3, 3, P.elfBoot);
    }

    var by = idleBob;

    // Zielony kubraczek elfa + czerwona lamówka
    px(ctx, -4, -9 + by, 8, 6, P.elfGreenDark);
    px(ctx, -3, -9 + by, 6, 5, P.elfGreen);
    // Złoty pasek i klamra
    px(ctx, -4, -5 + by, 8, 1, '#2b1b12');
    px(ctx, -1, -5 + by, 3, 1, P.elfGold);
    // Szalik czerwony
    px(ctx, -4, -10 + by, 8, 2, P.elfRed);

    // Ręka (wyciągnięta, gdy popycha/chwyta skrzynię)
    if (player.pushing || player.grabbing) {
      px(ctx, 3, -9 + by, 4, 2, P.elfGreen);
      px(ctx, 6, -9 + by, 2, 2, P.elfSkin);
    } else {
      var armSwing = isRunning ? (runFrame < 2 ? 1 : -1) : 0;
      px(ctx, -5, -8 + by - armSwing, 2, 3, P.elfGreenDark);
      px(ctx, 3, -8 + by + armSwing, 2, 3, P.elfGreen);
    }

    // Głowa i twarz
    px(ctx, -4, -14 + by, 8, 5, P.elfSkinShade);
    px(ctx, -3, -14 + by, 6, 4, P.elfSkin);
    // Szpiczaste ucho elfa
    px(ctx, -5, -13 + by, 2, 2, P.elfSkin);
    // Oko i rumieniec
    px(ctx, 1, -13 + by, 1, 2, '#1c1118');
    px(ctx, 2, -11 + by, 2, 1, '#eb7f8a');

    // Ikoniczna czapka elfa: zielony otok + czerwony szpic + biały pompon
    px(ctx, -5, -15 + by, 10, 2, P.elfWhite);
    px(ctx, -4, -17 + by, 8, 2, P.elfGreen);
    px(ctx, -5, -19 + by, 7, 2, P.elfRed);
    px(ctx, -6, -20 + by, 4, 2, P.elfRedDark);
    px(ctx, -7, -19 + by, 2, 2, P.elfWhite); // pompon!

    ctx.restore();
  }

  /** Mały dymek podpowiedzi klawisza (np. [E]) */
  function drawKeyHint(ctx, cx, cy, label) {
    var x = Math.round(cx - 5);
    var y = Math.round(cy - 6);
    px(ctx, x, y, 10, 10, '#0b1020');
    px(ctx, x + 1, y + 1, 8, 8, '#f5b942');
    ctx.fillStyle = '#1b1407';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 5, y + 5.5);
  }

  /**
   * Scena finałowa – Domek Świętego Mikołaja w zimową noc z padającym śniegiem,
   * ciepłym światłem w oknach, dymem z komina i szczęśliwym Stefanem.
   */
  function drawSantaCottageScene(ctx, time, snowflakes) {
    // Głębokie zimowe niebo
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#081129');
    sky.addColorStop(0.55, '#132854');
    sky.addColorStop(1, '#26467a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Gwiazdy
    for (var i = 0; i < 42; i++) {
      var sx = (i * 73 + 17) % W;
      var sy = (i * 41 + 9) % 130;
      var twinkle = Math.sin(time * 2.4 + i * 1.7) > 0.25 ? 1 : 0.4;
      ctx.fillStyle = 'rgba(255, 250, 224, ' + twinkle + ')';
      ctx.fillRect(sx, sy, (i % 7 === 0) ? 2 : 1, (i % 7 === 0) ? 2 : 1);
    }

    // Księżyc
    px(ctx, 64, 34, 24, 24, '#fff6cc');
    px(ctx, 62, 38, 28, 16, '#fff6cc');
    px(ctx, 68, 32, 16, 28, '#fff6cc');
    px(ctx, 74, 40, 5, 5, '#e8dba4');
    px(ctx, 68, 48, 3, 3, '#e8dba4');

    // Odległe zaspy i góry
    ctx.fillStyle = '#1b3563';
    ctx.beginPath();
    ctx.moveTo(0, 195);
    ctx.lineTo(70, 152);
    ctx.lineTo(150, 184);
    ctx.lineTo(240, 140);
    ctx.lineTo(350, 178);
    ctx.lineTo(435, 146);
    ctx.lineTo(W, 175);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Choinki w tle
    var trees = [
      { x: 42, y: 198, s: 1.1 },
      { x: 90, y: 194, s: 0.9 },
      { x: 148, y: 196, s: 0.8 },
      { x: 356, y: 195, s: 1.0 },
      { x: 410, y: 200, s: 1.25 },
      { x: 454, y: 198, s: 0.85 }
    ];
    for (var t = 0; t < trees.length; t++) {
      drawPineTree(ctx, trees[t].x, trees[t].y, trees[t].s);
    }

    // Śnieżna ziemia
    px(ctx, 0, 198, W, 72, '#dceaff');
    px(ctx, 0, 198, W, 5, '#f7fbff');
    px(ctx, 0, 214, W, 56, '#c2d8f7');

    // Ścieżka z kamieni do drzwi domku
    px(ctx, 218, 206, 44, 6, '#8d9cb8');
    px(ctx, 210, 218, 58, 7, '#8d9cb8');
    px(ctx, 198, 232, 74, 8, '#7a8ca8');
    px(ctx, 224, 208, 12, 3, '#b8c8e0');
    px(ctx, 238, 220, 14, 3, '#b8c8e0');

    // --- DOMEK ŚWIĘTEGO MIKOŁAJA ---
    var hx = 176;
    var hy = 132;
    var hw = 128;
    var hh = 74;

    // Ciepła poświata od domku na śniegu
    var flicker = 0.24 + Math.sin(time * 6) * 0.03;
    ctx.fillStyle = 'rgba(255, 204, 92, ' + flicker.toFixed(3) + ')';
    ctx.beginPath();
    ctx.ellipse(240, 212, 92, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Komin z cegieł + dym
    px(ctx, hx + 90, hy - 36, 18, 34, '#6b3333');
    px(ctx, hx + 88, hy - 38, 22, 5, '#f2f7ff');
    for (var d = 0; d < 6; d++) {
      var age = (time * 0.5 + d / 6) % 1;
      var dx = hx + 98 + age * 28 + Math.sin(time * 2 + d) * 3;
      var dy = hy - 42 - age * 52;
      var rad = 4 + age * 7;
      ctx.fillStyle = 'rgba(232, 240, 255, ' + (0.45 * (1 - age)).toFixed(3) + ')';
      ctx.fillRect(Math.round(dx - rad / 2), Math.round(dy - rad / 2), Math.round(rad), Math.round(rad));
    }

    // Drewniane ściany z bali
    px(ctx, hx, hy, hw, hh, '#633722');
    for (var logY = hy; logY < hy + hh; logY += 7) {
      px(ctx, hx, logY, hw, 5, (logY % 14 === 0) ? '#7d462b' : '#703e26');
      px(ctx, hx, logY + 5, hw, 2, '#4a2717');
    }

    // Śnieżny dach trójkątny
    ctx.fillStyle = '#3e231a';
    ctx.beginPath();
    ctx.moveTo(hx - 16, hy + 4);
    ctx.lineTo(hx + hw / 2, hy - 42);
    ctx.lineTo(hx + hw + 16, hy + 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f2f7ff';
    ctx.beginPath();
    ctx.moveTo(hx - 14, hy + 1);
    ctx.lineTo(hx + hw / 2, hy - 40);
    ctx.lineTo(hx + hw + 14, hy + 1);
    ctx.lineTo(hx + hw + 6, hy + 5);
    ctx.lineTo(hx + hw / 2, hy - 28);
    ctx.lineTo(hx - 6, hy + 5);
    ctx.closePath();
    ctx.fill();

    // Kolorowe lampki pod okapem dachu
    var bulbs = ['#ff4d5a', '#ffd166', '#4ade80', '#60a5fa'];
    for (var bx = hx - 4; bx <= hx + hw + 4; bx += 10) {
      var col = bulbs[(Math.floor(bx / 10) + Math.floor(time * 2)) % bulbs.length];
      px(ctx, bx, hy + 4, 3, 3, col);
    }

    // Drzwi wejściowe z wieńcem
    px(ctx, hx + 50, hy + 30, 28, 44, '#3d1e14');
    px(ctx, hx + 53, hy + 33, 22, 41, '#8c2b35');
    px(ctx, hx + 56, hy + 36, 16, 15, '#a63844');
    px(ctx, hx + 56, hy + 55, 16, 14, '#a63844');
    px(ctx, hx + 70, hy + 52, 3, 3, '#ffd166');
    // Wieniec
    px(ctx, hx + 60, hy + 39, 8, 8, '#287a43');
    px(ctx, hx + 62, hy + 41, 4, 4, '#a63844');
    px(ctx, hx + 63, hy + 38, 2, 2, '#ff4d5a');

    // Ciepłe, świecące okna po obu stronach
    drawWarmWindow(ctx, hx + 14, hy + 26, 26, 24, time, false);
    drawWarmWindow(ctx, hx + 88, hy + 26, 26, 24, time, true);

    // Latarnia przed domkiem
    px(ctx, 148, 178, 4, 32, '#242c3d');
    px(ctx, 144, 208, 12, 3, '#242c3d');
    px(ctx, 145, 172, 10, 8, '#242c3d');
    px(ctx, 146, 173, 8, 6, '#ffe07d');
    ctx.fillStyle = 'rgba(255, 224, 125, 0.24)';
    ctx.beginPath();
    ctx.arc(150, 176, 16 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Znak „DOMEK MIKOŁAJA”
    px(ctx, 324, 190, 3, 22, '#4f2f1e');
    px(ctx, 306, 182, 42, 12, '#7d4b2d');
    px(ctx, 307, 183, 40, 10, '#a66b41');
    px(ctx, 310, 181, 34, 2, '#f2f7ff');
    ctx.fillStyle = '#fff4d4';
    ctx.font = 'bold 5px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MIKOŁAJ', 327, 190);

    // Uradowany Stefan machający w śniegu
    var hop = Math.abs(Math.sin(time * 4.5)) * 7;
    drawStefan(ctx, {
      x: 204,
      y: 222 - hop,
      w: 10,
      h: 14,
      vx: 0,
      facing: 1,
      grounded: hop < 0.8,
      invulnTimer: 0,
      pushing: false,
      grabbing: true
    }, time);

    // Padający śnieg na pierwszym planie
    ctx.fillStyle = '#ffffff';
    for (var s = 0; s < snowflakes.length; s++) {
      var fl = snowflakes[s];
      ctx.globalAlpha = fl.a;
      ctx.fillRect(Math.round(fl.x), Math.round(fl.y), fl.size, fl.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawWarmWindow(ctx, x, y, w, h, time, withSantaSilhouette) {
    px(ctx, x - 2, y - 2, w + 4, h + 4, '#3d2218');
    var warm = Math.sin(time * 7 + x) > 0 ? '#ffe48f' : '#ffd666';
    px(ctx, x, y, w, h, warm);
    px(ctx, x + 2, y + 2, w - 4, h - 4, '#fff1b8');
    if (withSantaSilhouette) {
      // Sylwetka Świętego Mikołaja w oknie!
      px(ctx, x + 10, y + 7, 6, 5, '#b85c2d');
      px(ctx, x + 8, y + 12, 10, 10, '#8f2930');
      px(ctx, x + 10, y + 4, 6, 3, '#c93844');
      px(ctx, x + 10, y + 10, 6, 4, '#f5e1bf');
    }
    px(ctx, x + w / 2 - 1, y, 2, h, '#4f2c1f');
    px(ctx, x, y + h / 2 - 1, w, 2, '#4f2c1f');
    // Śnieg na parapecie
    px(ctx, x - 3, y + h, w + 6, 3, '#f2f7ff');
  }

  function drawPineTree(ctx, cx, baseY, s) {
    px(ctx, cx - 3 * s, baseY - 10 * s, 6 * s, 10 * s, '#4a2b1c');
    for (var tier = 0; tier < 3; tier++) {
      var tw = (28 - tier * 7) * s;
      var th = 14 * s;
      var ty = baseY - 10 * s - tier * 11 * s;
      ctx.fillStyle = tier === 2 ? '#236647' : '#1a4f38';
      ctx.beginPath();
      ctx.moveTo(cx - tw / 2, ty);
      ctx.lineTo(cx, ty - th);
      ctx.lineTo(cx + tw / 2, ty);
      ctx.closePath();
      ctx.fill();
      // Czapeczka śniegu
      ctx.fillStyle = '#e6f0ff';
      ctx.beginPath();
      ctx.moveTo(cx - tw * 0.25, ty - th * 0.45);
      ctx.lineTo(cx, ty - th);
      ctx.lineTo(cx + tw * 0.25, ty - th * 0.45);
      ctx.closePath();
      ctx.fill();
    }
  }

  SG.sprites = {
    drawFactoryBackground: drawFactoryBackground,
    drawTile: drawTile,
    drawConveyor: drawConveyor,
    drawCrate: drawCrate,
    drawLever: drawLever,
    drawButton: drawButton,
    drawGate: drawGate,
    drawCandyCane: drawCandyCane,
    drawExitDoor: drawExitDoor,
    drawHazard: drawHazard,
    drawStefan: drawStefan,
    drawKeyHint: drawKeyHint,
    drawSantaCottageScene: drawSantaCottageScene
  };
})(window.StefanGame);
