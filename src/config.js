window.StefanGame = window.StefanGame || {};

(function (SG) {
  'use strict';

  SG.CONFIG = {
    // Rozdzielczość logiczna 16:9 i siatka kafelków 30×17
    WIDTH: 480,
    HEIGHT: 270,
    TILE: 16,
    COLS: 30,
    ROWS: 17,

    // Stałe fizyki (wyliczone tak, by skok sięgał ~2.6 kafelka w górę i ~4.7 kafelka w bok)
    PHYSICS: {
      GRAVITY: 720,
      MAX_FALL: 320,
      PLAYER_W: 10,
      PLAYER_H: 14,
      PLAYER_SPEED: 112,
      PLAYER_PUSH_SPEED: 54,
      PLAYER_ACCEL_GROUND: 1200,
      PLAYER_DECEL_GROUND: 1400,
      PLAYER_ACCEL_AIR: 850,
      PLAYER_DECEL_AIR: 320,
      JUMP_VELOCITY: -245,
      JUMP_CUT_MULTIPLIER: 0.46,
      COYOTE_TIME: 0.105,
      JUMP_BUFFER: 0.11,
      CRATE_W: 14,
      CRATE_H: 14,
      CONVEYOR_SPEED: 56,
      KNOCKBACK_X: 110,
      KNOCKBACK_Y: -135
    },

    // Parametry rozgrywki
    MAX_HEARTS: 3,
    INVULN_TIME: 1.2,
    HAZARD_WARN_TIME: 0.7,
    HAZARD_GRAVITY: 420,
    HAZARD_MAX_SPEED: 210,
    MAX_DT: 0.05,
    LEVEL_BANNER_TIME: 2.6,

    // Paleta retro 8-bit/16-bit (ciepłe kontrasty na tle chłodnej fabryki)
    PALETTE: {
      bgTop: '#11182c',
      bgBottom: '#1c2540',
      wallDark: '#232b42',
      wallMid: '#2e3854',
      brickA: '#3b3348',
      brickB: '#4a3d52',
      brickMortar: '#201a29',
      beamDark: '#4f3325',
      beamMid: '#724934',
      beamLight: '#946145',
      steelDark: '#354259',
      steelMid: '#51627f',
      steelLight: '#7b90b0',
      rivet: '#9ab0cf',

      // Elf Stefan
      elfOutline: '#1c1118',
      elfRed: '#e03c4b',
      elfRedDark: '#9e2130',
      elfGreen: '#319c56',
      elfGreenDark: '#1e6939',
      elfSkin: '#f7c59f',
      elfSkinShade: '#de9d74',
      elfBoot: '#4d2b1d',
      elfGold: '#f5c242',
      elfWhite: '#f8f5ec',

      // Obiekty interaktywne
      crateLight: '#c48a4e',
      crateMid: '#9c6632',
      crateDark: '#69401d',
      crateNail: '#3a2210',
      beltBody: '#2b303e',
      beltLight: '#4e5870',
      beltRoller: '#8d9cb8',
      caneWhite: '#f8f5ec',
      caneRed: '#e83b48',
      doorWood: '#633722',
      doorLight: '#8c5132',
      doorGold: '#f5be41',
      snow: '#f2f7ff',
      snowShade: '#bfd4f2',
      warnRed: '#ff4252',
      warnYellow: '#ffd166',

      // Kolory powiązań (dźwignia/przycisk ↔ brama/taśmociąg)
      links: {
        gold:   { main: '#f5b942', dark: '#8c5c0e', light: '#ffe18c' },
        cyan:   { main: '#4ec5e8', dark: '#1e657d', light: '#a3ebff' },
        pink:   { main: '#e8689b', dark: '#7d264b', light: '#ffadc9' },
        lime:   { main: '#72d96a', dark: '#2c6e27', light: '#b8f5b3' }
      }
    }
  };
})(window.StefanGame);
