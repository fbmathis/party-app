# Neujahrs-Olympiade

Party-Spiele für bis zu 5 Zweierteams. Alle spielen gleichzeitig, jeder auf dem eigenen Handy.

## Was ist wo?

| Datei | Inhalt |
|---|---|
| `js/einstellungen.js` | Punkte, Teamnamen, Farben, Spieldauer. Hier kannst du gefahrlos Werte ändern. |
| `js/fragen.js` | Schätzfragen, Begriffe, Farbwörter und Befehle, zum Ergänzen |
| `js/spiele/` | Die Spiele, verwandte stehen in derselben Datei |
| `js/leitung.js` | Ablauf des Abends, Auswertung und Punkte |
| `js/ansichten.js` | Alle Bildschirme ausser den Spielen |
| `js/app.js` | Raum eröffnen, beitreten, Bildschirm wechseln |
| `js/datenbank.js` | Verbindung zwischen den Handys (Firebase) |
| `css/stil.css` | Aussehen |
| `datenbank-regeln.json` | Zugriffsregeln, die in Firebase eingefügt werden |
| `lib/` | Fremde Bausteine: Firebase, QR-Code (MIT), Schrift Bricolage Grotesque (OFL) |

Nach jeder Änderung muss in `version.json` die Zahl bei `version` erhöht werden, sonst zeigen die Handys noch die alte Fassung.
