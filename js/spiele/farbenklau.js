// FARBENKLAU: Alle sehen dasselbe Feld. Antippen färbt ein Kästchen in der eigenen Farbe,
// jeder kann es wieder wegnehmen. Am Schluss zählt, wer am meisten hat.
(function () {
  const { h } = PA, SPALTEN = 8, ANZAHL = 96;
  const dauer = () => PA.FARBENKLAU_ZEIT * 1000;
  const feld = () => (PA.app.raum.live || {}).feld || {};
  const zaehle = t => { const f = feld(); let n = 0; for (let i = 0; i < ANZAHL; i++) if (f[i] === t) n++; return n; };

  PA.spiele.farbenklau = {
    name: 'Farbenklau',
    regel: `Alle Teams spielen auf demselben Feld, ihr tippt beide gleichzeitig. Tippst du ein Kästchen an, bekommt es eure Farbe. Das geht auch bei Kästchen, die schon den anderen gehören. Nach ${PA.FARBENKLAU_ZEIT} Sekunden gewinnt das Team mit den meisten.`,
    vorbereiten: () => ({}),
    spielen(el, ctx) {
      const wir = ctx.ich.team, limite = PA.zeitlimite(PA.FARBENKLAU_ZEIT, () => ctx.start + dauer());
      const offen = () => PA.jetzt() < ctx.start + dauer();
      const stand = ctx.teams.map(t => ({ t, el: h('span', { stil: { background: PA.TEAMS[t].farbe } }) }));
      const kaestchen = Array.from({ length: ANZAHL }, (_, i) => h('button', { type: 'button', 'aria-label': 'Kästchen ' + (i + 1), onpointerdown: e => {
        e.preventDefault();
        if (offen() && feld()[i] !== wir) PA.leitung.setze('live/feld/' + i, wir);
      } }));
      const brett = h('div.klaufeld', { stil: { 'grid-template-columns': `repeat(${SPALTEN}, 1fr)` } }, kaestchen), text = h('p.spieltext', { hidden: true });
      el.append(h('div.brettspiel.klau', null, limite.el, h('div.klaustand', null, stand.map(s => s.el)), brett, text));
      function neu() {
        const f = feld();
        kaestchen.forEach((k, i) => { k.style.background = f[i] != null ? PA.TEAMS[f[i]].farbe : ''; });
        stand.forEach(s => { const n = zaehle(s.t); s.el.textContent = n; s.el.style.flexGrow = n + 4; s.el.classList.toggle('wir', s.t === wir); });
        if (!offen()) { text.hidden = false; text.textContent = `Zeit um! Ihr habt ${zaehle(wir)} Kästchen.`; brett.classList.add('vorbei-feld'); }
      }
      neu();
      const uhr = setInterval(neu, 250);
      return { neu, stopp() { clearInterval(uhr); limite.stopp(); } };
    },
    dauer: () => dauer() + 400,                   // kurz auf die letzten Tipps warten
    fertig: () => false,
    auswerten(ctx) {
      const werte = {};
      ctx.teams.forEach(t => { const n = zaehle(t); werte[t] = { wert: n, text: n + ' Kästchen' }; });
      return { werte, besser: 'gross' };
    },
    testspieler(ctx, s) {
      if (ctx.vergangen > dauer() || Math.random() > 0.12) return;
      const i = Math.floor(Math.random() * ANZAHL);
      if (feld()[i] !== s.team) PA.leitung.setze('live/feld/' + i, s.team);
    },
  };
})();
