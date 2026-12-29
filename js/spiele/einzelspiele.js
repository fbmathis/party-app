// ANAGRAMM und SCHERE, STEIN, PAPIER: Eine Person pro Team spielt.
// Die andere sieht eine Kopie des Bildschirms und darf helfen.
(function () {
  const { h } = PA;
  // Zeile, die sagt, wer spielt
  const rolle = (ctx, ich) => h('p.rolle', null, ich ? 'Du spielst für ' + PA.TEAMS[ctx.ich.team].name
    : ctx.name(ctx.vertreter(ctx.ich.team)) + ' spielt, du darfst helfen');

  // ---------- Anagramm ----------
  const ZEIT = PA.ANAGRAMM_ZEIT * 1000, N = PA.ANAGRAMM_WOERTER;
  const anfang = ctx => ({ i: 0, seit: ctx.start });
  const zustand = (ctx, t) => ctx.live(ctx.vertreter(t)) || anfang(ctx);

  PA.spiele.anagramm = {
    name: 'Anagramm', einer: true, menue: true,
    regel: `Eine Person pro Team spielt, die andere darf helfen. Ihr seht vertauschte Buchstaben und vier Wörter, nur eines passt genau. ${N} Wörter hintereinander, pro Wort habt ihr ${PA.ANAGRAMM_ZEIT} Sekunden. Eine falsche Antwort, und ihr seid raus. Wer am weitesten kommt, gewinnt, bei Gleichstand das schnellere Team.`,
    vorrat: () => PA.ANAGRAMME.length, proRunde: N,
    vorbereiten(ctx) {
      return { woerter: ctx.nr.map(n => {
        const wahl = PA.ANAGRAMME[n], wort = wahl[0];
        let m; do m = PA.mischen([...wort]).join(''); while (wahl.includes(m) || m[0] === wort[0]);
        return { wort, gemischt: m, wahl: PA.mischen(wahl) };
      }) };
    },

    spielen(el, ctx) {
      const t = ctx.ich.team, aktiv = ctx.vertreter(t) === ctx.ich.id;
      let s = zustand(ctx, t), alt = '';
      const limite = PA.zeitlimite(PA.ANAGRAMM_ZEIT, () => s.fertig ? null : s.seit + ZEIT);
      const pips = Array.from({ length: N }, () => h('i')), inhalt = h('div.ana-inhalt');
      const andere = ctx.teams.filter(x => x !== t).map(x => ({ x, el: h('span', { stil: { background: PA.TEAMS[x].farbe } }) }));
      const flaeche = h('div.brettspiel.scrollt', { stil: { '--team': PA.TEAMS[t].farbe } }, rolle(ctx, aktiv), limite.el,
        h('div.pips', null, pips), inhalt, h('div.andere-teams', null, andere.map(a => a.el)));
      el.append(flaeche);

      function setzen(neuer) { s = neuer; ctx.sende(s); neu(); }
      function waehlen(wort) {
        if (!aktiv || s.fertig) return;
        const jetzt = Math.round(PA.jetzt());
        if (wort !== ctx.daten.woerter[s.i].wort) setzen({ ...s, falsch: wort, fertig: true });
        else setzen({ i: s.i + 1, seit: jetzt, zeit: jetzt, fertig: s.i + 1 === N });
      }
      function neu() {
        if (!aktiv) s = zustand(ctx, t);
        const alleFertig = ctx.teams.every(x => zustand(ctx, x).fertig || !ctx.offen(ctx.vertreter(x)));
        pips.forEach((p, i) => p.classList.toggle('voll', i < s.i));
        andere.forEach(a => { const z = zustand(ctx, a.x); a.el.textContent = z.i + (z.fertig && z.i < N ? ' raus' : ''); });
        const k = [s.i, s.fertig, alleFertig].join();
        if (k === alt) return;
        alt = k;
        limite.el.hidden = !!s.fertig;
        if (s.fertig) {
          inhalt.replaceChildren(
            h('p.riesenwort', null, s.i === N ? 'Alle richtig!' : s.i + ' von ' + N),
            h('p.spieltext', null, s.i === N ? 'In ' + PA.sekunden(s.zeit - ctx.start) : s.falsch ? `${s.falsch} war falsch, ihr seid raus.` : 'Die Zeit ist um, ihr seid raus.'),
            h('p.spieltext', null, alleFertig ? 'Richtig waren: ' + ctx.daten.woerter.map(w => w.wort).join(', ') : 'Die anderen spielen noch.'));
          return;
        }
        const w = ctx.daten.woerter[s.i];
        inhalt.replaceChildren(h('div.buchstaben', null, [...w.gemischt].map(b => h('span', null, b))),
          h('div.ana-wahl', null, w.wahl.map(x => h('button', { type: 'button', disabled: !aktiv, onpointerdown: e => { e.preventDefault(); waehlen(x); } }, x))));
      }
      neu();
      const uhr = aktiv && setInterval(() => { if (!s.fertig && PA.jetzt() > s.seit + ZEIT) setzen({ ...s, fertig: true }); }, 100);
      return { neu, stopp() { clearInterval(uhr); limite.stopp(); } };
    },

    dauer: () => N * ZEIT + 3000,
    auswerten(ctx) {
      const werte = {};
      ctx.teams.forEach(t => {
        const s = zustand(ctx, t);
        werte[t] = { wert: s.i ? s.i * 1e6 - (s.zeit - ctx.start) : 0, text: `${s.i} von ${N}` + (s.i ? ' in ' + PA.sekunden(s.zeit - ctx.start) : '') };
      });
      return { werte, besser: 'gross', info: 'Die Wörter: ' + ctx.daten.woerter.map(w => w.wort).join(', ') };
    },
    testspieler(ctx, sp) {
      const s = ctx.live(sp.id) || anfang(ctx), jetzt = Math.round(PA.jetzt());
      if (s.fertig || jetzt - s.seit < 2500 || Math.random() > 0.03) return;
      const { runde, ...rest } = s, w = ctx.daten.woerter[s.i];
      ctx.sendeFuer(sp.id, Math.random() < 0.8 ? { i: s.i + 1, seit: jetzt, zeit: jetzt, fertig: s.i + 1 === N }
        : { ...rest, falsch: w.wahl.find(x => x !== w.wort), fertig: true });
    },
  };

  // ---------- Schere, Stein, Papier ----------
  const ZEICHEN = [['Schere', '✌️'], ['Stein', '✊'], ['Papier', '✋']];
  const SAETZE = ['Schere schneidet Papier', 'Stein schlägt Schere', 'Papier wickelt Stein ein'];   // nach dem Sieger
  const schlaegt = (a, b) => (a === 0 && b === 2) || (a === 1 && b === 0) || (a === 2 && b === 1);
  const WAHLZEIT = PA.SCHERE_ZEIT * 1000, AUFDECKEN = 3000;

  PA.spiele.schere = {
    name: 'Schere, Stein, Papier', einer: true, menue: true,
    regel: `Eine Person pro Team spielt gegen alle anderen. Ihr habt jedes Mal ${PA.SCHERE_ZEIT} Sekunden zum Wählen. Kommen genau zwei Zeichen vor, scheiden alle aus, die das schwächere haben. Sonst wird wiederholt, bis ein Team übrig ist. Wer nichts wählt, behält sein letztes Zeichen.`,
    // Der Ablauf (stand) wird von der Leitung geführt, alle anderen lesen ihn nur
    vorbereiten: (ctx, start) => ({ stand: { k: 0, bis: start + WAHLZEIT, drin: ctx.teams, raus: { x: 0 } } }),

    takt(ctx) {
      const s = ctx.daten.stand, jetzt = Math.round(PA.jetzt());
      if (!s.zuege) {
        const wahl = t => { const l = ctx.live(ctx.vertreter(t)); return l && l.k === s.k ? l.z : null; };
        if (!s.drin.every(t => wahl(t) != null) && jetzt < s.bis + 350) return;
        const zuege = {}, raus = { ...s.raus };
        s.drin.forEach(t => { zuege[t] = wahl(t) ?? (s.letzte || {})[t] ?? Math.floor(Math.random() * 3); });
        const sorten = [...new Set(Object.values(zuege))];
        let drin = s.drin, sieger = -1;
        if (sorten.length === 2) {
          sieger = schlaegt(sorten[0], sorten[1]) ? sorten[0] : sorten[1];
          drin = s.drin.filter(t => zuege[t] === sieger);
          s.drin.filter(t => zuege[t] !== sieger).forEach(t => { raus[t] = s.k + 1; });
        }
        ctx.schreibe('stand', { ...s, zuege, letzte: { ...(s.letzte || {}), ...zuege }, drin, raus, sieger, aufgedeckt: jetzt });
      } else if (s.drin.length > 1 && jetzt > s.aufgedeckt + AUFDECKEN) {
        const { zuege, sieger, aufgedeckt, ...rest } = s;
        ctx.schreibe('stand', { ...rest, k: s.k + 1, bis: jetzt + WAHLZEIT });
      }
    },

    spielen(el, ctx) {
      const t = ctx.ich.team, aktiv = ctx.vertreter(t) === ctx.ich.id;
      let k = -1, meine = null;
      const stand = () => ctx.daten.stand;
      const limite = PA.zeitlimite(PA.SCHERE_ZEIT, () => stand().zuege ? null : stand().bis);
      const zeilen = ctx.teams.map(x => ({ x, hand: h('span.hand') }));
      zeilen.forEach(z => { z.el = h('li', { stil: { background: PA.TEAMS[z.x].farbe } }, h('span', null, h('b', null, PA.TEAMS[z.x].name), ' ' + ctx.name(ctx.vertreter(z.x))), z.hand); });
      const text = h('p.spieltext');
      const knoepfe = ZEICHEN.map(([name, bild], z) => h('button', { type: 'button', disabled: !aktiv, onpointerdown: e => { e.preventDefault(); waehlen(z); } }, h('span', null, bild), name));
      el.append(h('div.brettspiel.scrollt', { stil: { '--team': PA.TEAMS[t].farbe } }, rolle(ctx, aktiv), limite.el, h('ul.haende', null, zeilen.map(z => z.el)), text, h('div.zeichenwahl', null, knoepfe)));

      function waehlen(z) {
        const s = stand();
        if (!aktiv || s.zuege || !s.drin.includes(t)) return;
        meine = z; ctx.sende({ k: s.k, z }); neu();
      }
      function neu() {
        const s = stand(), drin = s.drin.includes(t);
        if (s.k !== k) { k = s.k; meine = (s.letzte || {})[t] ?? null; }
        const l = ctx.live(ctx.vertreter(t));
        if (l && l.k === s.k && !aktiv) meine = l.z;
        zeilen.forEach(z => {
          const da = s.drin.includes(z.x) || (s.zuege && s.zuege[z.x] != null), lz = ctx.live(ctx.vertreter(z.x));
          z.el.classList.toggle('raus', !s.drin.includes(z.x));
          z.hand.textContent = !da ? 'raus' : s.zuege ? ZEICHEN[s.zuege[z.x]][1] : lz && lz.k === s.k ? 'bereit' : '…';
        });
        const jetzige = s.zuege && s.zuege[t] != null ? s.zuege[t] : meine;
        knoepfe.forEach((b, z) => { b.setAttribute('aria-pressed', String(jetzige === z)); b.disabled = !aktiv || !drin || !!s.zuege; });
        const sieger = s.drin.length === 1 ? s.drin[0] : null;
        text.textContent = s.zuege
          ? (s.sieger >= 0 ? SAETZE[s.sieger] + (sieger != null ? `, ${PA.TEAMS[sieger].name} gewinnt!` : '!') : new Set(Object.values(s.zuege).filter(z => z != null)).size === 1 ? 'Alle gleich, nochmals!' : 'Alle drei Zeichen, nochmals!')
          : !drin ? 'Ihr seid raus, die anderen spielen weiter.' : 'Wählt!';
      }
      neu();
      return { neu, stopp: limite.stopp };
    },

    dauer: () => 300000,
    fertig: ctx => ctx.daten.stand.drin.length === 1 && PA.jetzt() > ctx.daten.stand.aufgedeckt + 1000,
    auswerten(ctx) {
      const { raus } = ctx.daten.stand, werte = {};
      ctx.teams.forEach(t => { werte[t] = raus[t] ? { wert: raus[t], text: `raus in Durchgang ${raus[t]}` } : { wert: 9999, text: 'bis zum Schluss dabei' }; });
      return { werte, besser: 'gross' };
    },
    testspieler(ctx, s) {
      const st = ctx.daten.stand, l = ctx.live(s.id);
      if (st.zuege || !st.drin.includes(s.team) || (l && l.k === st.k)) return;
      if (PA.jetzt() > st.bis - PA.zufall(1500, 4000)) ctx.sendeFuer(s.id, { k: st.k, z: Math.floor(Math.random() * 3) });
    },
  };
})();
