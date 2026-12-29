// LEITUNG: Ein Handy führt durch den Abend (normalerweise das, das den Raum
// eröffnet hat). Es startet Runden, wertet aus und verteilt die Punkte.
// Alles steht in der Datenbank, darum kann jederzeit ein anderes Handy übernehmen.

PA.leitung = (function () {
  const L = PA.lies;
  const setze = (pfad, wert) => PA.datenbank.setze(PA.app.pfad(pfad), wert);
  const aendere = werte => PA.datenbank.aendere(PA.app.pfad(), werte);

  // Paket mit allem, was ein Spiel wissen muss. Liest immer den neusten Stand.
  function kontext(ich) {
    const raum = () => PA.app.raum;
    return {
      ich,
      get nr() { return (L.runde(raum()) || {}).nr; },
      get duell() { return L.duell(raum()); },
      get teams() { return L.duell(raum()) || L.aktiveTeams(raum()); },
      get start() { return raum().lage.start; },
      get daten() { return raum().lage.daten || {}; },
      get vergangen() { return PA.jetzt() - raum().lage.start; },
      mitglieder: t => L.team(raum(), t),
      live: id => L.live(raum(), id),
      name: id => ((raum().spieler || {})[id] || {}).name || '?',
      sende: w => setze('live/' + ich.id, { runde: raum().lage.runde, ...w }),
      sendeFuer: (id, w) => setze('live/' + id, { runde: raum().lage.runde, ...w }),
    };
  }

  // Reihenfolge des Abends: jedes Team einmal gegen jedes andere,
  // dazwischen immer ein Spiel für alle. Mit nurSpiel: eine einzige Runde zum Ausprobieren.
  function planen(R, nurSpiel) {
    const teams = L.aktiveTeams(R), paare = [];
    teams.forEach((a, i) => teams.slice(i + 1).forEach(b => paare.push([a, b])));
    // Paare so ordnen, dass möglichst kein Team zweimal hintereinander dran ist
    const reihe = [], rest = PA.mischen(paare);
    while (rest.length) {
      const letzte = reihe[reihe.length - 1] || [];
      const i = Math.max(0, rest.findIndex(p => !p.some(t => letzte.includes(t))));
      reihe.push(rest.splice(i, 1)[0]);
    }
    // Beim Ausprobieren spielt das Team der Leitung im Duell immer mit
    const mitMir = l => l.find(p => p.includes(((R.spieler || {})[R.leitung] || {}).team)) || l[0];
    let plan = [];
    if (nurSpiel) {
      plan = [PA.spiele[nurSpiel].art === 'duell' ? { spiel: nurSpiel, teams: mitMir(PA.mischen(reihe)) } : { spiel: nurSpiel }];
    } else {
      // Zuerst jedes Spiel einmal, danach die Spiele aus PA.MEHRMALS
      const auswahl = (art, n) => {
        const alle = PA.mischen(Object.keys(PA.spiele).filter(k => PA.spiele[k].art === art));
        const l = alle.slice(0, n);
        for (let i = 0; l.length < n; i++) l.push(PA.MEHRMALS[art][i % PA.MEHRMALS[art].length]);
        return PA.mischen(l);
      };
      const anzahl = Math.max(reihe.length, 6);
      const g = auswahl('gruppe', anzahl), d = auswahl('duell', anzahl);
      for (let i = 0; i < anzahl; i++) plan.push({ spiel: g[i] }, { spiel: d[i], teams: reihe[i % reihe.length] });
      plan.slice(-PA.DOPPELTE_RUNDEN).forEach(p => { p.doppelt = true; });
    }
    // Fragen und Wörter verteilen, ohne Wiederholung
    const vorrat = {};
    plan.forEach(p => {
      const s = PA.spiele[p.spiel];
      if (!s.vorrat) return;
      vorrat[p.spiel] = vorrat[p.spiel] || PA.mischen(Array.from({ length: s.vorrat() }, (_, i) => i));
      p.nr = vorrat[p.spiel].pop();
    });
    return plan;
  }

  function teamsAuslosen() {
    const alle = PA.mischen(L.spieler(PA.app.raum));
    const n = Math.min(PA.TEAMS.length, Math.max(2, Math.ceil(alle.length / 2)));
    const farben = PA.mischen(PA.TEAMS.map((_, i) => i)).slice(0, n);
    const w = {};
    alle.forEach((s, i) => { w['spieler/' + s.id + '/team'] = farben[i % n]; });
    aendere(w);
  }

  function abendStarten(nurSpiel) {
    const R = structuredClone(PA.app.raum), w = {};
    // Wer noch kein Team hat, kommt ins kleinste
    L.spieler(R).filter(s => s.team == null).forEach(s => {
      const t = PA.app.kleinstesTeam(R);
      R.spieler[s.id].team = t; w['spieler/' + s.id + '/team'] = t;
    });
    if (L.aktiveTeams(R).length < 2) return false;
    const punkte = {};
    L.aktiveTeams(R).forEach(t => { punkte[t] = PA.STARTPUNKTE; });
    aendere({ ...w, punkte, plan: planen(R, nurSpiel), lage: { phase: 'intro', runde: 0, seit: PA.jetzt() },
      live: null, wetten: null, bereit: null, resultat: null });
    return true;
  }

  function rundeStarten() {
    const R = PA.app.raum, spiel = PA.spiele[L.runde(R).spiel];
    if (R.lage.phase !== 'intro') return;
    aendere({ live: null, lage: { phase: 'spiel', runde: R.lage.runde, start: Math.round(PA.jetzt()) + 4000,
      daten: spiel.vorbereiten(kontext(PA.app.ich())) } });
  }

  function auswerten() {
    const R = PA.app.raum, p = L.runde(R), spiel = PA.spiele[p.spiel], ctx = kontext(PA.app.ich());
    const e = spiel.auswerten(ctx), mal = p.doppelt ? 2 : 1;
    const plus = {}, r = { runde: R.lage.runde, texte: {} };
    if (e.info) r.info = e.info;
    if (e.niemand) r.niemand = true;
    if (e.plus) {                                 // das Spiel verteilt die Punkte selbst
      Object.entries(e.plus).forEach(([t, n]) => { plus[t] = n * mal; });
      r.reihe = e.reihe; r.texte = e.texte; r.trinkt = e.trinkt;
    } else if (p.teams) {
      r.sieger = e.sieger ?? -1;                  // -1 = unentschieden
      r.texte = e.texte;
      if (r.sieger >= 0) {
        plus[r.sieger] = PA.DUELL_PUNKTE * mal;
        r.trinkt = [p.teams.find(t => t !== r.sieger)];
        L.aktiveTeams(R).filter(t => !p.teams.includes(t)).forEach(t => {
          const w = L.wette(R, t);
          if (w && w.einsatz) plus[t] = w.auf === r.sieger ? w.einsatz : -w.einsatz;
        });
      }
    } else {
      const v = e.besser === 'klein' ? 1 : -1;
      const reihe = ctx.teams.map(t => ({ t, ...e.werte[t] })).sort((a, b) => v * (a.wert - b.wert));
      const punkte = PA.GRUPPEN_PUNKTE[reihe.length];
      reihe.forEach((x, i) => {
        // Gleicher Wert, gleicher Rang
        x.rang = i && reihe[i - 1].wert === x.wert ? reihe[i - 1].rang : i;
        plus[x.t] = punkte[x.rang] * mal; r.texte[x.t] = x.text;
      });
      r.reihe = reihe.map(x => x.t);
      const letzter = reihe[reihe.length - 1];
      if (letzter.rang > 0) r.trinkt = reihe.filter(x => x.rang === letzter.rang).map(x => x.t);
    }
    r.plus = plus;
    const punkte = {};
    L.aktiveTeams(R).forEach(t => { punkte[t] = Math.max(0, L.punkte(R, t) + (plus[t] || 0)); });
    aendere({ resultat: r, punkte, 'lage/phase': 'resultat', 'lage/seit': PA.jetzt() });
  }

  function weiter() {
    const R = PA.app.raum, n = R.lage.runde + 1;
    aendere({ lage: n < R.plan.length ? { phase: 'intro', runde: n, seit: PA.jetzt() } : { phase: 'ende', runde: n } });
  }

  // Läuft fünfmal pro Sekunde, aber nur auf dem Handy der Leitung
  function takt() {
    const R = PA.app.raum;
    if (!R || !R.lage || R.leitung !== PA.app.id) return;
    const { phase } = R.lage;
    if (phase === 'intro') introTakt(R);
    if (phase === 'spiel') spielTakt(R);
  }

  function introTakt(R) {
    const tests = L.spieler(R).filter(s => s.test);
    if (PA.jetzt() - R.lage.seit > 800) {
      const w = {}, d = L.duell(R);
      tests.forEach(s => { if (!L.bereit(R, s.id)) w['bereit/' + s.id] = R.lage.runde; });
      if (d) L.aktiveTeams(R).filter(t => !d.includes(t) && !L.wette(R, t) && L.team(R, t).every(s => s.test)).forEach(t => {
        w['wetten/' + t] = { runde: R.lage.runde, auf: d[Math.random() < 0.5 ? 0 : 1], einsatz: Math.min(L.punkte(R, t), PA.mischen([1, 3, 5])[0]) };
      });
      if (Object.keys(w).length) { aendere(w); return; }
    }
    if (!wartenAuf(R).length) rundeStarten();
  }

  // Auf wen warten wir noch? Liste von Namen.
  function wartenAuf(R) {
    const d = L.duell(R);
    const liste = L.mitspieler(R).filter(s => s.online && !L.bereit(R, s.id)).map(s => s.name);
    if (d && PA.jetzt() - R.lage.seit < PA.WETTZEIT * 1000)
      L.aktiveTeams(R).filter(t => !d.includes(t) && !L.wette(R, t) && L.team(R, t).some(s => s.online))
        .forEach(t => liste.push('Wette von ' + PA.TEAMS[t].name));
    return liste;
  }

  function spielTakt(R) {
    const spiel = PA.spiele[L.runde(R).spiel], ctx = kontext(PA.app.ich());
    if (ctx.vergangen < 0) return;
    (spiel.zuschauerTesten ? L.spieler(R) : L.mitspieler(R)).filter(s => s.test && s.team != null).forEach(s => spiel.testspieler(ctx, s));
    const fertig = spiel.fertig ? spiel.fertig(ctx)
      : L.mitspieler(R).filter(s => s.online).every(s => (ctx.live(s.id) || {}).fertig);
    if (fertig || ctx.vergangen > spiel.dauer(ctx.daten)) auswerten();
  }

  function testspieler() {
    const da = L.spieler(PA.app.raum), namen = ['Heidi', 'Peter', 'Klara', 'Geissli', 'Köbi', 'Vreni', 'Ruedi', 'Trudi', 'Hansli', 'Rösli'];
    const frei = namen.filter(n => !da.some(s => s.name === n));
    if (!frei.length || da.length >= 10) return;
    setze('spieler/test' + PA.app.neueId(), { name: frei[0], test: true, online: true, seit: PA.jetzt(), team: PA.app.kleinstesTeam(PA.app.raum) });
  }

  return { kontext, takt, planen, teamsAuslosen, abendStarten, rundeStarten, weiter, wartenAuf, testspieler, setze, aendere };
})();
