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
      plus(d) { n = Math.max(0, n + d); zeige(); ctx.sende({ n }); },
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
  const FARBEN = [['Rot', '#FF4B45'], ['Gelb', '#FFD02E'], ['Grün', '#2FD07A'], ['Blau', '#4C93FF']];
  PA.spiele.farbenfalle = {
    name: 'Farbenfalle',
    regel: 'Da steht zum Beispiel «Rot», aber in blauer Schrift. Tippe auf die Farbe, die geschrieben steht, hier also Rot. Lass dich von der Schriftfarbe nicht täuschen! Du hast 12 Sekunden, ein Fehler kostet einen Treffer.',
    vorbereiten: () => ({}),
    spielen(el, ctx) {
      const wort = h('p.riesenwort'), k = h('div.farbknoepfe', null, FARBEN.map(([name, f], i) =>
        h('button', { type: 'button', 'aria-label': name, stil: { background: f }, onpointerdown: e => { e.preventDefault(); tippen(i); } })));
      const s = gegenDieUhr(el, ctx, 12, [wort, k]);
      let richtig = -1;
      function neu() {
        let w; do w = Math.floor(Math.random() * 4); while (w === richtig);
        richtig = w;                              // das geschriebene Wort zählt
        const f = Math.random() < 0.15 ? w : (w + 1 + Math.floor(Math.random() * 3)) % 4;
        wort.textContent = FARBEN[w][0]; wort.style.color = FARBEN[f][1];
      }
      function tippen(i) { if (s.ende) return; s.plus(i === richtig ? 1 : -1); neu(); }
      neu();
      return s;
    },
    dauer: () => 14500, auswerten: meisteTreffer, testspieler: testTreffer(12, 8, 16),
  };

  // ---------- Finde den Anderen ----------
  PA.spiele.andere = {
    name: 'Finde den Anderen',
    regel: 'Ein Feld hat einen etwas anderen Farbton. Finde es und tippe es an. Es wird immer schwieriger. Du hast 15 Sekunden, daneben tippen kostet 1 Sekunde Pause.',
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
    regel: `Tippt die Zahlen von 1 bis ${ANZAHL} der Reihe nach an, immer abwechselnd: Eine Person hat die ungeraden, die andere die geraden. Deine Zahlen sind farbig. Wer falsch oder zu früh tippt, dessen Bildschirm friert 1 Sekunde ein.`,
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
