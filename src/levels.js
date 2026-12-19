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
    },

    // ========================================================================
    // POZIOM 4 – STAJNIA PÓŁNOCNA (Wprowadzenie do stajni)
    // Pierwsze renifery z sygnalizacją [!] i krótką szarżą, dźwignia zamykająca
    // zagrodę oraz skrzynia na przycisku otwierającym wyjście.
    // ========================================================================
    {
      id: 4,
      name: 'Stajnia Północna',
      theme: 'stable',
      tilemap: [
        'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMM', // 0
        '#                        #   #', // 1
        '#                        #   #', // 2
        '#                        #   #', // 3
        '#                        #   #', // 4
        '#                        #   #', // 5
        '#                        #   #', // 6
        '#                        #   #', // 7
        '#                    ====#   #', // 8
        '#                ===     #   #', // 9
        '#                        #   #', // 10
        '#===    ====  ========== #   #', // 11
        '#           #            #   #', // 12
        '#   ===                      #', // 13
        '#                            #', // 14
        '##############################', // 15
        '##############################'  // 16
      ],
      player: { x: 2, y: 14 },
      exit: { x: 27, y: 14 },
      crates: [
        { x: 17, y: 14 }
      ],
      levers: [
        // Zamyka bramę zagrody pod nadprożem (col 12), oddzielając renifera #1
        { x: 10, y: 10, link: 'gold', active: false }
      ],
      buttons: [
        { x: 22, y: 14, link: 'cyan' }
      ],
      gates: [
        { x: 12, y: 13, height: 2, link: 'gold', openByDefault: true },
        { x: 25, y: 13, height: 2, link: 'cyan' }
      ],
      conveyors: [],
      canes: [
        { x: 5, y: 12 },  // Na stopniu startowym
        { x: 2, y: 10 },  // Lewa półka bonusowa
        { x: 9, y: 10 },  // Obok złotej dźwigni zagrody
        { x: 18, y: 8 },  // Nad reniferem #2 na górnym pomoście
        { x: 23, y: 7 }   // Najwyższa belka nad sianem
      ],
      spawners: [
        { x: 16, y: 1, type: 'block', interval: 4.5, initialDelay: 2.2 }
      ],
      reindeerSpawns: [
        // Patrol na głównym torze (można go zamknąć w lewej zagrodzie bramą 'gold')
        { x: 8, y: 14, minX: 5, maxX: 11, dir: 1, patrolSpeed: 36, chargeSpeed: 112, detectRange: 84 },
        // Renifer na górnym pomoście pilnujący bonusowych lasek
        { x: 17, y: 10, minX: 14, maxX: 22, dir: -1, patrolSpeed: 38, chargeSpeed: 118, detectRange: 88 }
      ]
    },

    // ========================================================================
    // POZIOM 5 – KORYTARZE I ZAGRODY
    // Dłuższe korytarze z szarżującymi reniferami, dwie dźwignie sterujące
    // zagrodą i bramą do galerii, skrzynia na przycisku wyjściowym.
    // ========================================================================
    {
      id: 5,
      name: 'Korytarze i Zagrody',
      theme: 'stable',
      tilemap: [
        'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMM', // 0
        '#              #         #   #', // 1
        '#              #         #   #', // 2
        '#              #         #   #', // 3
        '#              #         #   #', // 4
        '#              #         #   #', // 5
        '#              #         #   #', // 6
        '#          ====#         #   #', // 7
        '#              #         #   #', // 8
        '#      ===          =====#   #', // 9
        '#                        #   #', // 10
        '#    ======   ===========#   #', // 11
        '#         #              #   #', // 12
        '#===                         #', // 13
        '#                            #', // 14
        '##############################', // 15
        '##############################'  // 16
      ],
      player: { x: 2, y: 14 },
      exit: { x: 27, y: 14 },
      crates: [
        { x: 17, y: 14 }
      ],
      levers: [
        // Złota dźwignia zamyka bramę zagrody na dole (col 10)
        { x: 9, y: 10, link: 'gold', active: false },
        // Niebieska dźwignia otwiera bramę (col 15) do górnej zagrody z laskami
        { x: 14, y: 10, link: 'cyan', active: false }
      ],
      buttons: [
        { x: 22, y: 14, link: 'pink' }
      ],
      gates: [
        { x: 10, y: 13, height: 2, link: 'gold', openByDefault: true },
        { x: 15, y: 9, height: 2, link: 'cyan' },
        { x: 25, y: 13, height: 2, link: 'pink' }
      ],
      conveyors: [],
      canes: [
        { x: 2, y: 12 },  // Na stopniu startowym
        { x: 7, y: 10 },  // Nad długim korytarzem renifera #1
        { x: 13, y: 6 },  // Wysoka belka po lewej stronie
        { x: 19, y: 10 }, // W górnej zagrodzie za bramą 'cyan'
        { x: 23, y: 8 }   // Na najwyższej półce po prawej
      ],
      spawners: [
        { x: 13, y: 1, type: 'block', interval: 4.0, initialDelay: 1.8 },
        { x: 20, y: 1, type: 'gift', interval: 4.3, initialDelay: 2.5 }
      ],
      reindeerSpawns: [
        // Dłuższy tor patrolowy z szybszą szarżą na dole
        { x: 7, y: 14, minX: 4, maxX: 15, dir: 1, patrolSpeed: 42, chargeSpeed: 128, detectRange: 104 },
        // Strażnik przycisku wyjściowego (odbija się od skrzyni i jej nie niszczy)
        { x: 21, y: 14, minX: 18, maxX: 23, dir: -1, patrolSpeed: 38, chargeSpeed: 122, detectRange: 90 },
        // Renifer w górnej zagrodzie za bramą 'cyan'
        { x: 19, y: 10, minX: 16, maxX: 23, dir: -1, patrolSpeed: 40, chargeSpeed: 124, detectRange: 94 }
      ]
    },

    // ========================================================================
    // POZIOM 6 – WIELKA STAJNIA (FINAŁ KAMPANII)
    // Połączenie reniferów, bramy zagrody, taśmociągów, dźwigni odwracającej
    // kierunek, skrzyni na przycisku wyjściowym i spadających przedmiotów!
    // ========================================================================
    {
      id: 6,
      name: 'Wielka Stajnia',
      theme: 'stable',
      tilemap: [
        'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMM', // 0
        '#          #             #   #', // 1
        '#          #             #   #', // 2
        '#          #             #   #', // 3
        '#          #             #   #', // 4
        '#          #             #   #', // 5
        '#          #             #   #', // 6
        '#          #             #   #', // 7
        '#          # ===         #   #', // 8
        '#    ====  #          ===#   #', // 9
        '#          #             #   #', // 10
        '#=== ===== # =========== #   #', // 11
        '#          #             #   #', // 12
        '#===                   ==    #', // 13
        '#                            #', // 14
        '##############      ##########', // 15
        '##############################'  // 16
      ],
      player: { x: 2, y: 14 },
      exit: { x: 27, y: 14 },
      crates: [
        { x: 15, y: 14 },
        { x: 3, y: 14 },
      ],
      levers: [
        // Złota dźwignia otwiera przejście z lewej zagrody do głównej stajni
        { x: 8, y: 10, link: 'gold', active: false },
        // Niebieska dźwignia odwraca dolny taśmociąg w prawo pod przycisk 'pink'
        { x: 13, y: 10, link: 'cyan', active: false }
      ],
      buttons: [
        { x: 20, y: 14, link: 'pink' }
      ],
      gates: [
        { x: 11, y: 13, height: 2, link: 'gold' },
        { x: 25, y: 13, height: 2, link: 'pink' }
      ],
      conveyors: [
        // Odwracalny taśmociąg przed przyciskiem wyjściowym
        { x: 14, y: 15, width: 6, dir: -1, link: 'cyan' },
        // Górny taśmociąg pomocniczy nad galerią renifera
        { x: 15, y: 9, width: 5, dir: 1 }
      ],
      canes: [
        { x: 2, y: 10 },  // Górna lewa półka
        { x: 6, y: 8 },   // Wysoko nad złotą dźwignią
        { x: 13, y: 7 },  // Nad lewym końcem górnego taśmociągu
        { x: 17, y: 7 },  // Skok w biegu z górnego taśmociągu
        { x: 23, y: 8 }   // Przy prawej ścianie przed wyjściem
      ],
      spawners: [
        { x: 8, y: 1, type: 'block', interval: 3.9, initialDelay: 1.8 },
        { x: 16, y: 1, type: 'gift', interval: 3.7, initialDelay: 1.4 },
        { x: 20, y: 1, type: 'gear', interval: 3.6, initialDelay: 2.3 },
        { x: 23, y: 1, type: 'block', interval: 4.2, initialDelay: 2.9 }
      ],
      reindeerSpawns: [
        // Renifer w sali startowej
        { x: 7, y: 14, minX: 4, maxX: 10, dir: 1, patrolSpeed: 40, chargeSpeed: 126, detectRange: 90 },
        // Renifer pilnujący niebieskiej dźwigni na górnej galerii
        { x: 18, y: 10, minX: 13, maxX: 22, dir: -1, patrolSpeed: 42, chargeSpeed: 132, detectRange: 102 },
        // Strażnik finałowego przycisku na dole (odbija się od skrzyni)
        { x: 22, y: 14, minX: 19, maxX: 23, dir: -1, patrolSpeed: 36, chargeSpeed: 118, detectRange: 82 }
      ]
    }
  ];
})(window.StefanGame);
