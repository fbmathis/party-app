// ============================================================
//  EINSTELLUNGEN: Hier kannst du gefahrlos Werte ändern.
// ============================================================

// Adresse deiner Firebase-Datenbank. Ist sie leer, läuft die App
// im Testmodus: alles bleibt auf diesem einen Gerät.
PA.DATENBANK = 'https://party-app-e0c37-default-rtdb.europe-west1.firebasedatabase.app';

// Farben, aus denen die Teams wählen können. Dunkle Schrift muss darauf gut lesbar sein.
PA.FARBEN = ['#FFC42E', '#FF6A5E', '#3CCB7F', '#6AA5FF', '#FF94CB', '#FF8C2B', '#A97BFF', '#3FDCE0', '#C6EE4F', '#D8B89A'];
PA.FARBNAMEN = ['Gelb', 'Rot', 'Grün', 'Blau', 'Pink', 'Orange', 'Violett', 'Türkis', 'Hellgrün', 'Sand'];

// Die fünf Teams. Name und Farbe wählen die Teams am Abend selbst, bis dahin
// heissen sie Team 1 bis Team 5 und haben die ersten fünf Farben.
PA.TEAMS = [{}, {}, {}, {}, {}];
PA.NAME_LAENGE = 14;           // so lang darf ein Teamname höchstens sein

// Punkte nach Rang, je nachdem, wie viele Teams mitspielen.
// Bei Gleichstand werden die Punkte der betroffenen Ränge geteilt und aufgerundet.
PA.PUNKTE = {
  2: [10, 0],
  3: [10, 5, 0],
  4: [10, 7, 4, 0],
  5: [10, 7, 5, 2, 0],
};
PA.JOKER = 3;                  // so oft kann ein Team pro Abend seine Punkte verdoppeln, höchstens 1 pro 3 Runden

// Pausen nach einem Spiel, in Sekunden
PA.PAUSE_EIGENES = 2;          // eigenes Resultat
PA.VORSTELLUNG = 7;            // Vorstellung der Teams vor dem ersten Spiel
PA.PAUSE_NAMEN = 5;            // Liste mit allen Namen

// Einzelne Spiele
PA.RENNEN_TIPPS = 480;         // Rennauto: Tipps pro Person bis ins Ziel
PA.RENNEN_ZEIT = 150;          // Rennauto: Sekunden, länger fährt niemand
PA.TILES_FELDER = 24;          // Tile-Jagd: Felder auf dem Bildschirm
PA.TILES_TREFFER = 40;         // Tile-Jagd: Treffer pro Team
PA.ZAHLEN = 24;                // Zahlenjagd: Zahlen von 1 bis ...
PA.STRAFE = 1000;              // Pause nach einem Fehler, in Millisekunden
PA.FARBENKLAU_ZEIT = 20;       // Farbenklau: Sekunden
PA.BLITZMALER_ZEIT = 45;       // Blitzmaler: Sekunden
PA.VIERHAENDE_BREITE = 16;     // Vier Hände: Breite der Strecke, grösser ist einfacher (höchstens 20)
PA.KOMMANDO_ZEIT = 30;         // Kommandozentrale: Sekunden
PA.KOMMANDO_STRAFE = 2;        // Kommandozentrale: Sekunden Pause nach einem falschen Knopf
PA.BALANCE_ZEIT = 30;          // Balanceakt: Sekunden
PA.BALANCE_STRAFE = 3.2;       // Balanceakt: Sekunden, bis die Kugel nach einem Sturz wieder da ist
PA.SCHAETZ_ZEIT = 15;          // Schätzen und Wie viele?: Sekunden pro Antwort
PA.FARBENFALLE_ZEIT = 20;      // Farbenfalle: Sekunden
PA.FARBFUNK_ZEIT = 20;         // Farbfunk: Sekunden pro Farbe
PA.FARBFUNK_LOESUNG = 10;      // Farbfunk: Sekunden, so lange sieht man die Farben aller Teams
PA.DOPPELGAENGER_ZEIT = 60;    // Doppelgänger: Sekunden
PA.DOPPELGAENGER_PAUSE = 3;    // Doppelgänger: Sekunden Pause nach einem Fehler
PA.TURM_ZEIT = 40;             // Turmbau: Sekunden
PA.PONG_LEBEN = 3;             // Pong: Leben pro Team
PA.PONG_TEMPO = 0.75;          // Pong: Tempo des Balls am Anfang, grösser ist schneller
PA.PONG_ZEIT = 90;             // Pong: Sekunden, danach zählen die Leben
