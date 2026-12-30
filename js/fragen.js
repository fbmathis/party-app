// ============================================================
//  FRAGEN UND WÖRTER: Hier kannst du gefahrlos ergänzen.
//  Der Ordner ist öffentlich, schreib also nichts Privates hinein.
// ============================================================

// SCHALTER: Solange hier false steht, kommen nur die ersten 3 Schätzfragen und
// die ersten 5 Wörter vor. Für die Party auf true stellen: Dann kommen alle
// anderen dran, und die vom Testen (die ihr schon kennt) fallen weg.
PA.PARTY_BEREIT = false;

// Schätzfragen: frage, antwort (ganze Zahl), einheit (darf leer sein: '')
PA.SCHAETZFRAGEN = [
  { frage: 'Wie viele Knochen hat ein erwachsener Mensch?', antwort: 206, einheit: 'Knochen' },
  { frage: 'Wie hoch ist das Matterhorn?', antwort: 4478, einheit: 'Meter' },
  { frage: 'Wie viele Stufen hat die Treppe neben der Niesenbahn?', antwort: 11674, einheit: 'Stufen' },
  { frage: 'Wie lang ist der Gotthard-Basistunnel?', antwort: 57, einheit: 'Kilometer' },
  { frage: 'Wie tief ist der Genfersee an der tiefsten Stelle?', antwort: 310, einheit: 'Meter' },
  { frage: 'In welchem Jahr wurde die Migros gegründet?', antwort: 1925, einheit: '' },
  { frage: 'In welchem Jahr kam Rivella auf den Markt?', antwort: 1952, einheit: '' },
  { frage: 'In welchem Jahr wurde die Toblerone erfunden?', antwort: 1908, einheit: '' },
  { frage: 'Wie viele Zähne hat ein ausgewachsener Hund?', antwort: 42, einheit: 'Zähne' },
  { frage: 'Wie viele Sekunden dauerte der erste Motorflug der Brüder Wright?', antwort: 12, einheit: 'Sekunden' },
  { frage: 'Wie lang ist der Äquator?', antwort: 40075, einheit: 'Kilometer' },
  { frage: 'Wie weit ist der Mond im Durchschnitt entfernt?', antwort: 384400, einheit: 'Kilometer' },
  { frage: 'Wie lang war die Titanic?', antwort: 269, einheit: 'Meter' },
  { frage: 'Wie viele Stunden hat ein normales Jahr?', antwort: 8760, einheit: 'Stunden' },
  { frage: 'In welchem Jahr wurde der Gotthard-Strassentunnel eröffnet?', antwort: 1980, einheit: '' },
  { frage: 'Bei wie viel Grad siedet reiner Alkohol?', antwort: 78, einheit: 'Grad' },
  { frage: 'Wie viele Länder sind Mitglied der UNO?', antwort: 193, einheit: 'Länder' },
  { frage: 'Wie hoch ist der Burj Khalifa in Dubai?', antwort: 828, einheit: 'Meter' },
  { frage: 'Auf welcher Höhe liegt der Bahnhof Jungfraujoch?', antwort: 3454, einheit: 'Meter' },
  { frage: 'Wie hoch spritzt der Jet d’eau in Genf?', antwort: 140, einheit: 'Meter' },
  { frage: 'Wie breit ist der Rheinfall?', antwort: 150, einheit: 'Meter' },
  { frage: 'Wie viele Erdentage braucht die Venus für eine Umdrehung um sich selbst?', antwort: 243, einheit: 'Tage' },
  { frage: 'Wie viele Jahre braucht der Neptun für eine Runde um die Sonne?', antwort: 165, einheit: 'Jahre' },
  { frage: 'Wie viele Stufen führen bis zur Spitze des Eiffelturms?', antwort: 1665, einheit: 'Stufen' },
  { frage: 'Wie viele Monate ist ein Elefant trächtig?', antwort: 22, einheit: 'Monate' },
  { frage: 'Wie breit ist ein Fussballtor?', antwort: 732, einheit: 'Zentimeter' },
  { frage: 'Wie hoch hängt ein Basketballkorb?', antwort: 305, einheit: 'Zentimeter' },
  { frage: 'Wie viele Felder hat ein Monopoly-Brett rundherum?', antwort: 40, einheit: 'Felder' },
  { frage: 'Wie viele Tasten hat ein Klavier?', antwort: 88, einheit: 'Tasten' },
  { frage: 'Wie lang ist der Rhein?', antwort: 1233, einheit: 'Kilometer' },
  { frage: 'Wie viele Meter läuft man bei einem Marathon?', antwort: 42195, einheit: 'Meter' },
  { frage: 'Wie hoch ist die Freiheitsstatue in New York, mit Sockel?', antwort: 93, einheit: 'Meter' },
];

// Anagramme: zuerst das richtige Wort, dann drei falsche. Die falschen müssen
// gleich lang sein, dürfen aber nie genau dieselben Buchstaben haben.
PA.ANAGRAMME = [
  ['RAKETE', 'KARATE', 'KRATER', 'KARTEN'],
  ['GARTEN', 'KARTEN', 'GARBEN', 'WARTEN'],
  ['WINTER', 'WINZER', 'HINTER', 'WERTEN'],
  ['SCHULE', 'SCHALE', 'SCHUHE', 'SCHULD'],
  ['SEGEL', 'REGEL', 'KEGEL', 'SEGEN'],
  ['SCHNEE', 'SCHEIN', 'SCHERE', 'SEHNEN'],
  ['BIRNEN', 'BIENEN', 'RINNEN', 'BINDEN'],
  ['KERZEN', 'HERZEN', 'KREUZE', 'KETZER'],
  ['LAMPEN', 'RAMPEN', 'LAPPEN', 'MAPPEN'],
  ['NUDELN', 'NADELN', 'PUDELN', 'SUDELN'],
  ['HUMMER', 'KUMMER', 'SUMMER', 'HAMMER'],
  ['FLASCHE', 'FLEISCH', 'SCHALEN', 'LASCHEN'],
  ['BRATEN', 'TRAUBE', 'RATTEN', 'BRAVEN'],
  ['SPIEGEL', 'SIEGELN', 'SPIELEN', 'ZIEGELS'],
  ['STERNE', 'STEINE', 'STERBE', 'ERNTEN'],
  ['TIGER', 'GEIST', 'TRIEB', 'STIER'],
  ['NEBEL', 'HEBEL', 'NABEL', 'BEBEN'],
  ['LEITER', 'REITER', 'SEILER', 'WEITER'],
  ['STIEFEL', 'TIEFSEE', 'LIEFERT', 'STEIFEN'],
  ['BUTTER', 'MUTTER', 'FUTTER', 'BITTER'],
  ['KELLER', 'TELLER', 'HELLER', 'KELLEN'],
  ['MANTEL', 'MANDEL', 'HANTEL', 'MANGEL'],
  ['FENSTER', 'GESTERN', 'STERNEN', 'FESTERE'],
  ['BESTECK', 'STECKEN', 'BECKENS', 'STECKER'],
  ['PINSEL', 'INSELN', 'SPIELE', 'LINSEN'],
  ['WECKER', 'WECKEN', 'LECKER', 'WACKER'],
  ['KNOCHEN', 'KOCHEND', 'KOCHTEN', 'KROCHEN'],
  ['DRACHEN', 'KRACHEN', 'LACHEND', 'RAUCHEN'],
  ['HAFEN', 'HAKEN', 'HASEN', 'HAUFE'],
  ['TRAUM', 'KRAUT', 'BRAUT', 'RAUTE'],
  ['FEUER', 'FEIER', 'TEUER', 'EUTER'],
  ['BLUMEN', 'BLUSEN', 'BUMMEL', 'LUMPEN'],
  ['SCHLANGE', 'SCHLINGE', 'SCHLANKE', 'SCHALTEN'],
  ['TASCHE', 'LASCHE', 'TAUCHE', 'SACHEN'],
  ['GABEL', 'KABEL', 'NAGEL', 'FABEL'],
  ['PFANNE', 'PANNEN', 'PFAUEN', 'FAHNEN'],
  ['WOLKEN', 'WOLLEN', 'WELKEN', 'KNOLLE'],
  ['REGEN', 'SEGEN', 'GEGEN', 'DEGEN'],
  ['SPINNE', 'SPANNE', 'SINNEN', 'PINIEN'],
];

// Blitzmaler: vier ähnliche Begriffe pro Zeile, einer davon wird zufällig gezeichnet
PA.MALBEGRIFFE = [
  ['HUND', 'KATZE', 'FUCHS', 'MAUS'],
  ['KUH', 'PFERD', 'SCHAF', 'ZIEGE'],
  ['ELEFANT', 'NASHORN', 'MAMMUT', 'NILPFERD'],
  ['HAI', 'DELFIN', 'WAL', 'GOLDFISCH'],
  ['ENTE', 'SCHWAN', 'HUHN', 'PINGUIN'],
  ['SPINNE', 'KRAKE', 'AMEISE', 'KÄFER'],
  ['SCHLANGE', 'WURM', 'RAUPE', 'SCHNECKE'],
  ['SCHMETTERLING', 'BIENE', 'LIBELLE', 'FLEDERMAUS'],
  ['APFEL', 'BIRNE', 'KIRSCHE', 'ERDBEERE'],
  ['BANANE', 'GURKE', 'RÜEBLI', 'CHILI'],
  ['PIZZA', 'TORTE', 'KÄSE', 'HAMBURGER'],
  ['GLACE', 'LOLLIPOP', 'MAISKOLBEN', 'CUPCAKE'],
  ['WEINGLAS', 'SEKTGLAS', 'BIERGLAS', 'KAFFEETASSE'],
  ['FLASCHE', 'VASE', 'DOSE', 'KRUG'],
  ['MESSER', 'GABEL', 'LÖFFEL', 'SCHWERT'],
  ['HAMMER', 'AXT', 'SÄGE', 'SCHRAUBENZIEHER'],
  ['AUTO', 'BUS', 'LASTWAGEN', 'TRAKTOR'],
  ['VELO', 'TÖFF', 'TROTTINETT', 'KINDERWAGEN'],
  ['FLUGZEUG', 'HELIKOPTER', 'RAKETE', 'DROHNE'],
  ['SEGELBOOT', 'KANU', 'U-BOOT', 'DAMPFER'],
  ['HAUS', 'KIRCHE', 'BURG', 'ZELT'],
  ['TANNE', 'PALME', 'KAKTUS', 'LAUBBAUM'],
  ['SONNENBLUME', 'TULPE', 'ROSE', 'KLEEBLATT'],
  ['SONNE', 'STERN', 'MOND', 'ZAHNRAD'],
  ['WOLKE', 'REGEN', 'BLITZ', 'SCHNEEFLOCKE'],
  ['BERG', 'VULKAN', 'PYRAMIDE', 'IGLU'],
  ['BRILLE', 'FERNGLAS', 'MASKE', 'KOPFHÖRER'],
  ['HUT', 'MÜTZE', 'KRONE', 'HELM'],
  ['TURNSCHUH', 'STIEFEL', 'SOCKE', 'SKI'],
  ['T-SHIRT', 'HOSE', 'ROCK', 'HANDSCHUH'],
  ['GITARRE', 'GEIGE', 'TROMMEL', 'TROMPETE'],
  ['HANDY', 'LAPTOP', 'FERNSEHER', 'KAMERA'],
  ['TISCH', 'STUHL', 'BETT', 'SOFA'],
  ['KERZE', 'TASCHENLAMPE', 'GLÜHBIRNE', 'STEHLAMPE'],
  ['SCHLÜSSEL', 'VORHÄNGESCHLOSS', 'TÜR', 'KETTE'],
  ['FUSSBALL', 'BASKETBALL', 'LUFTBALLON', 'DISCOKUGEL'],
  ['LIPPEN', 'AUGE', 'OHR', 'HERZ'],
  ['HAND', 'FUSS', 'NASE', 'ZAHN'],
  ['SCHNEEMANN', 'GESPENST', 'ROBOTER', 'ENGEL'],
  ['LEITER', 'TREPPE', 'ZAUN', 'BRÜCKE'],
  ['REGENSCHIRM', 'PILZ', 'FALLSCHIRM', 'QUALLE'],
  ['ARMBANDUHR', 'KOMPASS', 'WECKER', 'SANDUHR'],
  ['ANKER', 'ANGEL', 'KLEIDERBÜGEL', 'FISCHERNETZ'],
];

// Kommandozentrale: Namen der Knöpfe. Ähnliche Namen machen es schwieriger. Mindestens 24, je kürzer, desto besser.
PA.KOMMANDOS = [
  'KÄSE SCHMELZEN', 'KÄSE REIBEN', 'KÄSE KLAUEN', 'KUH WECKEN', 'KUH MELKEN',
  'KUH KNUDDELN', 'GEISS JAGEN', 'GEISS KÄMMEN', 'RAKETE ZÜNDEN', 'RAKETE PUTZEN',
  'SEKT ÖFFNEN', 'SEKT VERSTECKEN', 'SEKT NACHFÜLLEN', 'MURMELI FÜTTERN', 'MURMELI RUFEN',
  'ALPHORN BLASEN', 'ALPHORN STIMMEN', 'FONDUE RÜHREN', 'FONDUE RETTEN', 'GABEL SUCHEN',
  'GABEL POLIEREN', 'KONFETTI WERFEN', 'KONFETTI SAUGEN', 'LAWINE STOPPEN', 'LAWINE MELDEN',
  'SKI WACHSEN', 'SKI VERLIEREN', 'LICHT DIMMEN', 'LICHT FLACKERN', 'MUSIK LAUTER',
  'MUSIK LEISER', 'DISCO STARTEN', 'DISCO STOPPEN', 'OMA ANRUFEN', 'OMA ERSCHRECKEN',
  'PIZZA BESTELLEN', 'PIZZA VERTEILEN', 'SOCKEN WECHSELN', 'SOCKEN STOPFEN', 'NACHBAR BERUHIGEN',
  'NACHBAR EINLADEN', 'COUNTDOWN STARTEN', 'COUNTDOWN ANHALTEN', 'GLOCKE LÄUTEN', 'GLOCKE ÖLEN',
  'SCHNEE SCHAUFELN', 'SCHNEE ESSEN', 'TRAKTOR PARKIEREN', 'TRAKTOR WASCHEN', 'KAKTUS GIESSEN',
];

// Wendet den Schalter von oben an
PA.SCHAETZFRAGEN = PA.PARTY_BEREIT ? PA.SCHAETZFRAGEN.slice(3) : PA.SCHAETZFRAGEN.slice(0, 3);
PA.ANAGRAMME = PA.PARTY_BEREIT ? PA.ANAGRAMME.slice(5) : PA.ANAGRAMME.slice(0, 5);
