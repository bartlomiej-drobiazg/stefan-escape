window.StefanGame = window.StefanGame || {};

/*
 * ============================================================================
 *  DEFINICJE POZIOMÓW – „Ucieczka Stefana”
 * ============================================================================
 *  Jak dodać 4. poziom (bez jakichkolwiek zmian w silniku gry)?
 *
 *  1. Dopisz nowy obiekt na końcu tablicy window.StefanGame.LEVELS poniżej.
 *  2. Siatka `tilemap` musi mieć dokładnie 17 wierszy po 30 znaków (480×270 px,
 *     kafelek 16×16 px):
 *       ' ' – puste powietrze
 *       '#' – mur / podłoga fabryki
 *       '=' – drewniano-stalowa platforma
 *       'M' – stalowy dźwigar (sufit / kolumna)
 *  3. Współrzędne obiektów podawane są w kafelkach (kolumna x: 0..29, wiersz y: 0..16):
 *       player:    { x, y }                          – pozycja startowa Stefana
 *       exit:      { x, y }                          – drzwi wyjściowe (wys. 2 kafelki, stoją na y+1)
 *       crates:    [{ x, y }]                        – drewniane skrzynie (14×14 px)
 *       levers:    [{ x, y, link, active?, targets }]
 *                    targets: ['gate' | 'conveyor'] – opcjonalnie steruje bramami i/lub taśmociągami
 *       buttons:   [{ x, y, link }]                  – przyciski naciskowe na podłodze
 *       gates:     [{ x, y, height, link, openByDefault? }]
 *       conveyors: [{ x, y, width, dir, link? }]     – dir: -1 (lewo) lub 1 (prawo)
 *       canes:     [{ x, y }]                        – 5 cukrowych lasek na poziom
 *       spawners:  [{ x, y, type, interval, initialDelay? }]
 *                    type: 'block' | 'gear' | 'gift'
 *  4. Ostatni poziom w tablicy automatycznie uruchamia scenę finałową przed
 *     domkiem Świętego Mikołaja!
 * ============================================================================
 */

(function (SG) {
  'use strict';

  SG.LEVELS = [
    // ========================================================================
    // POZIOM 1 – HALA PAKOWANIA
    // Nauka skakania, dźwignia otwierająca bramę, skrzynia + przycisk naciskowy
    // oraz pierwsze spadające drewniane klocki.
    // ========================================================================
    {
      id: 1,
      name: 'Hala Pakowania',
      theme: 0,
      tilemap: [
        'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMM', // 0
        '#             #          #   #', // 1
        '#             #          #   #', // 2
        '#             #          #   #', // 3
        '#             #          #   #', // 4
        '#             #          #   #', // 5
        '#             #          #   #', // 6
        '#             #          #   #', // 7
        '#===          #          #   #', // 8
        '#             #          #   #', // 9
        '#    ====     #          #   #', // 10
        '#             # ===      #   #', // 11
        '#         ====#          #   #', // 12
        '#             #    ====  #   #', // 13
        '#    ====                    #', // 14
        '#                            #', // 15
        '##############################'  // 16
      ],
      player: { x: 2, y: 15 },
      exit: { x: 27, y: 15 },
      crates: [
        { x: 18, y: 15 }
      ],
      levers: [
        { x: 12, y: 11, link: 'gold', active: false }
      ],
      buttons: [
        { x: 23, y: 15, link: 'cyan' }
      ],
      gates: [
        { x: 14, y: 14, height: 2, link: 'gold' },
        { x: 25, y: 14, height: 2, link: 'cyan' }
      ],
      conveyors: [],
      canes: [
        { x: 6, y: 13 },  // Na pierwszej platformie
        { x: 6, y: 9 },   // Środkowa platforma bonusowa
        { x: 2, y: 7 },   // Wysoka półka po lewej
        { x: 20, y: 12 }, // Nad skrzynią (skok ze skrzyni!)
        { x: 17, y: 10 }  // Półka po prawej (z platformy 19..22)
      ],
      spawners: [
        { x: 9, y: 1, type: 'block', interval: 3.4, initialDelay: 1.4 },
        { x: 20, y: 1, type: 'block', interval: 3.9, initialDelay: 2.2 },
        { x: 23, y: 1, type: 'block', interval: 4.5, initialDelay: 3.1 }
      ]
    },

    // ========================================================================
    // POZIOM 2 – LINIA PRODUKCYJNA
    // Taśmociągi przesuwające Stefana i skrzynię, dźwignia odwracająca kierunek
    // taśmociągu, więcej spadających kół zębatych i klocków.
    // ========================================================================
    {
      id: 2,
      name: 'Linia Produkcyjna',
      theme: 1,
      tilemap: [
        'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMM', // 0
        '#                        #   #', // 1
        '#                        #   #', // 2
        '#                        #   #', // 3
        '#                        #   #', // 4
        '#                        #   #', // 5
        '#                        #   #', // 6
        '#                ===     #   #', // 7
        '#                        #   #', // 8
        '#                     ===#   #', // 9
        '#===                     #   #', // 10
        '#                   =====#   #', // 11
        '#     ======             #   #', // 12
        '#                            #', // 13
        '#####                        #', // 14
        '#####             ############', // 15
        '##############################'  // 16
      ],
      player: { x: 2, y: 13 },
      exit: { x: 27, y: 14 },
      crates: [
        { x: 11, y: 14 }
      ],
      levers: [
        { x: 21, y: 10, link: 'gold', active: false }
      ],
      buttons: [
        { x: 22, y: 14, link: 'cyan' }
      ],
      gates: [
        { x: 25, y: 13, height: 2, link: 'cyan' }
      ],
      conveyors: [
        // Dolny odwracalny taśmociąg: startuje w lewo (-1), po przełączeniu dźwigni
        // jedzie w prawo (+1) i dowozi skrzynię pod przycisk naciskowy!
        { x: 5, y: 15, width: 13, dir: -1, link: 'gold' },
        // Górny taśmociąg pomocniczy jadący w prawo (+1)
        { x: 13, y: 12, width: 6, dir: 1 }
      ],
      canes: [
        { x: 2, y: 9 },   // Górna lewa półka
        { x: 9, y: 11 },  // Środkowa platforma przed taśmociągiem
        { x: 16, y: 10 }, // Nad górnym taśmociągiem (skok w biegu!)
        { x: 23, y: 8 },  // Nad złotą dźwignią
        { x: 17, y: 6 }   // Najwyższa półka w centrum
      ],
      spawners: [
        { x: 9, y: 1, type: 'gear', interval: 2.9, initialDelay: 1.2 },
        { x: 15, y: 1, type: 'block', interval: 3.4, initialDelay: 2.0 },
        { x: 19, y: 1, type: 'gear', interval: 3.2, initialDelay: 2.7 },
        { x: 23, y: 1, type: 'gear', interval: 3.7, initialDelay: 1.8 }
      ]
    },

    // ========================================================================
    // POZIOM 3 – MAGAZYN GŁÓWNY / WYJŚCIE
    // Połączenie wszystkich mechanik: złota dźwignia + brama, taśmociągi,
    // dźwignia odwracająca kierunek, skrzynia na przycisku otwierającym wyjście
    // wprost do domku Świętego Mikołaja.
    // ========================================================================
    {
      id: 3,
      name: 'Magazyn Główny',
      theme: 2,
      tilemap: [
        'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMM', // 0
        '#         #              #   #', // 1
        '#         #              #   #', // 2
        '#         #              #   #', // 3
        '#         #              #   #', // 4
        '#         #              #   #', // 5
        '#         #              #   #', // 6
        '#         #              #   #', // 7
        '#         #     ===  ====#   #', // 8
        '#===      #===           #   #', // 9
        '#         #              #   #', // 10
        '# ====    #        ===== #   #', // 11
        '#         #              #   #', // 12
        '#     ===             ===    #', // 13
        '#                            #', // 14
        '#############      ###########', // 15
        '##############################'  // 16
      ],
      player: { x: 2, y: 14 },
      exit: { x: 27, y: 14 },
      crates: [
        { x: 15, y: 14 }
      ],
      levers: [
        { x: 3, y: 10, link: 'gold', active: false },
        { x: 21, y: 10, link: 'cyan', active: false }
      ],
      buttons: [
        { x: 20, y: 14, link: 'pink' }
      ],
      gates: [
        { x: 10, y: 13, height: 2, link: 'gold' },
        { x: 25, y: 13, height: 2, link: 'pink' }
      ],
      conveyors: [
        // Dolny taśmociąg przed przyciskiem: po przełączeniu niebieskiej dźwigni
        // odwraca się w prawo i podwozi skrzynię pod przycisk otwierający wyjście!
        { x: 13, y: 15, width: 6, dir: -1, link: 'cyan' },
        // Górny taśmociąg w magazynie jadący w lewo (-1)
        { x: 13, y: 10, width: 4, dir: -1 }
      ],
      canes: [
        { x: 7, y: 12 },  // Na stopniu w pierwszej sali
        { x: 2, y: 8 },   // Górna lewa półka
        { x: 12, y: 8 },  // Za górnym taśmociągiem
        { x: 16, y: 7 },  // Środkowa wysoka półka
        { x: 23, y: 7 }   // Najwyższa półka przy bramie wyjściowej
      ],
      spawners: [
        { x: 8, y: 1, type: 'block', interval: 3.1, initialDelay: 1.4 },
        { x: 14, y: 1, type: 'gear', interval: 2.7, initialDelay: 1.0 },
        { x: 18, y: 1, type: 'gift', interval: 3.2, initialDelay: 2.0 },
        { x: 20, y: 1, type: 'gear', interval: 3.0, initialDelay: 2.6 },
        { x: 24, y: 1, type: 'block', interval: 3.8, initialDelay: 1.7 }
      ]
    }
  ];
})(window.StefanGame);
