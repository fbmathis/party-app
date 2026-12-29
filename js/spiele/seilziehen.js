// SEILZIEHEN: 2 gegen 2. Die Farbfläche ist das Seil: Wer schneller tippt,
// drückt die Grenze zum Gegner hinüber.
(function () {
  const { h } = PA;

  function stand(ctx, t) {
    return PA.schnitt(ctx.mitglieder(t).map(s => (ctx.live(s.id) || {}).n || 0));
  }
  // oben/unten: Teamnummern, unten ist bei Mitspielern immer das eigene Team
  function feld(el, ctx, oben, unten) {
    const zahlO = h('b.seil-zahl', null, '0'), zahlU = h('b.seil-zahl', null, '0');
    const decke = h('div.seil-decke', { stil: { background: PA.TEAMS[oben].farbe } });
    const strich = h('div.seil-strich');
    const flaeche = h('div.seil', { stil: { background: PA.TEAMS[unten].farbe } },
      decke, strich,
      h('div.seil-info.oben', null, h('span', null, PA.TEAMS[oben].name), zahlO),
      h('div.seil-info.unten', null, zahlU, h('span', null, PA.TEAMS[unten].name)));
    el.append(flaeche);
    return {
      flaeche,
      zeige(o, u) {
        zahlO.textContent = Math.round(o); zahlU.textContent = Math.round(u);
        const anteil = Math.min(0.9, Math.max(0.1, 0.5 + (o - u) / 50));
        decke.style.transform = `scaleY(${anteil})`;
        strich.style.transform = `translateY(${anteil * 100}%)`;
      },
    };
  }
  function restzeit(ctx) {
    const el = h('div.restzeit');
    const uhr = setInterval(() => {
      const rest = Math.ceil((ctx.start + ctx.daten.dauer - PA.jetzt()) / 1000);
      el.textContent = Math.max(0, Math.min(rest, ctx.daten.dauer / 1000));
    }, 100);
    return { el, stopp: () => clearInterval(uhr) };
  }

  PA.spiele.seilziehen = {
    name: 'Seilziehen', art: 'duell',
    regel: 'Tippt so schnell ihr könnt auf den Bildschirm, alle Finger sind erlaubt. Eure Tipps zählen zusammen und schieben die Grenze zum Gegner.',
    vorbereiten: () => ({ dauer: PA.SEILZIEHEN_SEKUNDEN * 1000 }),

    spielen(el, ctx) {
      const wir = ctx.ich.team, die = ctx.duell.find(t => t !== wir);
      const f = feld(el, ctx, die, wir), uhr = restzeit(ctx);
      f.flaeche.append(uhr.el);
      let n = (ctx.live(ctx.ich.id) || {}).n || 0, gesendet = -1, ende = false;   // nach dem Neuladen weiterzählen
      f.flaeche.addEventListener('pointerdown', e => {
        e.preventDefault();
        if (!ende && PA.jetzt() < ctx.start + ctx.daten.dauer) { n++; zeige(); }
      });
      const takt = setInterval(() => {
        if (ende) return;
        if (PA.jetzt() >= ctx.start + ctx.daten.dauer) { ende = true; ctx.sende({ n, fertig: true }); }
        else if (n !== gesendet) { gesendet = n; ctx.sende({ n }); }
      }, 150);
      function zeige() {
        const andere = ctx.mitglieder(wir).filter(s => s.id !== ctx.ich.id).map(s => (ctx.live(s.id) || {}).n || 0);
        f.zeige(stand(ctx, die), PA.schnitt([n, ...andere]));
      }
      zeige();
      return { neu: zeige, stopp() { clearInterval(takt); uhr.stopp(); } };
    },

    zuschauen(el, ctx) {
      const [a, b] = ctx.duell, f = feld(el, ctx, a, b), uhr = restzeit(ctx);
      f.flaeche.append(uhr.el);
      const neu = () => f.zeige(stand(ctx, a), stand(ctx, b));
      neu();
      return { neu, stopp: uhr.stopp };
    },

    dauer: daten => daten.dauer + 2500,

    auswerten(ctx) {
      const [a, b] = ctx.duell, sa = stand(ctx, a), sb = stand(ctx, b);
      const text = s => String(Math.round(s * 10) / 10).replace('.', ',') + ' Tipps pro Person';
      return { sieger: sa === sb ? null : sa > sb ? a : b, texte: { [a]: text(sa), [b]: text(sb) } };
    },

    testspieler(ctx, s) {
      const l = ctx.live(s.id) || { n: 0 };
      if (l.fertig || ctx.vergangen < 0) return;
      const ende = ctx.vergangen >= ctx.daten.dauer;
      ctx.sendeFuer(s.id, { n: l.n + (ende ? 0 : (Math.random() < 0.3 ? 1 : 0)), ...(ende ? { fertig: true } : {}) });
    },
  };
})();
