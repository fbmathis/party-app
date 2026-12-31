// ============================================================
//  FRAGEN UND WÖRTER: Hier kannst du gefahrlos ergänzen.
//  Der Ordner ist öffentlich, schreib also nichts Privates hinein.
// ============================================================

// SCHALTER: Solange hier false steht, kommen nur die ersten 3 Schätzfragen vor.
// Für die Party auf true stellen: Dann kommen alle anderen dran, und die vom
// Testen (die ihr schon kennt) fallen weg.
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

// Blitzmaler: sechs ähnliche Begriffe pro Zeile, einer davon wird zufällig gezeichnet
PA.MALBEGRIFFE = [
  ['HUND', 'KATZE', 'FUCHS', 'MAUS', 'WOLF', 'HASE'],
  ['KUH', 'PFERD', 'SCHAF', 'ZIEGE', 'REH', 'SCHWEIN'],
  ['ELEFANT', 'NASHORN', 'MAMMUT', 'NILPFERD', 'GIRAFFE', 'KAMEL'],
  ['HAI', 'DELFIN', 'WAL', 'GOLDFISCH', 'SEEHUND', 'TINTENFISCH'],
  ['ENTE', 'SCHWAN', 'HUHN', 'PINGUIN', 'EULE', 'FLAMINGO'],
  ['SPINNE', 'KRAKE', 'AMEISE', 'KÄFER', 'SKORPION', 'KREBS'],
  ['SCHLANGE', 'WURM', 'RAUPE', 'SCHNECKE', 'EIDECHSE', 'KROKODIL'],
  ['SCHMETTERLING', 'BIENE', 'LIBELLE', 'FLEDERMAUS', 'VOGEL', 'MÜCKE'],
  ['APFEL', 'BIRNE', 'KIRSCHE', 'ERDBEERE', 'ORANGE', 'TRAUBEN'],
  ['BANANE', 'GURKE', 'RÜEBLI', 'CHILI', 'SPARGEL', 'CROISSANT'],
  ['PIZZA', 'TORTE', 'KÄSE', 'HAMBURGER', 'SANDWICH', 'BREZEL'],
  ['GLACE', 'LOLLIPOP', 'MAISKOLBEN', 'CUPCAKE', 'MUFFIN', 'MARSHMALLOW'],
  ['WEINGLAS', 'SEKTGLAS', 'BIERGLAS', 'KAFFEETASSE', 'EIERBECHER', 'TEEKANNE'],
  ['FLASCHE', 'VASE', 'DOSE', 'KRUG', 'EIMER', 'FASS'],
  ['MESSER', 'GABEL', 'LÖFFEL', 'SCHWERT', 'PINSEL', 'SPATEN'],
  ['HAMMER', 'AXT', 'SÄGE', 'SCHRAUBENZIEHER', 'SCHAUFEL', 'ZANGE'],
  ['AUTO', 'BUS', 'LASTWAGEN', 'TRAKTOR', 'TAXI', 'KRANKENWAGEN'],
  ['VELO', 'TÖFF', 'TROTTINETT', 'KINDERWAGEN', 'DREIRAD', 'SKATEBOARD'],
  ['FLUGZEUG', 'HELIKOPTER', 'RAKETE', 'DROHNE', 'HEISSLUFTBALLON', 'UFO'],
  ['SEGELBOOT', 'KANU', 'U-BOOT', 'DAMPFER', 'FLOSS', 'PIRATENSCHIFF'],
  ['HAUS', 'KIRCHE', 'BURG', 'ZELT', 'TURM', 'SCHEUNE'],
  ['TANNE', 'PALME', 'KAKTUS', 'LAUBBAUM', 'BUSCH', 'BONSAI'],
  ['SONNENBLUME', 'TULPE', 'ROSE', 'KLEEBLATT', 'LÖWENZAHN', 'MARGERITE'],
  ['SONNE', 'STERN', 'MOND', 'ZAHNRAD', 'KOMET', 'PLANET'],
  ['WOLKE', 'REGEN', 'BLITZ', 'SCHNEEFLOCKE', 'REGENBOGEN', 'TORNADO'],
  ['BERG', 'VULKAN', 'PYRAMIDE', 'IGLU', 'WELLE', 'SANDBURG'],
  ['BRILLE', 'FERNGLAS', 'MASKE', 'KOPFHÖRER', 'LUPE', 'SCHNORCHEL'],
  ['HUT', 'MÜTZE', 'KRONE', 'HELM', 'ZYLINDER', 'KAPUZE'],
  ['TURNSCHUH', 'STIEFEL', 'SOCKE', 'SKI', 'SANDALE', 'ROLLSCHUH'],
  ['T-SHIRT', 'HOSE', 'ROCK', 'HANDSCHUH', 'KLEID', 'KRAWATTE'],
  ['GITARRE', 'GEIGE', 'TROMMEL', 'TROMPETE', 'KLAVIER', 'FLÖTE'],
  ['HANDY', 'LAPTOP', 'FERNSEHER', 'KAMERA', 'RADIO', 'DRUCKER'],
  ['TISCH', 'STUHL', 'BETT', 'SOFA', 'HOCKER', 'SCHRANK'],
  ['KERZE', 'TASCHENLAMPE', 'GLÜHBIRNE', 'STEHLAMPE', 'LATERNE', 'FACKEL'],
  ['SCHLÜSSEL', 'VORHÄNGESCHLOSS', 'TÜR', 'KETTE', 'FENSTER', 'BRIEFKASTEN'],
  ['FUSSBALL', 'BASKETBALL', 'LUFTBALLON', 'DISCOKUGEL', 'TENNISBALL', 'BOWLINGKUGEL'],
  ['LIPPEN', 'AUGE', 'OHR', 'HERZ', 'MUND', 'SCHNURRBART'],
  ['HAND', 'FUSS', 'NASE', 'ZAHN', 'FINGER', 'KNOCHEN'],
  ['SCHNEEMANN', 'GESPENST', 'ROBOTER', 'ENGEL', 'VOGELSCHEUCHE', 'ZWERG'],
  ['LEITER', 'TREPPE', 'ZAUN', 'BRÜCKE', 'MAUER', 'RUTSCHBAHN'],
  ['REGENSCHIRM', 'PILZ', 'FALLSCHIRM', 'QUALLE', 'SONNENSCHIRM', 'GLOCKE'],
  ['ARMBANDUHR', 'KOMPASS', 'WECKER', 'SANDUHR', 'TACHO', 'THERMOMETER'],
  ['ANKER', 'ANGEL', 'KLEIDERBÜGEL', 'FISCHERNETZ', 'HAKEN', 'PFEIL'],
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

// Farbenfalle: Wörter, in denen eine Farbe steckt. Zuerst die offensichtlichen für den Anfang,
// dann die versteckten. «Karotte» ist das Beispiel in der Beschreibung und kommt darum nicht vor.
PA.FARBWOERTER = {
  Rot: [['Morgenrot', 'Rotwein', 'Rotkehlchen', 'Rotkohl', 'Rotkäppchen', 'Weinrot'],
    ['Tarot', 'Protest', 'Trottel', 'Schrott', 'Protein', 'Grotte', 'Trottoir', 'Trottinett', 'Protokoll', 'Prothese', 'Bankrott', 'Marotte', 'Erotik', 'Trotzdem', 'Trotzkopf', 'Protz', 'Rotation', 'Neurotiker', 'Knäckebrot', 'Butterbrot', 'Brotkrümel', 'Schrotflinte', 'Prototyp', 'Frottee', 'Foxtrott', 'Eurotunnel', 'Bürotisch', 'Schmarotzer', 'Verrotten', 'Serotonin', 'Dorothea', 'Bistrotisch', 'Protestant', 'Brotzeit', 'Dorftrottel']],
  Gelb: [['Eigelb', 'Gelbwurst', 'Zitronengelb', 'Goldgelb', 'Gelbsucht'],
    ['Kugelblitz', 'Kegelbahn', 'Nagelbett', 'Bügelbrett', 'Segelboot', 'Vogelbeere', 'Dschungelbuch', 'Spiegelbild', 'Orgelbauer', 'Engelbert', 'Kugelbauch', 'Ringelblume', 'Nagelbürste', 'Kegelbruder', 'Regelbruch', 'Vogelbad', 'Hügelbeet', 'Mangelberuf', 'Flügelbruch', 'Klingelbeutel', 'Spargelbund', 'Engelberg', 'Kugelbahn', 'Nagelbrett', 'Gängelband', 'Hagelbeule', 'Spiegelbrille', 'Ziegelbau', 'Pegelbestand', 'Orgelbank', 'Geflügelbrühe', 'Igelbau']],
  Grün: [['Immergrün', 'Grünkohl', 'Tannengrün', 'Giftgrün', 'Grünschnabel'],
    ['Gründer', 'Begründung', 'Abgründe', 'Hintergründe', 'Beweggründe', 'Gründlich', 'Ergründen', 'Gründonnerstag', 'Jagdgründe', 'Stadtgründung', 'Unergründlich', 'Gründerzeit', 'Firmengründer', 'Fischgründe', 'Untergründe', 'Tiefgründig', 'Abgründig', 'Neugründung', 'Unbegründet', 'Begrünung']],
  Weiss: [['Schneeweiss', 'Weisswein', 'Weisskohl', 'Eiweiss', 'Edelweiss'],
    ['Schweiss', 'Beweisstück', 'Hinweisschild', 'Schweissfüsse', 'Schweisshund', 'Schweissperle', 'Schweissen', 'Schweissband', 'Schweisser', 'Angstschweiss', 'Weissagung', 'Nachweisstelle', 'Schweissgeruch', 'Ausweissystem', 'Schweissfleck', 'Hinweisseite', 'Fussschweiss', 'Beweissuche', 'Schweissdraht', 'Beweissammlung', 'Verschweisst']],
};

PA.SCHAETZFRAGEN = PA.PARTY_BEREIT ? PA.SCHAETZFRAGEN.slice(3) : PA.SCHAETZFRAGEN.slice(0, 3);
