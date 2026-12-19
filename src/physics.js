window.StefanGame = window.StefanGame || {};

(function (SG) {
  'use strict';

  var T = SG.CONFIG.TILE;
  var W = SG.CONFIG.WIDTH;
  var H = SG.CONFIG.HEIGHT;
  var PH = SG.CONFIG.PHYSICS;

  function aabbOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  /** Zwraca listę wszystkich statycznych przeszkód (kafelki, taśmociągi, zamknięte bramy) */
  function getSolidRects(level, excludeCrate) {
    var rects = [];
    var grid = level.grid;
    for (var gy = 0; gy < grid.length; gy++) {
      var row = grid[gy];
      for (var gx = 0; gx < row.length; gx++) {
        if (row[gx] !== ' ') {
          rects.push({ x: gx * T, y: gy * T, w: T, h: T, kind: 'tile' });
        }
      }
    }

    for (var i = 0; i < level.conveyors.length; i++) {
      var c = level.conveyors[i];
      rects.push({
        x: c.x * T,
        y: c.y * T,
        w: c.width * T,
        h: T,
        kind: 'conveyor',
        dir: c.dir
      });
    }

    for (var g = 0; g < level.gates.length; g++) {
      var gate = level.gates[g];
      var hTiles = gate.height || 2;
      var closedH = hTiles * T * (1 - gate.openAmount);
      if (closedH > 4) {
        rects.push({
          x: gate.x * T + 2,
          y: gate.y * T,
          w: T - 4,
          h: closedH,
          kind: 'gate'
        });
      }
    }

    for (var k = 0; k < level.crates.length; k++) {
      var cr = level.crates[k];
      if (cr === excludeCrate) continue;
      rects.push({ x: cr.x, y: cr.y, w: cr.w, h: cr.h, kind: 'crate', ref: cr });
    }

    return rects;
  }

  /** Sprawdza, czy byt stoi na taśmociągu i zwraca jego kierunek (-1 / 0 / 1) */
  function getConveyorDirUnder(entity, conveyors) {
    var footY = entity.y + entity.h;
    for (var i = 0; i < conveyors.length; i++) {
      var c = conveyors[i];
      var cx = c.x * T;
      var cy = c.y * T;
      var cw = c.width * T;
      if (
        entity.x + entity.w > cx + 1 &&
        entity.x < cx + cw - 1 &&
        Math.abs(footY - cy) <= 1.5
      ) {
        return c.dir;
      }
    }
    return 0;
  }

  /** Bezpieczne przesunięcie obiektu w osi X względem przeszkód */
  function moveEntityX(entity, dx, solids) {
    entity.x += dx;
    var hit = null;

    if (entity.x < 0) {
      entity.x = 0;
      hit = { kind: 'bound' };
    } else if (entity.x + entity.w > W) {
      entity.x = W - entity.w;
      hit = { kind: 'bound' };
    }

    for (var i = 0; i < solids.length; i++) {
      var s = solids[i];
      if (aabbOverlap(entity.x, entity.y, entity.w, entity.h, s.x, s.y, s.w, s.h)) {
        if (dx > 0) {
          entity.x = s.x - entity.w;
        } else if (dx < 0) {
          entity.x = s.x + s.w;
        }
        hit = s;
      }
    }
    return hit;
  }

  /** Bezpieczne przesunięcie obiektu w osi Y względem przeszkód */
  function moveEntityY(entity, dy, solids) {
    entity.y += dy;
    var grounded = false;
    var hitCeiling = false;

    for (var i = 0; i < solids.length; i++) {
      var s = solids[i];
      if (aabbOverlap(entity.x, entity.y, entity.w, entity.h, s.x, s.y, s.w, s.h)) {
        if (dy > 0) {
          entity.y = s.y - entity.h;
          entity.vy = 0;
          grounded = true;
        } else if (dy < 0) {
          entity.y = s.y + s.h;
          entity.vy = 0;
          hitCeiling = true;
        }
      }
    }

    // Zabezpieczenie przed wypadnięciem poza dolną krawędź mapy
    if (entity.y + entity.h > H) {
      entity.y = H - entity.h;
      entity.vy = 0;
      grounded = true;
    }

    return { grounded: grounded, hitCeiling: hitCeiling };
  }

  /** Próba przesunięcia skrzyni w poziomie o dx (z kolizjami i sprawdzeniem innych skrzyń) */
  function tryMoveCrateX(crate, dx, level) {
    var oldX = crate.x;
    var solids = getSolidRects(level, crate);
    moveEntityX(crate, dx, solids);
    return crate.x - oldX;
  }

  /** Znajduje skrzynię obok gracza (do chwycenia klawiszem E / F / Shift) */
  function findAdjacentCrate(player, crates) {
    for (var i = 0; i < crates.length; i++) {
      var c = crates[i];
      var vertOverlap = player.y + player.h > c.y + 2 && player.y < c.y + c.h - 2;
      if (!vertOverlap) continue;
      var distRight = Math.abs((player.x + player.w) - c.x);
      var distLeft = Math.abs(player.x - (c.x + c.w));
      if (distRight <= 5 || distLeft <= 5) {
        return {
          crate: c,
          side: distRight <= distLeft ? 1 : -1 // 1 = skrzynia po prawej, -1 = po lewej
        };
      }
    }
    return null;
  }

  /**
   * Aktualizacja fizyki skrzyń (grawitacja + taśmociągi).
   */
  function updateCrates(level, dt, player) {
    for (var i = 0; i < level.crates.length; i++) {
      var cr = level.crates[i];
      var convDir = cr.grounded ? getConveyorDirUnder(cr, level.conveyors) : 0;

      // Sprawdź, czy Stefan stoi bezpośrednio na tej skrzyni (aby jechał razem z nią!)
      var playerRiding = Boolean(
        player &&
        player.grounded &&
        player.x + player.w > cr.x + 1 &&
        player.x < cr.x + cr.w - 1 &&
        Math.abs((player.y + player.h) - cr.y) <= 1.5
      );

      // Taśmociąg przesuwa skrzynię, jeśli stoi na pasie
      if (convDir !== 0) {
        var moved = tryMoveCrateX(cr, convDir * PH.CONVEYOR_SPEED * dt, level);
        if (playerRiding && Math.abs(moved) > 0.001) {
          var pSolids = getSolidRects(level, cr);
          moveEntityX(player, moved, pSolids);
        }
      }

      // Grawitacja
      cr.vy = Math.min(PH.MAX_FALL, cr.vy + PH.GRAVITY * dt);
      var solids = getSolidRects(level, cr);
      var resY = moveEntityY(cr, cr.vy * dt, solids);
      cr.grounded = resY.grounded;
    }
  }

  /**
   * Aktualizacja fizyki gracza:
   * - przyspieszenie i hamowanie,
   * - coyote time, jump buffer, zmienna wysokość skoku,
   * - popychanie skrzyń ruchem i chwytanie/ciągnięcie (E/F/Shift),
   * - wpływ taśmociągów.
   */
  function updatePlayer(player, input, level, dt, callbacks) {
    var wasGrounded = player.grounded;
    player.pushing = false;
    player.grabbing = false;
    player.grabbedCrate = null;

    if (player.invulnTimer > 0) {
      player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    }

    var moveInput = (input.right ? 1 : 0) - (input.left ? 1 : 0);

    // Sprawdzenie chwytania skrzyni (przytrzymanie E / F / Shift na ziemi)
    var adj = (player.grounded && input.interactHold) ? findAdjacentCrate(player, level.crates) : null;
    if (adj) {
      player.grabbing = true;
      player.grabbedCrate = adj.crate;
      player.facing = adj.side;
    } else if (moveInput !== 0 && player.knockbackTimer <= 0) {
      player.facing = moveInput;
    }

    if (player.knockbackTimer > 0) {
      player.knockbackTimer = Math.max(0, player.knockbackTimer - dt);
    }

    // Docelowa prędkość pozioma
    var maxSpeed = player.grabbing ? PH.PLAYER_PUSH_SPEED : PH.PLAYER_SPEED;
    var targetVx = moveInput * maxSpeed;

    if (player.knockbackTimer <= 0) {
      var accel = player.grounded
        ? (moveInput !== 0 ? PH.PLAYER_ACCEL_GROUND : PH.PLAYER_DECEL_GROUND)
        : (moveInput !== 0 ? PH.PLAYER_ACCEL_AIR : PH.PLAYER_DECEL_AIR);

      if (player.vx < targetVx) {
        player.vx = Math.min(targetVx, player.vx + accel * dt);
      } else if (player.vx > targetVx) {
        player.vx = Math.max(targetVx, player.vx - accel * dt);
      }
    }

    // Coyote time & jump buffer
    if (player.grounded) {
      player.coyoteTimer = PH.COYOTE_TIME;
    } else {
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }

    if (input.jumpPressed) {
      player.jumpBufferTimer = PH.JUMP_BUFFER;
    } else {
      player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
    }

    // Wykonanie skoku
    if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
      player.vy = PH.JUMP_VELOCITY;
      player.grounded = false;
      player.coyoteTimer = 0;
      player.jumpBufferTimer = 0;
      player.grabbing = false;
      player.grabbedCrate = null;
      if (callbacks && callbacks.onJump) callbacks.onJump(player);
    }

    // Zmienna wysokość skoku po puszczeniu klawisza
    if (input.jumpReleased && player.vy < -65) {
      player.vy *= PH.JUMP_CUT_MULTIPLIER;
    }

    // Grawitacja
    player.vy = Math.min(PH.MAX_FALL, player.vy + PH.GRAVITY * dt);

    // Wpływ taśmociągu pod stopami gracza
    var convDir = player.grounded ? getConveyorDirUnder(player, level.conveyors) : 0;
    var dx = (player.vx + convDir * PH.CONVEYOR_SPEED) * dt;

    // Obsługa ciągnięcia/popychania chwyconej skrzyni
    if (player.grabbing && player.grabbedCrate && Math.abs(moveInput) > 0) {
      var cr = player.grabbedCrate;
      var pulling = moveInput !== adj.side;
      var desiredDx = player.vx * dt;
      if (pulling) {
        // Najpierw przesuń gracza, potem pociągnij skrzynię za nim
        var solidsPlayer = getSolidRects(level, null);
        var movedP = player.x;
        moveEntityX(player, desiredDx + convDir * PH.CONVEYOR_SPEED * dt, solidsPlayer);
        var actualPDx = player.x - movedP;
        if (Math.abs(actualPDx) > 0.01) {
          tryMoveCrateX(cr, actualPDx, level);
          player.pushing = true;
          if (callbacks && callbacks.onPush) callbacks.onPush(cr);
        }
      } else {
        // Pchanie chwyconej skrzyni
        var pushed = tryMoveCrateX(cr, desiredDx, level);
        if (Math.abs(pushed) > 0.01) {
          player.pushing = true;
          if (callbacks && callbacks.onPush) callbacks.onPush(cr);
        }
        var solidsAfter = getSolidRects(level, null);
        moveEntityX(player, desiredDx + convDir * PH.CONVEYOR_SPEED * dt, solidsAfter);
      }
    } else {
      // Standardowy ruch gracza z automatycznym popychaniem skrzyń
      var solids = getSolidRects(level, null);
      var hitX = moveEntityX(player, dx, solids);

      if (hitX && hitX.kind === 'crate' && player.grounded && moveInput !== 0) {
        var crate = hitX.ref;
        var pushingDir = moveInput > 0 ? 1 : -1;
        var pushStep = pushingDir * PH.PLAYER_PUSH_SPEED * dt;
        var crateMoved = tryMoveCrateX(crate, pushStep, level);
        if (Math.abs(crateMoved) > 0.01) {
          player.x += crateMoved;
          player.vx = pushingDir * PH.PLAYER_PUSH_SPEED;
          player.pushing = true;
          if (callbacks && callbacks.onPush) callbacks.onPush(crate);
        }
      }
    }

    // Ruch w osi Y
    var solidsY = getSolidRects(level, null);
    var resY = moveEntityY(player, player.vy * dt, solidsY);
    player.grounded = resY.grounded;

    // Zdarzenie lądowania
    if (!wasGrounded && player.grounded && callbacks && callbacks.onLand) {
      callbacks.onLand(player);
    }

    // Bezpieczne granice mapy (na wypadek skrajnego zakleszczenia)
    if (player.x < T) player.x = Math.max(0, player.x);
    if (player.x + player.w > W - T) player.x = Math.min(W - player.w, player.x);
  }

  /** Sprawdza, czy obiekt naciska na przycisk naciskowy */
  function updateButtons(level, player, onButtonToggle) {
    for (var i = 0; i < level.buttons.length; i++) {
      var btn = level.buttons[i];
      var bx = btn.x * T + 2;
      var by = btn.y * T + 10;
      var bw = 12;
      var bh = 7;

      var pressed = aabbOverlap(player.x, player.y, player.w, player.h, bx, by, bw, bh);
      if (!pressed) {
        for (var c = 0; c < level.crates.length; c++) {
          var cr = level.crates[c];
          if (aabbOverlap(cr.x, cr.y, cr.w, cr.h, bx, by, bw, bh)) {
            pressed = true;
            break;
          }
        }
      }

      if (pressed !== btn.pressed) {
        btn.pressed = pressed;
        if (onButtonToggle) onButtonToggle(btn, pressed);
      }
    }
  }

  SG.physics = {
    aabbOverlap: aabbOverlap,
    getSolidRects: getSolidRects,
    updateCrates: updateCrates,
    updatePlayer: updatePlayer,
    updateButtons: updateButtons
  };
})(window.StefanGame);
