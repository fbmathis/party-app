// FARBENFALLE, FINDE DEN ANDEREN und ZAHLENJAGD: schnell schauen, schnell tippen.
(function () {
  const { h } = PA;

  // Gemeinsamer Teil: gegen die Uhr möglichst viele Treffer sammeln
  function gegenDieUhr(el, ctx, sekunden, inhalt) {
    const alt = ctx.live(ctx.ich.id) || {};
    let n = alt.n || 0, ende = !!alt.fertig, takt;
    const limite = PA.zeitlimite(sekunden, () => ctx.start + sekunden * 1000), treffer = h('span.kopfzahl');
    const f = h('div.brettspiel', null, limite.el, h('div.brettkopf', null, h('p', null, treffer, ' Treffer')), inhalt);
    el.append(f);
    const s = {
      flaeche: f,
      get ende() { return ende; },
      get n() { return n; },
      plus(d, mehr) { n = Math.max(0, n + d); zeige(); ctx.sende({ n, ...mehr }); },
    };
    function zeige() {
      const rest = Math.ceil((ctx.start + sekunden * 1000 - PA.jetzt()) / 1000);
      treffer.textContent = n;
      if (rest <= 0 && !ende) { ende = true; ctx.sende({ n, fertig: true }); }
      if (ende && !f.classList.contains('vorbei')) {
        f.classList.add('vorbei');
        f.replaceChildren(h('p.riesenzahl', null, String(n)), h('p.spieltext', null, n === 1 ? 'Treffer' : 'Treffer für dich'));
      }
    }
    zeige(); takt = setInterval(zeige, 100);
    s.stopp = () => { clearInterval(takt); limite.stopp(); };
    return s;
  }
  const meisteTreffer = ctx => PA.leitung.einzelwertung(ctx, { besser: 'gross', wert: l => l ? l.n : 0,
    text: w => String(Math.round(w * 10) / 10).replace('.', ',') + ' Treffer' });
  const testTreffer = (sek, min, max) => (ctx, s) => {
    if (!ctx.live(s.id) && ctx.vergangen > sek * 1000) ctx.sendeFuer(s.id, { n: Math.round(PA.zufall(min, max)), fertig: true });
  };

  // ---------- Farbenfalle ----------
  // In jedem Wort steckt eine Farbe, die Schriftfarbe lenkt ab. Alle haben dieselben Wörter.
  const FARBEN = [['Rot', '#FF4B45'], ['Gelb', '#FFD02E'], ['Grün', '#2FD07A'], ['Weiss', '#FFFFFF']], FZ = PA.FARBENFALLE_ZEIT;
  // Wort mit hervorgehobener Farbe
  function aufgedeckt(wort, name) {
    const i = wort.toLowerCase().indexOf(name.toLowerCase());
    return [wort.slice(0, i), h('mark', null, wort.slice(i, i + name.length)), wort.slice(i + name.length)];
  }
  PA.spiele.farbenfalle = {
    name: 'Farbenfalle',
    regel: `In jedem Wort versteckt sich eine Farbe: Rot, Gelb, Grün oder Weiss. Tippe auf diese Farbe, dann kommt das nächste Wort. Achtung, die Schriftfarbe will dich täuschen! Schaffe in ${FZ} Sekunden so viele wie möglich, ein Fehler kostet einen Treffer. Euer Durchschnitt zählt.`,
    beispiel: () => h('div.beispiel', null, h('span', null, 'Beispiel:'), h('b', null, aufgedeckt('Karotte', 'Rot')), h('span', null, 'Tippe auf Rot'), h('i')),
    vorbereiten() {
      const namen = FARBEN.map(f => f[0]), leicht = PA.mischen(namen).map(n => [PA.mischen(PA.FARBWOERTER[n][0])[0], n]);
      const topf = {}, rest = []; namen.forEach(n => { topf[n] = PA.mischen(PA.FARBWOERTER[n][1]); });
      let vor = leicht[3][1], vorvor = null;
      while (rest.length < 44) {                  // nie dreimal dieselbe Farbe hintereinander
        const n = PA.mischen(namen.filter(x => topf[x].length && !(x === vor && x === vorvor)))[0];
        rest.push([topf[n].pop(), n]); vorvor = vor; vor = n;
      }
      return { woerter: [...leicht, ...rest].map(([wort, n]) => { const w = namen.indexOf(n); return [wort, w, Math.random() < 0.12 ? w : (w + 1 + Math.floor(Math.random() * 3)) % 4]; }) };
    },
    spielen(el, ctx) {
      const wort = h('p.farbwort'), k = h('div.farbknoepfe', null, FARBEN.map(([name, f], i) =>
        h('button', { type: 'button', 'aria-label': name, stil: { background: f }, onpointerdown: e => { e.preventDefault(); tippen(i); } })));
      const s = gegenDieUhr(el, ctx, FZ, [wort, k]);
      let i = (ctx.live(ctx.ich.id) || {}).i || 0, zeigt = false, warten;
      const jetziges = () => ctx.daten.woerter[i % ctx.daten.woerter.length];
      function neu() {
        const [w, , f] = jetziges();
        zeigt = false; k.classList.remove('gesperrt');
        wort.textContent = w; wort.style.color = FARBEN[f][1]; wort.style.setProperty('--l', Math.max(7, w.length));
      }
      function tippen(t) {
        if (s.ende || zeigt) return;
        const [w, r] = jetziges(); i++;
        if (t === r) { s.plus(1, { i }); neu(); return; }
        s.plus(-1, { i });                        // Fehler: kurz zeigen, wo die Farbe steckt
        zeigt = true; k.classList.add('gesperrt'); if (navigator.vibrate) navigator.vibrate(60);
        wort.style.color = ''; wort.replaceChildren(...aufgedeckt(w, FARBEN[r][0])); wort.querySelector('mark').style.color = FARBEN[r][1];
        warten = setTimeout(neu, 1100);
      }
      neu();
      return { stopp() { clearTimeout(warten); s.stopp(); } };
    },
    dauer: () => FZ * 1000 + 2500, auswerten: meisteTreffer, testspieler: testTreffer(FZ, 6, 15),
  };

  // ---------- Finde den Anderen ----------
  PA.spiele.andere = {
    name: 'Finde den Anderen',
    regel: 'Ein Feld ist etwas heller als die anderen. Tippe es an, dann kommt das nächste Bild. Es wird immer schwieriger. Schaffe in 15 Sekunden so viele wie möglich. Daneben tippen kostet 1 Sekunde Pause. Euer Durchschnitt zählt.',
    vorbereiten: () => ({ felder: Array.from({ length: 40 }, () => [Math.floor(Math.random() * 360), Math.floor(Math.random() * 10000)]) }),
    spielen(el, ctx) {
      const brett = h('div.farbbrett');
      const s = gegenDieUhr(el, ctx, 15, brett);
      let gesperrt = false, sperre;
      function neu() {
        const i = s.n % ctx.daten.felder.length, [ton, zufall] = ctx.daten.felder[i];
        const seite = i < 2 ? 3 : i < 6 ? 4 : 5, richtig = zufall % (seite * seite);
        const abstand = Math.max(5, 20 - 1.6 * i);
        brett.style.gridTemplate = `repeat(${seite}, 1fr) / repeat(${seite}, 1fr)`;
        brett.replaceChildren(...Array.from({ length: seite * seite }, (_, j) => h('button', {
          type: 'button', 'aria-label': 'Feld ' + (j + 1), stil: { background: `hsl(${ton} 70% ${j === richtig ? 55 + abstand : 55}%)` },
          onpointerdown: e => { e.preventDefault(); tippen(j === richtig); },
        })));
      }
      function tippen(ok) {
        if (s.ende || gesperrt) return;
        if (ok) { s.plus(1); neu(); return; }
        gesperrt = true; brett.classList.add('gesperrt');
        sperre = setTimeout(() => { gesperrt = false; brett.classList.remove('gesperrt'); }, 1000);
      }
      neu();
      return { stopp() { s.stopp(); clearTimeout(sperre); } };
    },
    dauer: () => 17500, auswerten: meisteTreffer, testspieler: testTreffer(15, 6, 13),
  };

  // ---------- Zahlenjagd ----------
  const ANZAHL = PA.ZAHLEN, LIMITE = 90;
  const tipps = (ctx, id) => (ctx.live(id) || {}).n || 0;
  const reihe = (ctx, t) => ctx.daten.reihenfolge[t] || [];
  const stand = (ctx, t) => reihe(ctx, t).reduce((a, id) => a + tipps(ctx, id), 0);
  const zielzeit = (ctx, t) => stand(ctx, t) < ANZAHL ? null : Math.max(...reihe(ctx, t).map(id => (ctx.live(id) || {}).zeit || 0));
  PA.spiele.zahlenjagd = {
    name: 'Zahlenjagd',
    regel: `Ihr habt beide dieselben Zahlen von 1 bis ${ANZAHL}. Tippt sie zusammen der Reihe nach an: eine Person die 1, die andere die 2 und so weiter. Deine Zahlen sind farbig. Wer falsch oder zu früh tippt, muss 1 Sekunde warten. Wer zuerst bei ${ANZAHL} ist, gewinnt.`,
    vorbereiten(ctx) {
      const reihenfolge = {};
      ctx.teams.forEach(t => { reihenfolge[t] = PA.mischen(ctx.mitglieder(t).map(s => s.id)); });
      return { zahlen: PA.mischen(Array.from({ length: ANZAHL }, (_, i) => i + 1)), reihenfolge };
    },
    spielen(el, ctx) {
      const t = ctx.ich.team, r = reihe(ctx, t), platz = r.indexOf(ctx.ich.id);
      let n = tipps(ctx, ctx.ich.id), gesperrt = false, sperre;
      const meins = z => (z - 1) % r.length === platz;
      const limite = PA.zeitlimite(LIMITE, () => ctx.start + LIMITE * 1000), alle = PA.standbalken(ctx, t, x => stand(ctx, x), ANZAHL);
      const text = h('p.tile-hinweis');
      const felder = ctx.daten.zahlen.map(z => h('button', { type: 'button', onpointerdown: e => { e.preventDefault(); tippen(z); } }, String(z)));
      const brett = h('div.zahlenbrett', null, felder);
      const flaeche = h('div.brettspiel.zahlenjagd', { stil: { '--team': PA.TEAMS[t].farbe } }, limite.el, alle.el, text, brett);
      el.append(flaeche);
      // Eigene Tipps sofort zählen, die vom Partner kommen über die Datenbank
      const fertigBis = () => r.reduce((a, id) => a + (id === ctx.ich.id ? n : tipps(ctx, id)), 0);
      function tippen(z) {
        if (gesperrt || platz < 0) return;
        const naechste = fertigBis() + 1;
        if (z < naechste || naechste > ANZAHL) return;
        if (z === naechste && meins(z)) { n++; ctx.sende({ n, zeit: Math.round(PA.jetzt()) }); neu(); return; }
        gesperrt = true; neu();
        sperre = setTimeout(() => { gesperrt = false; neu(); }, PA.STRAFE);
      }
      function neu() {
        const da = fertigBis(), dran = r[da % r.length], z = zielzeit(ctx, t);
        alle.zeige();
        text.textContent = da >= ANZAHL ? 'Im Ziel' + (z ? ' nach ' + PA.sekunden(z - ctx.start) : '!') : gesperrt ? 'Falsch oder zu früh! 1 Sekunde Pause'
          : dran === ctx.ich.id ? `Du suchst die ${da + 1}` : `${ctx.name(dran)} sucht die ${da + 1}`;
        flaeche.classList.toggle('eingefroren', gesperrt);
        felder.forEach((f, i) => {
          const z = ctx.daten.zahlen[i];
          f.classList.toggle('meins', meins(z)); f.classList.toggle('weg', z <= da);
        });
      }
      neu();
      return { neu, stopp() { clearTimeout(sperre); limite.stopp(); } };
    },
    dauer: () => LIMITE * 1000,
    fertig: ctx => PA.leitung.rennenVorbei(ctx, zielzeit),
    auswerten: ctx => PA.leitung.rennwertung(ctx, zielzeit, stand, s => s + ' von ' + ANZAHL),
    testspieler(ctx, s) {
      const r = reihe(ctx, s.team), da = stand(ctx, s.team);
      if (da >= ANZAHL || r[da % r.length] !== s.id) return;
      const letzte = Math.max(ctx.start, ...r.map(id => (ctx.live(id) || {}).zeit || 0));
      if (PA.jetzt() - letzte > PA.zufall(700, 2200)) ctx.sendeFuer(s.id, { n: tipps(ctx, s.id) + 1, zeit: Math.round(PA.jetzt()) });
    },
  };
})();
