// DOPPELGÄNGER: Beide Partner haben eine Karte mit Monstern, genau eines kommt auf beiden vor.
// Sie finden es nur durch Reden und müssen beide dasselbe antippen.
(function () {
  const { h } = PA, { echte } = PA.zuzweit;
  const MONSTER = 5, RICHTIG = 900, FALSCH = PA.DOPPELGAENGER_PAUSE * 1000, DAUER = PA.DOPPELGAENGER_ZEIT * 1000;

  // ---------- Monster ----------
  // Ein Monster ist eine Folge von sechs Ziffern: Farbe, Körper, Augen, Beine, Kopf, Mund.
  const DUNKEL = '#1B1F4B', strich = (d, w = 4, f = 'none', s = DUNKEL) => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const kreis = (x, y, r, f = DUNKEL, s = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${s ? ` stroke="${DUNKEL}" stroke-width="${s}"` : ''}/>`;
  const auge = (x, y, r) => kreis(x, y, r, '#fff', 2.5) + kreis(x, y + r * 0.15, r * 0.48);
  const zacken = Array.from({ length: 24 }, (_, i) => { const w = i * Math.PI / 12, r = i % 2 ? 25 : 34; return (50 + r * Math.sin(w)).toFixed(1) + ' ' + (57 - r * 0.94 * Math.cos(w)).toFixed(1); }).join('L');
  const FARBEN = ['#FF6A5E', '#FFC42E', '#3CCB7F', '#5B9BFF', '#A97BFF', '#FF94CB'];
  const TEILE = [
    FARBEN,
    [                                              // Körper: rund, eckig, Glocke, flach, stachlig
      'M50 29a28 28 0 1 1 0 56a28 28 0 1 1 0-56Z',
      'M31 30H69a7 7 0 0 1 7 7V77a7 7 0 0 1-7 7H31a7 7 0 0 1-7-7V37a7 7 0 0 1 7-7Z',
      'M43 29H57Q64 29 66 36L82 78Q84 84 77 84H23Q16 84 18 78L34 36Q36 29 43 29Z',
      'M50 35a41 24 0 1 1 0 48a41 24 0 1 1 0-48Z',
      'M' + zacken + 'Z'],
    [                                              // Augen: eines, zwei, drei, Brille
      auge(50, 51, 10), auge(41, 51, 7) + auge(59, 51, 7), auge(36.5, 53, 5.6) + auge(50, 47, 5.6) + auge(63.5, 53, 5.6),
      strich('M31 45H48V53Q48 58 39.5 58Q31 58 31 53ZM52 45H69V53Q69 58 60.5 58Q52 58 52 53ZM48 47H52', 2.5, DUNKEL) + strich('M35 49L38 52M56 49L59 52', 2, 'none', '#fff')],
    [                                              // Beine: zwei, vier, Räder, Sprungfeder
      strich('M40 78V103H33M60 78V103H67', 5), strich('M31 76V103M43.5 80V103M56.5 80V103M69 76V103', 5),
      kreis(34, 94, 10, '#fff', 4) + kreis(34, 94, 3) + kreis(66, 94, 10, '#fff', 4) + kreis(66, 94, 3),
      strich('M50 82L38 87L62 91L38 95L62 99L50 103M36 105H64', 4)],
    [                                              // Kopf: Hörner, Hasenohren, Antennen, Hut
      strich('M30 42Q20 27 27 12Q32 25 45 34ZM70 42Q80 27 73 12Q68 25 55 34Z', 3, '#fff'),
      null,
      strich('M42 40Q40 24 31 15M58 40Q60 24 69 15', 3.5) + kreis(30, 13, 5.5, '#fff', 3) + kreis(70, 13, 5.5, '#fff', 3),
      null],
    [                                              // Mund: Lachen, Zunge, Vampirzähne
      strich('M39 66Q50 80 61 66Z', 2.5, '#fff'),
      strich('M40 67H60', 3) + strich('M47 67V74a4.5 4.5 0 0 0 9 0V67Z', 2.5, '#FF4B6E'),
      strich('M38 66Q50 72 62 66', 3) + strich('M42 68L44.5 76L47.5 69.5ZM52.5 69.5L55.5 76L58 68Z', 2, '#fff')],
  ];
  const ohren = f => strich('M43 42Q28 30 31 9Q34 3 39 8Q47 20 47 40ZM57 42Q72 30 69 9Q66 3 61 8Q53 20 53 40Z', 3, f), HUT = strich('M31 33H69M38 33L40 9H60L62 33Z', 4, DUNKEL) + strich('M39.5 26H60.5', 4, 'none', '#fff');
  const ANZAHL = TEILE.map(t => t.length);
  function bild(m) {
    const [f, k, a, b, o, z] = [...m].map(Number), farbe = FARBEN[f];
    return `<svg viewBox="5 0 90 110" aria-hidden="true">${TEILE[3][b]}${o === 1 ? ohren(farbe) : o === 3 ? '' : TEILE[4][o]}${strich(TEILE[1][k], 3.5, farbe)}${o === 3 ? HUT : ''}${TEILE[2][a]}${TEILE[5][z]}</svg>`;
  }
  const zeichnen = m => { const el = h('span.monster'); el.innerHTML = bild(m); return el; };

  // ---------- Karten ----------
  // Alle Handys rechnen die Karten eines Teams aus derselben Zahl aus, übertragen wird nur diese Zahl.
  function wuerfel(saat) { let a = saat >>> 0; return n => { a = a + 0x6D2B79F5 | 0; let z = Math.imul(a ^ a >>> 15, 1 | a); z = z + Math.imul(z ^ z >>> 7, 61 | z) ^ z; return Math.floor(((z ^ z >>> 14) >>> 0) / 4294967296 * n); }; }
  // Fast jedes Monster hat auf der anderen Karte einen Zwilling in derselben Farbe, der sich in wenigen Merkmalen
  // unterscheidet. Mit der Zeit gibt es weniger Farben und kleinere Unterschiede.
  const stufe = k => k < 2 ? { farben: 5, anders: 3 } : k < 4 ? { farben: 4, anders: 2 } : k < 7 ? { farben: 3, anders: 2 } : { farben: 3, anders: 1 };
  function karte(saat, k) {
    const w = wuerfel(Math.imul(saat, 31) + k * 7919), { farben, anders } = stufe(k);
    const mischen = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = w(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; };
    const palette = mischen([0, 1, 2, 3, 4, 5]).slice(0, farben), da = new Set();
    const neu = (bauen) => { let m; do m = bauen().join(''); while (da.has(m)); da.add(m); return m; };
    const gemeinsam = neu(() => [palette[0], ...ANZAHL.slice(1).map(w)]), a = [gemeinsam], b = [gemeinsam];
    for (let i = 1; i < MONSTER; i++) {
      const eines = neu(() => [palette[i % farben], ...ANZAHL.slice(1).map(w)]);
      a.push(eines);
      b.push(neu(() => { const m = [...eines].map(Number); mischen([1, 2, 3, 4, 5]).slice(0, anders).forEach(t => { m[t] = (m[t] + 1 + w(ANZAHL[t] - 1)) % ANZAHL[t]; }); return m; }));
    }
    return { gemeinsam, seiten: [mischen(a), mischen(b)] };
  }
  PA.doppelgaenger = { karte, bild, ANZAHL };      // zum Testen

  // ---------- Stand ----------
  // k: aktuelle Karte, n: Punkte, los: ab wann sie gilt, e: was bei der letzten herauskam, w: [Karte, mein Monster].
  // Ein Handy pro Team prüft und schreibt den Stand in seinen eigenen Eintrag. Es gilt immer der neuste.
  const paar = (ctx, t) => { const e = echte(ctx, t), m = ctx.mitglieder(t); return e.length ? [e[0].id, (e[1] || e[0]).id] : [m[0].id, (m[1] || m[0]).id]; };
  const prueft = (ctx, t) => (echte(ctx, t).slice(0, 2).find(s => s.online) || { id: paar(ctx, t)[0] }).id;
  const neuster = l => l.filter(x => x && x.k != null).sort((a, b) => b.k - a.k)[0] || { k: 0, n: 0, los: 0 };
  const stand = (ctx, t) => neuster(ctx.mitglieder(t).map(s => ctx.live(s.id)));

  PA.spiele.doppelgaenger = {
    name: 'Doppelgänger', bilder: 2,
    regel: `Ihr habt beide eine Karte mit ${MONSTER} Monstern. Genau eines kommt auf beiden vor. Findet es nur durch Reden und tippt es beide an. Richtig gibt einen Punkt. Falsch kostet ${PA.DOPPELGAENGER_PAUSE} Sekunden, und ihr bekommt eine neue Karte. Wer in ${PA.DOPPELGAENGER_ZEIT} Sekunden am meisten findet, gewinnt. Nicht aufs andere Handy schauen!`,
    vorbereiten: ctx => ({ saat: Object.fromEntries(ctx.teams.map(t => [t, 1 + Math.floor(Math.random() * 1e9)])) }),
    spielen(el, ctx) {
      const t = ctx.ich.team, ich = ctx.ich.id, zwei = paar(ctx, t), platz = zwei.indexOf(ich), solo = zwei[0] === zwei[1];
      if (platz < 0) return null;
      const partner = zwei[1 - platz], ende = ctx.start + DAUER, limite = PA.zeitlimite(PA.DOPPELGAENGER_ZEIT, () => ende);
      const zahl = h('b'), punktwort = h('span'), inhalt = h('div.doppel-inhalt'), text = h('p.spieltext.gross');
      const flaeche = h('div.brettspiel.doppel', { stil: { '--team': PA.TEAMS[t].farbe } }, limite.el, h('p.malkopf', null, zahl, punktwort), inhalt, text);
      el.append(flaeche);
      let mein = ctx.live(ich) || {}, alt = '', knoepfe = [], vorbei = false;
      const jetzig = () => neuster([mein, ...ctx.mitglieder(t).filter(s => s.id !== ich).map(s => ctx.live(s.id))]);
      const senden = w => { mein = { ...mein, ...w }; ctx.sende(mein); };
      const wahl = (l, k, feld = 'w') => l && l[feld] && l[feld][0] === k ? l[feld][1] : null;
      // Meine Wahl und die des Partners für Karte k. Allein wählt man auf beiden Karten selber.
      const wahlen = k => { const a = wahl(mein, k), b = solo ? wahl(mein, k, 'v') : wahl(ctx.live(partner), k); return platz ? [b, a] : [a, b]; };

      function tippen(seite, i) {
        const s = jetzig(), nun = PA.jetzt();
        if (vorbei || nun > ende || nun < s.los) return;
        senden({ [solo && seite ? 'v' : 'w']: [s.k, i] }); neu();
      }
      // Haben beide gewählt? Dann zählt es, auch wenn gleich danach noch jemand wechselt.
      function pruefen(s) {
        const nun = Math.round(PA.jetzt()), [a, b] = wahlen(s.k);
        if (a == null || b == null || nun > ende || nun < s.los || prueft(ctx, t) !== ich) return;
        const { seiten } = karte(ctx.daten.saat[t], s.k), ok = seiten[0][a] === seiten[1][b];
        senden({ k: s.k + 1, n: s.n + (ok ? 1 : 0), los: nun + (ok ? RICHTIG : FALSCH), e: { ok, a, b }, zeit: ok ? nun : s.zeit || ctx.start });
      }
      function zeigeErgebnis(s) {
        const { gemeinsam, seiten } = karte(ctx.daten.saat[t], s.k - 1), { ok, a, b } = s.e;
        if (navigator.vibrate) navigator.vibrate(ok ? 50 : 150);
        if (ok) return h('div.doppel-ergebnis', null, zeichnen(gemeinsam));
        const mit = (wer, m) => h('div', null, h('p', null, wer), zeichnen(m)), name = i => zwei[i] === ich ? (solo ? (i ? 'Unten' : 'Oben') : 'Du') : ctx.name(zwei[i]);
        return h('div.doppel-ergebnis', null, h('div.doppel-paar', null, mit(name(platz), seiten[platz][platz ? b : a]), mit(name(1 - platz), seiten[1 - platz][platz ? a : b])), h('div.doppel-richtig', null, mit('Richtig war', gemeinsam)));
      }
      function zeigeKarte(k) {
        const { seiten } = karte(ctx.daten.saat[t], k);
        knoepfe = (solo ? [0, 1] : [platz]).map(seite => seiten[seite].map((m, i) => h('button', { type: 'button', 'aria-label': 'Monster ' + (i + 1), onpointerdown: e => { e.preventDefault(); tippen(seite, i); } }, zeichnen(m))));
        return knoepfe.map(l => h('div.doppel-karte' + (solo ? '.klein' : ''), null, l));
      }
      function neu() {
        if (vorbei) return;
        pruefen(jetzig());
        const s = jetzig(), nun = PA.jetzt();
        if (nun > ende) { vorbei = true; flaeche.classList.remove('richtig', 'falsch'); flaeche.style.justifyContent = 'center'; flaeche.replaceChildren(h('p.riesenzahl', null, String(s.n)), h('p.spieltext', null, 'Doppelgänger gefunden')); return; }
        zahl.textContent = s.n; punktwort.textContent = s.n === 1 ? ' Punkt' : ' Punkte';
        const pause = !!s.e && nun < s.los, sicht = s.k + (pause ? 'pause' : 'karte');
        if (sicht !== alt) { alt = sicht; inhalt.replaceChildren(...[].concat(pause ? zeigeErgebnis(s) : zeigeKarte(s.k))); }
        flaeche.classList.toggle('richtig', pause && s.e.ok); flaeche.classList.toggle('falsch', pause && !s.e.ok);
        if (pause) { text.textContent = s.e.ok ? 'Richtig!' : 'Falsch! Neue Karte in ' + Math.max(1, Math.ceil((s.los - nun) / 1000)); return; }
        const w = wahlen(s.k), ichHabe = w[platz] != null, andere = w[1 - platz] != null;
        knoepfe.forEach((l, j) => l.forEach((b, i) => b.setAttribute('aria-pressed', String(i === w[solo ? j : platz]))));
        text.textContent = solo ? 'Tippe oben und unten dasselbe an' : ichHabe ? `Warte auf ${ctx.name(partner)} …` : andere ? `${ctx.name(partner)} hat gewählt!` : 'Welches habt ihr beide?';
      }
      neu();
      const uhr = setInterval(neu, 100);
      return { neu, stopp() { clearInterval(uhr); limite.stopp(); } };
    },
    dauer: () => DAUER + 400,                     // kurz auf die letzten Tipps warten
    fertig: () => false,
    auswerten(ctx) {
      const werte = {};
      ctx.teams.forEach(t => { const s = stand(ctx, t); werte[t] = { wert: s.n ? s.n * 1e6 - (s.zeit - ctx.start) : 0, text: PA.punkteText(s.n) }; });   // bei Gleichstand das schnellere Team
      return { werte, besser: 'gross' };
    },
    testspieler(ctx, s) {
      const t = s.team;
      if (echte(ctx, t).length || paar(ctx, t)[0] !== s.id || ctx.vergangen > DAUER) return;
      const l = ctx.live(s.id) || { k: 0, n: 0, zeit: ctx.start }, nun = Math.round(PA.jetzt());
      if (nun - l.zeit > PA.zufall(5000, 30000)) ctx.sendeFuer(s.id, { k: l.k + 1, n: l.n + 1, zeit: nun });
    },
  };
})();
