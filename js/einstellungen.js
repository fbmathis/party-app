// ============================================================
//  EINSTELLUNGEN: Hier kannst du gefahrlos Werte ändern.
// ============================================================

// Adresse deiner Firebase-Datenbank. Solange sie leer ist, läuft
// die App im Testmodus: alles bleibt auf diesem einen Gerät.
PA.DATENBANK = 'https://party-app-e0c37-default-rtdb.europe-west1.firebasedatabase.app';

// Die fünf Teams
PA.TEAMS = [
  { name: 'Fondue',   farbe: '#FFC42E' },
  { name: 'Cervelat', farbe: '#FF6A5E' },
  { name: 'Capuns',   farbe: '#3CCB7F' },
  { name: 'Enzian',   farbe: '#6AA5FF' },
  { name: 'Cüpli',    farbe: '#FF94CB' },
];

// Punkte
PA.STARTPUNKTE = 10;
PA.DUELL_PUNKTE = 8;
PA.SCHAETZ_PUNKTE = 5;         // für die beste Schätzung, dazu kommen die Wetten
PA.GRUPPEN_PUNKTE = {          // je nachdem, wie viele Teams mitspielen
  2: [10, 0],
  3: [10, 5, 0],
  4: [10, 7, 4, 0],
  5: [10, 7, 5, 2, 0],
};
PA.EINSAETZE = [0, 1, 3, 5];   // mögliche Wetteinsätze
PA.WETTZEIT = 30;              // Sekunden, danach geht es auch ohne Wette los
PA.DOPPELTE_RUNDEN = 3;        // so viele Runden am Schluss zählen doppelt

// Diese Spiele kommen an einem Abend mehrmals dran, wenn es mehr Runden als Spiele gibt
PA.MEHRMALS = { gruppe: ['schaetzen'], duell: ['seilziehen', 'anagramm'] };

// Einzelne Spiele
PA.SEILZIEHEN_SEKUNDEN = 10;
PA.TILES_PRO_TEAM = 20;
PA.TILE_STRAFE = 1000;         // Pause nach einem Fehler, in Millisekunden
