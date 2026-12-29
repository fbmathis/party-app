// WIE VIELE? und SCHÄTZEN
(function () {
  const { h } = PA;
  const zahl = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '’');

  // Zifferntasten, damit nicht die Handytastatur aufgeht
  function ziffern(max, abgeben) {
    let text = '';
    const anzeige = h('output.anzeige', null, '–');
    const ok = h('button.ok-taste', { type: 'button', disabled: true, onclick: () => text && abgeben(Number(text)) }, 'OK');
    const taste = (t, f) => h('button', { type: 'button', 'aria-label': t === '⌫' ? 'Löschen' : t, onclick: () => { f(); anzeige.textContent = text ? zahl(Number(text)) : '–'; ok.disabled = !text; } }, t);
    const ziffer = z => taste(z, () => { if (text.length < max) text = String(Number(text + z)); });
    return h('div.ziffern', null, anzeige, h('div.tasten', null, [...'123456789'].map(ziffer), taste('⌫', () => { text = text.slice(0, -1); }), ziffer('0'), ok));
  }
  // Erste Angabe eines Teams zu einem Feld, egal wer sie gemacht hat
  function vomTeam(ctx, t, feld) {
    const l = ctx.mitglieder(t).map(s => ctx.live(s.id)).filter(l => l && l[feld] != null).sort((a, b) => a.zeit - b.zeit)[0];
    return l || null;
  }
  const anwesend = ctx => ctx.teams.filter(t => ctx.mitglieder(t).some(s => s.online));

  // ---------- Wie viele? ----------
  const EINGABE = 30;                             // Sekunden
  PA.spiele.wieviele = {
    name: 'Wie viele?',
    regel: 'Für 2 Sekunden erscheinen viele Punkte. Wie viele waren es? Schätzt beide für euch, der Durchschnitt eures Teams zählt.',
    vorbereiten() {
      const punkte = [], anzahl = Math.round(PA.zufall(18, 60));
      while (punkte.length < anzahl) {            // nicht übereinander
        const p = [Math.round(PA.zufall(4, 96)), Math.round(PA.zufall(3, 97))];
        if (punkte.every(q => Math.hypot(p[0] - q[0], (p[1] - q[1]) * 1.4) > 7)) punkte.push(p);
      }
      return { punkte };
    },
    spielen(el, ctx) {
      const f = h('div.brettspiel'), limite = PA.zeitlimite(EINGABE, () => ctx.start + (2 + EINGABE) * 1000); el.append(f);
      const text = h('p.spieltext', null, 'Deine Schätzung. Die anderen überlegen noch.');
      let n = (ctx.live(ctx.ich.id) || {}).n ?? null, warten;
      const fertig = () => f.replaceChildren(h('p.riesenzahl', null, String(n)), text);
      // Die Lösung erst zeigen, wenn alle geschätzt haben
      const neu = () => { if (n != null && ctx.spieler().every(s => !ctx.offen(s.id))) text.textContent = `Es waren ${ctx.daten.punkte.length} Punkte, du hast ${n} geschätzt.`; };
      if (n != null) fertig();
      else {
        f.append(h('div.punktfeld', null, ctx.daten.punkte.map(([x, y]) => h('i', { stil: { left: x + '%', top: y + '%' } }))));
        warten = setTimeout(() => f.replaceChildren(limite.el, h('p.spieltext', null, 'Wie viele Punkte waren es?'),
          ziffern(3, x => { n = x; fertig(); ctx.sende({ n, fertig: true }); })), Math.max(0, ctx.start + 2000 - PA.jetzt()));
      }
      return { neu, stopp() { clearTimeout(warten); limite.stopp(); } };
    },
    dauer: () => (2 + EINGABE) * 1000 + 500,
    auswerten(ctx) {
      const wahr = ctx.daten.punkte.length, werte = {};
      const personen = ctx.spieler().map(s => { const l = ctx.live(s.id); return { id: s.id, wert: l ? Math.abs(l.n - wahr) : 9999, text: l ? String(l.n) : 'keine Schätzung' }; });
      ctx.teams.forEach(t => {
        const n = ctx.mitglieder(t).map(s => ctx.live(s.id)).filter(Boolean).map(l => l.n), m = Math.round(PA.schnitt(n) * 10) / 10;
        werte[t] = n.length ? { wert: Math.abs(m - wahr), text: 'im Schnitt ' + String(m).replace('.', ',') } : { wert: 9999, text: 'keine Schätzung' };
      });
      return { werte, besser: 'klein', personen, info: `Es waren ${wahr} Punkte.` };
    },
    testspieler(ctx, s) {
      if (!ctx.live(s.id) && ctx.vergangen > 5000) ctx.sendeFuer(s.id, { n: Math.round(ctx.daten.punkte.length * PA.zufall(0.6, 1.4)), fertig: true });
    },
  };

  // ---------- Schätzen ----------
  const LIMITE = 60;
  const frage = ctx => PA.SCHAETZFRAGEN[ctx.daten.nr];
  const wert = (f, n) => (f.einheit ? zahl(n) + ' ' + f.einheit : String(n));
  const alleDa = ctx => anwesend(ctx).every(t => vomTeam(ctx, t, 'n'));
  PA.spiele.schaetzen = {
    name: 'Schätzen', menue: true,
    regel: `Einigt euch als Team auf eine Antwort, eine Person gibt sie ein. Ihr habt ${LIMITE} Sekunden. Wer am nächsten liegt, gewinnt.`,
    vorrat: () => PA.SCHAETZFRAGEN.length,
    vorbereiten: ctx => ({ nr: ctx.nr[0] }),
    spielen(el, ctx) {
      const f = frage(ctx), limite = PA.zeitlimite(LIMITE, () => ctx.start + LIMITE * 1000);
      const inhalt = h('div.unten'), flaeche = h('div.brettspiel.scrollt', null, limite.el, h('p.frage', null, f.frage), inhalt);
      el.append(flaeche);
      let alt;
      function neu() {
        const s = vomTeam(ctx, ctx.ich.team, 'n'), k = [!!s, !!s && alleDa(ctx)].join();
        if (k === alt) return;
        alt = k;
        if (!s) inhalt.replaceChildren(h('p.spieltext', null, 'Sprecht euch leise ab, der erste Tipp zählt' + (f.einheit ? ' (' + f.einheit + ')' : '') + '.'),
          ziffern(7, n => ctx.sende({ n, zeit: Math.round(PA.jetzt()) })));
        else inhalt.replaceChildren(h('p.spieltext', null, 'Eure Antwort'), h('p.riesenwort', null, wert(f, s.n)),
          h('p.spieltext', null, alleDa(ctx) ? 'Richtig ist: ' + wert(f, f.antwort) : 'Die anderen überlegen noch.'));
      }
      neu();
      return { neu, stopp: limite.stopp };
    },
    dauer: () => LIMITE * 1000,
    fertig: alleDa,
    auswerten(ctx) {
      const f = frage(ctx), werte = {};
      ctx.teams.forEach(t => {
        const a = vomTeam(ctx, t, 'n');
        werte[t] = a ? { wert: Math.abs(a.n - f.antwort), text: wert(f, a.n) } : { wert: 1e12, text: 'keine Antwort' };
      });
      return { werte, besser: 'klein', info: `Richtig ist: ${wert(f, f.antwort)}.` };
    },
    testspieler(ctx, s) {
      if (ctx.vergangen < 2500 || ctx.mitglieder(s.team).some(m => !m.test) || vomTeam(ctx, s.team, 'n')) return;
      ctx.sendeFuer(s.id, { n: Math.max(1, Math.round(frage(ctx).antwort * PA.zufall(0.5, 1.6))), zeit: Math.round(PA.jetzt()) });
    },
  };
})();
