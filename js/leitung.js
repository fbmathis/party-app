// LEITUNG: Ein Handy führt durch den Abend (normalerweise das, das den Raum
// eröffnet hat). Es startet Runden, wertet aus und verteilt die Punkte.
// Alles steht in der Datenbank, darum kann ein anderes Handy einspringen, wenn es ausfällt.

PA.leitung = (function () {
  const L = PA.lies;
  const setze = (pfad, wert) => PA.datenbank.setze(PA.app.pfad(pfad), wert);
  const aendere = werte => PA.datenbank.aendere(PA.app.pfad(), werte);

  // Paket mit allem, was ein Spiel wissen muss. Liest immer den neusten Stand.
  function kontext(ich) {
    const raum = () => PA.app.raum;
    let daten = {}, start = 0;                    // letzter Stand, falls das Spiel gerade abgebrochen wurde
    const ctx = {
      ich,
      get nr() { return raum().lage.probe ? raum().lage.probeNr : (L.runde(raum()) || {}).nr; },
      get teams() { return L.aktiveTeams(raum()); },
      get start() { return (start = raum().lage.start || start); },
      get daten() { return (daten = raum().lage.daten || daten); },
      get vergangen() { return PA.jetzt() - ctx.start; },
      mitglieder: t => L.team(raum(), t),
      spieler: () => L.spieler(raum()).filter(s => s.team != null),
      live: id => L.live(raum(), id),
      name: id => ((raum().spieler || {})[id] || {}).name || '?',
      // Wer spielt für dieses Team? (nur bei Spielen für eine Person)
      vertreter: t => (ctx.daten.vertreter || {})[t],
      // Ist die Person noch da und noch nicht fertig?
      offen: id => { const s = (raum().spieler || {})[id]; return !!s && s.online && !(ctx.live(id) || {}).fertig; },
      sende: w => setze('live/' + ich.id, { runde: raum().lage.runde, ...w }),
      sendeFuer: (id, w) => setze('live/' + id, { runde: raum().lage.runde, ...w }),
      schreibe: (pfad, wert) => setze('lage/daten/' + pfad, wert),
    };
    return ctx;
  }

  // Reihenfolge des Abends: jedes Spiel so oft wie gewünscht, nie zweimal hintereinander.
  // Mit nurSpiel: eine einzige Runde zum Ausprobieren.
  function planen(durchgaenge, nurSpiel, spiele) {
    let plan = [];
    if (nurSpiel) plan = [{ spiel: nurSpiel }];
    else {
      for (let i = 0; i < durchgaenge; i++) {
        let l = PA.mischen(spiele);
        if (plan.length && l[0] === plan[plan.length - 1].spiel) l.push(l.shift());
        plan.push(...l.map(spiel => ({ spiel })));
      }
    }
    return nummernVerteilen(plan);
  }

  // Fragen und Wörter verteilen. Wiederholt wird erst, wenn alle dran waren.
  function nummernVerteilen(plan) {
    const vorrat = {}, voll = (spiel, s) => PA.mischen(Array.from({ length: s.vorrat() }, (_, i) => i));
    plan.forEach(p => {
      const s = PA.spiele[p.spiel];
      if (!s.vorrat || p.nr) return;
      const vergeben = plan.filter(x => x.spiel === p.spiel).flatMap(x => x.nr || []);
      if (!vorrat[p.spiel]) vorrat[p.spiel] = voll(p.spiel, s).filter(n => !vergeben.includes(n));
      p.nr = [];
      while (p.nr.length < (s.proRunde || 1)) {
        if (!vorrat[p.spiel].length) vorrat[p.spiel] = voll(p.spiel, s);
        p.nr.push(vorrat[p.spiel].pop());
      }
    });
    return plan;
  }

  // Welche Spiele sind dabei? Gespeichert wird nur, was die Leitung abgewählt hat.
  const gewaehlt = R => Object.keys(PA.spiele).filter(k => !(R.ohne || {})[k]);
  // Auswahl speichern. Läuft der Abend schon, werden die kommenden Runden angepasst.
  function auswahlSetzen(spiele) {
    const R = PA.app.raum, ohne = {}, w = {};
    Object.keys(PA.spiele).forEach(k => { if (!spiele.includes(k)) ohne[k] = true; });
    w.ohne = ohne;
    const laeuft = R.plan && !['lobby', 'ende'].includes(R.lage.phase);
    if (laeuft && R.plan.length > 1) {
      const ab = R.lage.runde + 1, alt = structuredClone(R.plan), plan = [...alt.slice(0, ab), ...alt.slice(ab).filter(p => spiele.includes(p.spiel))];
      // Neu dazugewählte Spiele, die an diesem Abend noch gar nicht vorkommen, zufällig unter die restlichen mischen
      const neu = spiele.filter(k => (R.ohne || {})[k] && !plan.some(p => p.spiel === k));
      PA.mischen(neu).forEach(spiel => { plan.splice(ab + Math.floor(Math.random() * (plan.length - ab + 1)), 0, { spiel }); });
      w.plan = nummernVerteilen(plan);
    }
    aendere(w);
  }

  function teamsAuslosen() {
    const alle = PA.mischen(L.spieler(PA.app.raum));
    const n = Math.min(PA.TEAMS.length, Math.max(2, Math.ceil(alle.length / 2)));
    const farben = PA.mischen(PA.TEAMS.map((_, i) => i)).slice(0, n);
    const w = {};
    alle.forEach((s, i) => { w['spieler/' + s.id + '/team'] = farben[i % n]; });
    aendere(w);
  }

  function abendStarten(durchgaenge, nurSpiel) {
    const R = structuredClone(PA.app.raum), w = {};
    // Wer noch kein Team hat, kommt ins kleinste
    L.spieler(R).filter(s => s.team == null).forEach(s => {
      const t = PA.app.kleinstesTeam(R);
      R.spieler[s.id].team = t; w['spieler/' + s.id + '/team'] = t;
    });
    if (L.aktiveTeams(R).length < 2) return false;
    const punkte = {};
    L.aktiveTeams(R).forEach(t => { punkte[t] = 0; });
    w.farben = farbenOhneDoppelte(R);
    const plan = planen(durchgaenge, nurSpiel, gewaehlt(R)), joker = Math.min(PA.JOKER, Math.floor(plan.length / 3));
    aendere({ ...w, punkte, plan, zufall: Math.floor(Math.random() * 1000), lage: { phase: nurSpiel ? 'intro' : 'taufe', runde: 0, seit: PA.jetzt() },
      joker: nurSpiel ? null : Object.fromEntries(L.aktiveTeams(R).map(t => [t, joker])),
      live: null, bereit: null, resultat: null, jokerwahl: null, passt: null });
    return true;
  }

  // Haben zwei Teams dieselbe Farbe (gleichzeitig getippt), bekommt das zweite die nächste freie
  function farbenOhneDoppelte(R) {
    const f = {}, weg = new Set(), alle = L.aktiveTeams(R);
    alle.forEach(t => { const n = L.farbNr(R, t); if (!weg.has(n)) { f[t] = n; weg.add(n); } });
    alle.filter(t => f[t] == null).forEach(t => { f[t] = PA.FARBEN.findIndex((_, i) => !weg.has(i)); weg.add(f[t]); });
    return f;
  }
  // Teamnamen: Auf wen warten wir noch?
  function namenFehlen(R) {
    return L.aktiveTeams(R).flatMap(t => L.team(R, t).filter(s => s.online && !s.test && !(L.passt(R, s.id, t) && L.nameFrei(R, t) && L.farbeFrei(R, t, L.farbNr(R, t)))).map(s => s.name));
  }
  // Namen aufräumen und die Teams vorstellen. Doppelte und leere heissen weiterhin Team 1 bis 5.
  function vorstellen() {
    const R = PA.app.raum, namen = {}, da = new Set();
    if (R.lage.phase !== 'taufe') return;
    L.aktiveTeams(R).forEach(t => {
      const n = ((R.teamnamen || {})[t] || '').trim().slice(0, PA.NAME_LAENGE);
      if (n && L.nameFrei(R, t) || n && !da.has(n.toLowerCase())) { namen[t] = n; da.add(n.toLowerCase()); }
    });
    aendere({ teamnamen: namen, farben: farbenOhneDoppelte(R), lage: { phase: 'vorstellung', runde: 0, seit: PA.jetzt() } });
  }
  function ersteRunde() {
    if (PA.app.raum.lage.phase === 'vorstellung') aendere({ lage: { phase: 'intro', runde: 0, seit: PA.jetzt() } });
  }

  // Testrunde: dasselbe Spiel zuerst zum Üben, die Punkte zählen nicht.
  // Fragen und Wörter kommen aus dem Rest, damit nichts verraten wird, was später zählt.
  function probeNummern(R) {
    const p = L.runde(R), s = PA.spiele[p.spiel];
    if (!s.vorrat) return null;
    const alle = PA.mischen(Array.from({ length: s.vorrat() }, (_, i) => i)), anzahl = s.proRunde || 1;
    const verplant = R.plan.filter(x => x.spiel === p.spiel).flatMap(x => x.nr);
    return [...alle.filter(n => !verplant.includes(n)), ...alle.filter(n => verplant.includes(n) && !p.nr.includes(n)), ...alle.filter(n => p.nr.includes(n))].slice(0, anzahl);
  }
  // Schaltet vor der Runde zwischen Testrunde und richtiger Runde um
  function probeSetzen(an) {
    const R = PA.app.raum;
    if (R.lage.phase !== 'intro') return;
    aendere({ jokerwahl: null, 'lage/probe': an || null, 'lage/probeNr': an ? probeNummern(R) : null });
  }
  // Nach einer Testrunde: dasselbe Spiel nochmals, richtig oder wieder als Test
  function nochmals(probe) {
    const R = PA.app.raum;
    if (R.lage.phase !== 'resultat') return;
    aendere({ bereit: null, jokerwahl: null, lage: { phase: 'intro', runde: R.lage.runde, seit: PA.jetzt(), probe: probe || null, probeNr: probe ? probeNummern(R) : null,
      wieder: R.lage.wieder || null, jokerFest: R.lage.jokerFest || null } });
  }

  // Unterbrechen: Das laufende Spiel ist ungültig, alle warten, bis die Leitung entscheidet
  function unterbrechen() {
    const { phase, runde, probe, probeNr, joker, jokerFest, wieder } = PA.app.raum.lage;
    if (phase !== 'spiel') return;
    aendere({ live: null, bereit: null, jokerwahl: null, lage: { phase: 'pause', runde, seit: PA.jetzt(), probe: probe || null, probeNr: probeNr || null, jokerFest: probe ? (wieder ? jokerFest || null : null) : joker || null, wieder: probe ? wieder || null : true } });
  }
  // Dieselbe Runde nochmals, nach einer Unterbrechung oder von der Rangliste aus.
  // Punkte und Joker sind danach wieder wie vor der Runde.
  function wiederholen() {
    const R = PA.app.raum, { phase, runde, probe } = R.lage, w = { live: null, bereit: null, jokerwahl: null };
    if (phase === 'resultat' && R.resultat && !R.resultat.probe) {
      w.punkte = R.resultat.vorher.punkte || null; w.joker = R.resultat.vorher.joker || null; w.resultat = null;
      w.lage = { phase: 'intro', runde, seit: PA.jetzt(), wieder: true, jokerFest: R.resultat.joker || null };
    } else if (phase === 'pause') w.lage = { ...R.lage, phase: 'intro', seit: PA.jetzt() };
    else return;
    // Die Fragen kennt ihr schon, darum neue
    const nr = probeNummern(R);
    if (nr && probe) w.lage.probeNr = nr; else if (nr) w['plan/' + runde + '/nr'] = nr;
    aendere(w);
  }

  function rundeStarten() {
    const R = PA.app.raum, spiel = PA.spiele[L.runde(R).spiel];
    if (R.lage.phase !== 'intro') return;
    const start = Math.round(PA.jetzt()) + 4000, vertreter = {};
    if (spiel.rolle) L.aktiveTeams(R).forEach(t => { vertreter[t] = L.haupt(R, t); });
    const daten = spiel.vorbereiten(kontext(PA.app.ich()), start);
    const joker = L.aktiveTeams(R).filter(t => L.jokerGilt(R, t));
    aendere({ live: null, lage: { phase: 'spiel', runde: R.lage.runde, probe: R.lage.probe || null, joker, start, ...(R.lage.wieder ? { wieder: true, jokerFest: R.lage.jokerFest || null } : {}), daten: { ...daten, ...(spiel.rolle ? { vertreter } : {}) } } });
  }

  // Punkte nach Rang. Wer gleich gut ist, teilt sich die Punkte der betroffenen Ränge.
  function punkteVerteilen(reihe) {
    const tabelle = PA.PUNKTE[reihe.length], plus = {};
    for (let i = 0; i < reihe.length;) {
      let j = i;
      while (j < reihe.length && reihe[j].wert === reihe[i].wert) j++;
      const punkte = Math.ceil(PA.schnitt(tabelle.slice(i, j)));
      for (let k = i; k < j; k++) { plus[reihe[k].t] = punkte; reihe[k].rang = i + 1; }
      i = j;
    }
    return plus;
  }

  function auswerten() {
    const R = PA.app.raum, p = L.runde(R), ctx = kontext(PA.app.ich()), joker = R.lage.joker || [];
    const e = PA.spiele[p.spiel].auswerten(ctx), v = e.besser === 'klein' ? 1 : -1;
    const reihe = ctx.teams.map(t => ({ t, ...e.werte[t] })).sort((a, b) => v * (a.wert - b.wert));
    const plus = punkteVerteilen(reihe), letzter = reihe[reihe.length - 1];
    joker.forEach(t => { if (plus[t]) plus[t] *= 2; });   // der Joker verdoppelt nur die eigenen Punkte
    const r = { runde: R.lage.runde, joker, plus, reihe: reihe.map(x => ({ t: x.t, rang: x.rang, text: x.text })) };
    if (!R.lage.probe) r.vorher = { punkte: R.punkte || null, joker: R.joker || null };   // falls die Runde wiederholt wird
    if (e.info) r.info = e.info;
    if (R.lage.probe) r.probe = true;
    if (letzter.rang > 1 && !r.probe) r.trinkt = reihe.filter(x => x.rang === letzter.rang).map(x => x.t);
    if (e.personen) r.personen = e.personen.sort((a, b) => v * (a.wert - b.wert)).map(({ id, text }) => ({ name: ctx.name(id), team: R.spieler[id].team, text }));
    const punkte = {};
    ctx.teams.forEach(t => { punkte[t] = L.punkte(R, t) + (r.probe ? 0 : plus[t]); });
    // Verbraucht ist ein Joker erst hier, nach Abbruch oder Überspringen bleibt er erhalten
    const uebrig = Object.fromEntries(joker.map(t => ['joker/' + t, Math.max(0, L.joker(R, t) - 1)]));
    aendere({ ...uebrig, resultat: r, punkte, 'lage/phase': 'resultat', 'lage/seit': PA.jetzt() });
  }

  function weiter() {
    const R = PA.app.raum, n = R.lage.runde + 1;
    aendere({ lage: n < R.plan.length ? { phase: 'intro', runde: n, seit: PA.jetzt() } : { phase: 'ende', runde: n, seit: PA.jetzt() } });
  }

  // Läuft zwanzigmal pro Sekunde, aber nur auf dem Handy der Leitung
  function takt() {
    const R = PA.app.raum;
    if (!R || !R.lage || R.leitung !== PA.app.id) return;
    // Ein alter Raum enthält vielleicht ein Spiel, das es nicht mehr gibt: zurück in den Warteraum
    if (R.lage.phase !== 'lobby' && !L.planOk(R)) { aendere({ lage: { phase: 'lobby', runde: -1 }, plan: null }); return; }
    if (R.lage.phase === 'taufe' && PA.jetzt() - R.lage.seit > 1500 && !namenFehlen(R).length) vorstellen();
    if (R.lage.phase === 'vorstellung' && PA.jetzt() - R.lage.seit > PA.VORSTELLUNG * 1000) ersteRunde();
    if (R.lage.phase === 'intro') introTakt(R);
    if (R.lage.phase === 'spiel') spielTakt(R);
  }

  function introTakt(R) {
    if (PA.jetzt() - R.lage.seit > 800) {
      const w = {}, runde = R.lage.runde;
      L.spieler(R).filter(s => s.test && !L.bereit(R, s.id)).forEach(s => { w['bereit/' + s.id] = runde; });
      if (Object.keys(w).length) { aendere(w); return; }
    }
    if (!wartenAuf(R).length) rundeStarten();
  }

  // Auf wen warten wir noch? Liste von Namen.
  function wartenAuf(R) {
    return L.spieler(R).filter(s => s.team != null && s.online && !L.bereit(R, s.id)).map(s => s.name);
  }

  let schluss = { runde: null, seit: 0 };         // seit wann ist das laufende Spiel fertig?
  function spielTakt(R) {
    const spiel = PA.spiele[L.runde(R).spiel], ctx = kontext(PA.app.ich()), k = R.lage.start;
    if (ctx.vergangen < 0) return;
    if (schluss.runde !== k) {
      ctx.spieler().filter(s => s.test).forEach(s => spiel.testspieler(ctx, s));
      if (spiel.takt) spiel.takt(ctx);
      const fertig = spiel.fertig ? spiel.fertig(ctx)
        : ctx.spieler().every(s => !ctx.offen(s.id));
      if (fertig || ctx.vergangen > spiel.dauer(ctx.daten)) schluss = { runde: k, seit: PA.jetzt() };
    } else if (PA.jetzt() - schluss.seit > PA.PAUSE_EIGENES * 1000) auswerten();   // zuerst das eigene Resultat zeigen
  }

  function testspieler() {
    const da = L.spieler(PA.app.raum), namen = ['Heidi', 'Peter', 'Klara', 'Geissli', 'Köbi', 'Vreni', 'Ruedi', 'Trudi', 'Hansli', 'Rösli'];
    const frei = namen.filter(n => !da.some(s => s.name === n));
    if (!frei.length || da.length >= 10) return;
    setze('spieler/test' + PA.app.neueId(), { name: frei[0], test: true, online: true, seit: PA.jetzt(), team: PA.app.kleinstesTeam(PA.app.raum) });
  }

  // ---------- Bausteine für die Auswertung in den Spielen ----------
  // Alle spielen für sich: Der Teamwert ist der Durchschnitt, dazu gibt es die Namensliste.
  // wert(live) liefert die Zahl einer Person, live ist null, wenn sie nichts geschickt hat.
  function einzelwertung(ctx, { wert, besser, text, personText }) {
    const werte = {};
    ctx.teams.forEach(t => {
      const w = PA.schnitt(ctx.mitglieder(t).map(s => wert(ctx.live(s.id))));
      werte[t] = { wert: w, text: text(w) };
    });
    return { werte, besser, personen: ctx.spieler().map(s => {
      const l = ctx.live(s.id), w = wert(l);
      return { id: s.id, wert: w, text: (personText || (x => text(x)))(w, l) };
    }) };
  }
  // Rennen: Schluss, sobald alle ausser dem letzten Team im Ziel sind
  function rennenVorbei(ctx, zielzeit) {
    const z = ctx.teams.map(t => zielzeit(ctx, t)).filter(Boolean);
    return z.length === ctx.teams.length || (z.length === ctx.teams.length - 1 && PA.jetzt() > Math.max(...z) + 700);
  }
  function rennwertung(ctx, zielzeit, stand, total) {
    const werte = {};
    ctx.teams.forEach(t => {
      const z = zielzeit(ctx, t);
      werte[t] = z ? { wert: z - ctx.start, text: PA.sekunden(z - ctx.start) }
        : { wert: 1e7 - stand(ctx, t), text: total(Math.min(stand(ctx, t))) };
    });
    return { werte, besser: 'klein' };
  }

  return { namenFehlen, vorstellen, ersteRunde, gewaehlt, auswahlSetzen, kontext, takt, planen, teamsAuslosen, abendStarten, rundeStarten, unterbrechen, wiederholen, probeSetzen, nochmals, weiter, wartenAuf, testspieler, setze, aendere,
    einzelwertung, rennenVorbei, rennwertung };
})();
