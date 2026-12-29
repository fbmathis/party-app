// ============================================================
//  EINSTELLUNGEN: Hier kannst du gefahrlos Werte ändern.
// ============================================================

// Adresse deiner Firebase-Datenbank. Ist sie leer, läuft die App
// im Testmodus: alles bleibt auf diesem einen Gerät.
PA.DATENBANK = 'https://party-app-e0c37-default-rtdb.europe-west1.firebasedatabase.app';

// Die fünf Teams
PA.TEAMS = [
  { name: 'Fondue',   farbe: '#FFC42E' },
  { name: 'Cervelat', farbe: '#FF6A5E' },
  { name: 'Capuns',   farbe: '#3CCB7F' },
  { name: 'Enzian',   farbe: '#6AA5FF' },
  { name: 'Cüpli',    farbe: '#FF94CB' },
];

// Punkte nach Rang, je nachdem, wie viele Teams mitspielen.
// Bei Gleichstand werden die Punkte der betroffenen Ränge geteilt und aufgerundet.
PA.PUNKTE = {
  2: [10, 0],
  3: [10, 5, 0],
  4: [10, 7, 4, 0],
  5: [10, 7, 5, 2, 0],
};
PA.DOPPELTE_RUNDEN = 3;        // so viele Runden am Schluss zählen doppelt

// Pausen nach einem Spiel, in Sekunden
PA.PAUSE_EIGENES = 2;          // eigenes Resultat
PA.PAUSE_NAMEN = 5;            // Liste mit allen Namen

// Einzelne Spiele
PA.RENNEN_RUNDEN = 3;          // Rennauto: Runden auf der Strecke
PA.RENNEN_TIPPS = 80;          // Rennauto: Tipps pro Person und Runde
PA.TILES_FELDER = 24;          // Tile-Jagd: Felder auf dem Bildschirm
PA.TILES_TREFFER = 30;         // Tile-Jagd: Treffer pro Team
PA.ZAHLEN = 24;                // Zahlenjagd: Zahlen von 1 bis ...
PA.STRAFE = 1000;              // Pause nach einem Fehler, in Millisekunden
PA.ANAGRAMM_WOERTER = 5;       // Anagramm: Wörter pro Runde
PA.ANAGRAMM_ZEIT = 15;         // Anagramm: Sekunden pro Wort
PA.FARBENKLAU_ZEIT = 20;       // Farbenklau: Sekunden
PA.BLITZMALER_ZEIT = 45;       // Blitzmaler: Sekunden
PA.SCHNEEBALL_ZEIT = 30;       // Schneeballschlacht: Sekunden
PA.VIERHAENDE_BREITE = 16;     // Vier Hände: Breite der Strecke, grösser ist einfacher (höchstens 20)
PA.PONG_LEBEN = 3;             // Pong: Leben pro Team
PA.PONG_TEMPO = 0.75;          // Pong: Tempo des Balls am Anfang, grösser ist schneller
PA.PONG_ZEIT = 90;             // Pong: Sekunden, danach zählen die Leben
PA.SCHERE_ZEIT = 5;            // Schere, Stein, Papier: Sekunden pro Wahl
