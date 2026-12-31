// TILE-JAGD: Alle Teams gleichzeitig, als Stafette. Immer eines der Tiles leuchtet.
// Zuerst trifft die eine Person ihre Hälfte, dann übernimmt die andere.
(function () {
  const { h } = PA, LIMITE = 90;
  // Wie viele Tiles muss Person i treffen?
  function anteil(ctx, t, i) {
    const m = ctx.daten.reihenfolge[t].length, total = ctx.daten.folge.length;
    return Math.floor(total * (i + 1) / m) - Math.floor(total * i / m);
  }
  const treffer = (ctx, id) => (ctx.live(id) || {}).n || 0;
  const reihe = (ctx, t) => ctx.daten.reihenfolge[t] || [];
  const stand = (ctx, t) => reihe(ctx, t).reduce((s, id) => s + treffer(ctx, id), 0);
  // Wer ist dran? -1 heisst fertig.
  const dran = (ctx, t) => reihe(ctx, t).findIndex((id, i) => treffer(ctx, id) < anteil(ctx, t, i));
  const zielzeit = (ctx, t) => dran(ctx, t) >= 0 ? null : Math.max(...reihe(ctx, t).map(id => (ctx.live(id) || {}).zeit || 0));

  // Balken mit dem Stand aller Teams, das eigene zuoberst (auch für die Zahlenjagd)
  PA.standbalken = function (ctx, eigenes, stand, total) {
    const teams = [eigenes, ...ctx.teams.filter(t => t !== eigenes)];
    const zeilen = teams.map(t => ({ t, i: h('i', { stil: { background: PA.TEAMS[t].farbe } }) }));
    const el = h('div.standbalken', null, zeilen.map(z => h('span', null, z.i)));
    return { el, zeige: () => zeilen.forEach(z => { z.i.style.transform = `scaleX(${Math.min(1, stand(z.t) / total)})`; }) };
  };

  PA.spiele.tilejagd = {
    name: 'Tile-Jagd',
    regel: `Tippe immer auf das Feld, das leuchtet. Daneben getippt kostet 1 Sekunde. Ihr braucht zusammen ${PA.TILES_TREFFER} Treffer: Zuerst trifft eine Person die Hälfte, dann die andere den Rest. Wer beginnt, steht auf dem Bildschirm. Das schnellste Team gewinnt.`,

    vorbereiten(ctx) {
      const folge = [], reihenfolge = {};
      while (folge.length < PA.TILES_TREFFER) {
        const n = Math.floor(Math.random() * PA.TILES_FELDER);
        if (n !== folge[folge.length - 1]) folge.push(n);
      }
      ctx.teams.forEach(t => { reihenfolge[t] = PA.mischen(ctx.mitglieder(t).map(s => s.id)); });
      return { folge, reihenfolge };
    },

    spielen(el, ctx) {
      const wir = ctx.ich.team, platz = reihe(ctx, wir).indexOf(ctx.ich.id);
      if (platz < 0) return null;
      let vorher = 0;
      for (let i = 0; i < platz; i++) vorher += anteil(ctx, wir, i);
      const ziel = anteil(ctx, wir, platz);
      let n = treffer(ctx, ctx.ich.id), gesperrt = false, sperre;
      const alle = PA.standbalken(ctx, wir, t => stand(ctx, t), PA.TILES_TREFFER), limite = PA.zeitlimite(LIMITE, () => ctx.start + LIMITE * 1000);
      const hinweis = h('p.tile-hinweis');
      const tiles = Array.from({ length: PA.TILES_FELDER }, (_, i) => h('button.tile', {
        type: 'button', 'aria-label': 'Tile ' + (i + 1), onpointerdown: e => { e.preventDefault(); tippen(i); },
      }));
      const flaeche = h('div.tilejagd', { stil: { '--team': PA.TEAMS[wir].farbe } }, limite.el, alle.el, hinweis, h('div.tiles', null, tiles));
      el.append(flaeche);

      function tippen(i) {
        if (gesperrt || n >= ziel || dran(ctx, wir) !== platz) return;
        if (i !== ctx.daten.folge[vorher + n]) {
          gesperrt = true; neu();
          sperre = setTimeout(() => { gesperrt = false; neu(); }, PA.STRAFE);
          return;
        }
        n++;
        ctx.sende({ n, zeit: Math.round(PA.jetzt()) });
        neu();
      }
      function neu() {
        alle.zeige();
        const d = dran(ctx, wir), ich = d === platz && n < ziel, z = zielzeit(ctx, wir);
        flaeche.classList.toggle('aktiv', ich);
        flaeche.classList.toggle('gesperrt', gesperrt);
        tiles.forEach((el, i) => el.classList.toggle('an', ich && !gesperrt && i === ctx.daten.folge[vorher + n]));
        hinweis.textContent = gesperrt ? 'Daneben! 1 Sekunde Pause'
          : ich ? 'Noch ' + (ziel - n)
          : z ? 'Im Ziel nach ' + PA.sekunden(z - ctx.start)
          : n >= ziel ? 'Geschafft, jetzt ist ' + ctx.name(reihe(ctx, wir)[Math.max(d, 0)]) + ' dran'
          : `Mach dich bereit! ${ctx.name(reihe(ctx, wir)[d])} braucht noch ${anteil(ctx, wir, d) - treffer(ctx, reihe(ctx, wir)[d])}`;
      }
      neu();
      return { neu, stopp() { clearTimeout(sperre); limite.stopp(); } };
    },

    dauer: () => LIMITE * 1000,
    fertig: ctx => PA.leitung.rennenVorbei(ctx, zielzeit),
    auswerten: ctx => PA.leitung.rennwertung(ctx, zielzeit, stand, s => s + ' von ' + PA.TILES_TREFFER),
    testspieler(ctx, s) {
      if (dran(ctx, s.team) !== reihe(ctx, s.team).indexOf(s.id)) return;
      const l = ctx.live(s.id) || { n: 0, zeit: 0 }, letzte = Math.max(ctx.start, ...reihe(ctx, s.team).map(id => (ctx.live(id) || {}).zeit || 0));
      if (PA.jetzt() - letzte > PA.zufall(550, 1500)) ctx.sendeFuer(s.id, { n: l.n + 1, zeit: Math.round(PA.jetzt()) });
    },
  };
})();
