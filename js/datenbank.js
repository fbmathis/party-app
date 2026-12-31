// Verbindung zwischen den Handys.
// Mit Firebase-Adresse: alle Handys. Ohne: Testmodus auf einem Gerät
// (mehrere Tabs im selben Browser sehen sich trotzdem).

PA.datenbank = (function () {
  let versatz = 0;                                // Unterschied zur Serveruhr
  const zeit = () => Date.now() + versatz;

  // ---------- Firebase ----------
  function firebaseVerbindung(adresse) {
    firebase.initializeApp({ databaseURL: adresse });
    const db = firebase.database();
    let abgeglichen = false;
    db.ref('.info/serverTimeOffset').on('value', s => { if (!abgeglichen) versatz = s.val() || 0; });

    // Genauer Uhrenabgleich: fünfmal die Serverzeit holen, die schnellste Antwort zählt.
    async function uhrStellen(pfad) {
      const ref = db.ref(pfad);
      let beste = Infinity;
      for (let i = 0; i < 5; i++) {
        const a = Date.now();
        await ref.set(firebase.database.ServerValue.TIMESTAMP);
        const b = Date.now();
        const server = (await ref.once('value')).val();
        if (b - a < beste) { beste = b - a; versatz = server - (a + b) / 2; abgeglichen = true; }
      }
    }
    return {
      art: 'firebase', zeit, uhrStellen,
      hoere(pfad, cb, fehler) {
        // Viele kleine Änderungen bündeln, damit das Handy nicht ausgebremst wird
        let neuste = null, geplant = null;
        const ref = db.ref(pfad), f = ref.on('value', s => {
          neuste = s;
          if (!geplant) geplant = setTimeout(() => { geplant = null; cb(neuste.val()); }, 12);
        }, fehler);
        return () => { ref.off('value', f); clearTimeout(geplant); geplant = null; };
      },
      setze: (pfad, wert) => db.ref(pfad).set(wert),
      aendere: (pfad, werte) => db.ref(pfad).update(werte),
      hole: async pfad => (await db.ref(pfad).once('value')).val(),
      beiAbbruch: (pfad, wert) => db.ref(pfad).onDisconnect().set(wert),
      abbruchVergessen: pfad => db.ref(pfad).onDisconnect().cancel(),
      ruhen: () => db.goOffline(), wecken: () => db.goOnline(),
      verbunden: cb => db.ref('.info/connected').on('value', s => cb(!!s.val())),
    };
  }

  // ---------- Testmodus ----------
  function lokaleVerbindung() {
    const SCHLUESSEL = 'party-app-test';
    const kanal = new BroadcastChannel(SCHLUESSEL);
    const hoerer = new Set();
    const laden = () => JSON.parse(localStorage.getItem(SCHLUESSEL) || '{}');
    const finde = (baum, pfad) => pfad.split('/').reduce((k, t) => k == null ? null : (k[t] ?? null), baum);
    const melden = () => { const b = laden(); hoerer.forEach(h => h.cb(finde(b, h.pfad))); };
    function schreibe(baum, pfad, wert) {
      const teile = pfad.split('/'), letzter = teile.pop();
      let k = baum;
      for (const t of teile) k = (k[t] && typeof k[t] === 'object') ? k[t] : (k[t] = {});
      if (wert == null) delete k[letzter]; else k[letzter] = wert;
    }
    function speichere(aenderungen) {
      const b = laden();
      aenderungen.forEach(([p, w]) => schreibe(b, p, w));
      localStorage.setItem(SCHLUESSEL, JSON.stringify(b));
      kanal.postMessage(1);
      melden();
      return Promise.resolve();
    }
    kanal.onmessage = melden;
    return {
      art: 'test', zeit, uhrStellen: async () => {},
      hoere(pfad, cb) {
        const h = { pfad, cb }; hoerer.add(h);
        queueMicrotask(() => hoerer.has(h) && cb(finde(laden(), pfad)));
        return () => hoerer.delete(h);
      },
      setze: (pfad, wert) => speichere([[pfad, wert]]),
      aendere: (pfad, werte) => speichere(Object.entries(werte).map(([k, w]) => [pfad + '/' + k, w])),
      hole: async pfad => finde(laden(), pfad),
      beiAbbruch() {}, abbruchVergessen() {}, ruhen() {}, wecken() {},
      verbunden: cb => cb(true),
    };
  }

  return PA.DATENBANK ? firebaseVerbindung(PA.DATENBANK) : lokaleVerbindung();
})();

PA.jetzt = () => PA.datenbank.zeit();
