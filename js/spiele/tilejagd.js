// TILE-JAGD: 2 gegen 2 als Stafette. Immer eines von 12 Tiles leuchtet.
// Zuerst trifft die eine Person ihre Hälfte, dann übernimmt die andere.
(function () {
  const { h } = PA;

  // Wie viele Tiles muss Person i treffen?
  function anteil(ctx, t, i) {
    const m = ctx.daten.reihenfolge[t].length, total = ctx.daten.folge.length;
    return Math.floor(total * (i + 1) / m) - Math.floor(total * i / m);
  }
  const treffer = (ctx, id) => (ctx.live(id) || {}).n || 0;
  const stand = (ctx, t) => ctx.daten.reihenfolge[t].reduce((s, id) => s + treffer(ctx, id), 0);
  // Wer ist dran? -1 heisst fertig.
  const dran = (ctx, t) => ctx.daten.reihenfolge[t].findIndex((id, i) => treffer(ctx, id) < anteil(ctx, t, i));

  function balken(ctx, t) {
    const punkte = ctx.daten.folge.map(() => h('i'));
    const wer = h('p.bahn-wer');
    const el = h('div.bahn', { stil: { background: PA.TEAMS[t].farbe } },
      h('p.bahn-name', null, PA.TEAMS[t].name), h('div.bahn-punkte', null, punkte), wer);
    return {
      el,
      zeige() {
        const s = stand(ctx, t), d = dran(ctx, t);
        punkte.forEach((p, i) => p.classList.toggle('voll', i < s));
        wer.textContent = d < 0 ? 'Im Ziel!' : ctx.name(ctx.daten.reihenfolge[t][d]) + ' ist dran';
      },
    };
  }

  PA.spiele.tilejagd = {
    name: 'Tile-Jagd', art: 'duell',
    regel: 'Ein Tile leuchtet auf, tippe es an, dann leuchtet das nächste. Daneben getippt kostet 1 Sekunde. Es ist eine Stafette: Zuerst spielt die eine Person, dann die andere.',

    vorbereiten(ctx) {
      const folge = [];
      while (folge.length < PA.TILES_PRO_TEAM) {
        const n = Math.floor(Math.random() * 12);
        if (n !== folge[folge.length - 1]) folge.push(n);
      }
      const reihenfolge = {};
      ctx.duell.forEach(t => { reihenfolge[t] = PA.mischen(ctx.mitglieder(t).map(s => s.id)); });
      return { folge, reihenfolge };
    },

    spielen(el, ctx) {
      const wir = ctx.ich.team, die = ctx.duell.find(t => t !== wir);
      const platz = ctx.daten.reihenfolge[wir].indexOf(ctx.ich.id);
      if (platz < 0) return this.zuschauen(el, ctx);
      let vorher = 0;
      for (let i = 0; i < platz; i++) vorher += anteil(ctx, wir, i);
      const ziel = anteil(ctx, wir, platz);
      let n = treffer(ctx, ctx.ich.id), gesperrt = false, ende = false, sperre;

      const gegner = balken(ctx, die), eigene = balken(ctx, wir);
      const hinweis = h('p.tile-hinweis');
      const tiles = Array.from({ length: 12 }, (_, i) => h('button.tile', {
        type: 'button', 'aria-label': 'Tile ' + (i + 1), onpointerdown: e => { e.preventDefault(); tippen(i); },
      }));
      const brett = h('div.tiles', null, tiles);
      const flaeche = h('div.tilejagd', { stil: { '--team': PA.TEAMS[wir].farbe } }, gegner.el, eigene.el, hinweis, brett);
      el.append(flaeche);

      function tippen(i) {
        if (gesperrt || ende || dran(ctx, wir) !== platz) return;
        if (i !== ctx.daten.folge[vorher + n]) {
          gesperrt = true; neu();
          sperre = setTimeout(() => { gesperrt = false; neu(); }, PA.TILE_STRAFE);
          return;
        }
        n++;
        ctx.sende({ n, zeit: Math.round(PA.jetzt()) });
        neu();
      }
      function neu() {
        gegner.zeige(); eigene.zeige();
        const d = dran(ctx, wir), ich = d === platz && n < ziel;
        ende = n >= ziel;
        flaeche.classList.toggle('aktiv', ich);
        flaeche.classList.toggle('gesperrt', gesperrt);
        tiles.forEach((el, i) => el.classList.toggle('an', ich && !gesperrt && i === ctx.daten.folge[vorher + n]));
        hinweis.textContent = gesperrt ? 'Daneben! 1 Sekunde Pause'
          : ich ? 'Noch ' + (ziel - n)
          : ende ? (d < 0 ? 'Geschafft!' : 'Geschafft, jetzt ist ' + ctx.name(ctx.daten.reihenfolge[wir][d]) + ' dran')
          : 'Mach dich bereit, du übernimmst nach ' + ctx.name(ctx.daten.reihenfolge[wir][platz - 1]);
      }
      neu();
      return { neu, stopp: () => clearTimeout(sperre) };
    },

    zuschauen(el, ctx) {
      const b = ctx.duell.map(t => balken(ctx, t));
      el.append(h('div.bahnen', null, b.map(x => x.el)));
      const neu = () => b.forEach(x => x.zeige());
      neu();
      return { neu };
    },

    dauer: () => 90000,
    // Sobald ein Team im Ziel ist, noch kurz warten: Vielleicht war das andere gleich schnell.
    fertig(ctx) {
      const zeiten = ctx.duell.map(t => zielzeit(ctx, t)).filter(Boolean);
      return zeiten.length === 2 || (zeiten.length === 1 && PA.jetzt() > zeiten[0] + 700);
    },

    auswerten(ctx) {
      const [a, b] = ctx.duell, za = zielzeit(ctx, a), zb = zielzeit(ctx, b), sa = stand(ctx, a), sb = stand(ctx, b);
      const text = (z, s) => z ? 'Im Ziel nach ' + PA.sekunden(z - ctx.start) : s + ' von ' + ctx.daten.folge.length + ' Tiles';
      let sieger = null;
      if (za && zb) sieger = za === zb ? null : za < zb ? a : b;
      else if (sa !== sb) sieger = sa > sb ? a : b;
      return { sieger, texte: { [a]: text(za, sa), [b]: text(zb, sb) } };
    },

    testspieler(ctx, s) {
      const i = ctx.daten.reihenfolge[s.team].indexOf(s.id);
      if (dran(ctx, s.team) !== i) return;
      const l = ctx.live(s.id) || { n: 0, zeit: ctx.start };
      if (PA.jetzt() - l.zeit > PA.zufall(450, 900)) ctx.sendeFuer(s.id, { n: l.n + 1, zeit: Math.round(PA.jetzt()) });
    },
  };

  // Zeitpunkt des letzten Treffers, falls das Team fertig ist
  function zielzeit(ctx, t) {
    if (dran(ctx, t) >= 0) return null;
    return Math.max(...ctx.daten.reihenfolge[t].map(id => (ctx.live(id) || {}).zeit || 0));
  }
})();
