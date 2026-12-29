// BLINDES LABYRINTH, BLITZMALER und BOMBE ENTSCHÄRFEN: Beide Partner haben verschiedene
// Aufgaben und müssen sich verständigen. Vor der Runde bestimmt jedes Team, wer was macht.
(function () {
  const { h } = PA;
  const echte = (ctx, t) => ctx.mitglieder(t).filter(s => !s.test);
  // Wer hat die Hauptaufgabe? Ist der Partner nur ein Testspieler, macht es immer der Mensch.
  function haupt(ctx, t) {
    const v = ctx.vertreter(t), e = echte(ctx, t);
    return e.length && !e.some(s => s.id === v) ? e[0].id : v;
  }
  // Allein (oder mit Testspieler) sieht man beide Seiten, sonst wäre es nicht spielbar
  const allein = (ctx, t) => echte(ctx, t).length === 1;
  const jetzt = () => Math.round(PA.jetzt());

  // ==================== Blindes Labyrinth ====================
  const B = 7, H = 9, LAB_ZEIT = 90;
  const RICHTUNG = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]];   // dx, dy, Öffnung hier, Öffnung drüben
  const NAMEN = ['hoch', 'rechts', 'runter', 'links'];
  function abstaende(m, ziel) {
    const d = Array(B * H).fill(-1), q = [ziel]; d[ziel] = 0;
    for (const c of q) RICHTUNG.forEach(([dx, dy, auf]) => {
      const n = c + dx + dy * B;
      if (m[c] & auf && d[n] < 0) { d[n] = d[c] + 1; q.push(n); }
    });
    return d;
  }
  function labyrinth() {
    for (;;) {
      const m = Array(B * H).fill(0), da = new Set([0]), weg = [0];
      while (weg.length) {
        const c = weg[weg.length - 1], x = c % B, y = Math.floor(c / B);
        const frei = RICHTUNG.filter(([dx, dy]) => x + dx >= 0 && x + dx < B && y + dy >= 0 && y + dy < H && !da.has(c + dx + dy * B));
        if (!frei.length) { weg.pop(); continue; }
        const [dx, dy, auf, zu] = PA.mischen(frei)[0], n = c + dx + dy * B;
        m[c] |= auf; m[n] |= zu; da.add(n); weg.push(n);
      }
      const l = abstaende(m, B * H - 1)[0];
      if (l >= 20 && l <= 28) return m;
    }
  }
  // Alle Teams haben dasselbe Labyrinth, aber gespiegelt. So hilft es nichts, den anderen zuzuhören.
  function gespiegelt(m, waag, senk) {
    const neu = Array(B * H);
    m.forEach((v, c) => {
      const x = c % B, y = Math.floor(c / B), z = (waag ? B - 1 - x : x) + (senk ? H - 1 - y : y) * B;
      if (waag) v = (v & 5) | (v & 2 ? 8 : 0) | (v & 8 ? 2 : 0);
      if (senk) v = (v & 10) | (v & 1 ? 4 : 0) | (v & 4 ? 1 : 0);
      neu[z] = v;
    });
    const ecke = (x, y) => (waag ? B - 1 - x : x) + (senk ? H - 1 - y : y) * B;
    return { m: neu.map(v => v.toString(16)).join(''), von: ecke(0, 0), nach: ecke(B - 1, H - 1) };
  }
  const plan = {};                                // Zwischenspeicher: Labyrinth mit Abständen
  function lab(ctx, t) {
    const l = ctx.daten.lab[t];
    if (!plan[l.m + l.nach]) { const m = [...l.m].map(v => parseInt(v, 16)); plan[l.m + l.nach] = { m, d: abstaende(m, l.nach), von: l.von, nach: l.nach }; }
    return plan[l.m + l.nach];
  }
  const ort = (ctx, t) => { const l = ctx.live(haupt(ctx, t)); return l ? l.p : lab(ctx, t).von; };
  const labStand = (ctx, t) => { const l = lab(ctx, t); return l.d[l.von] - l.d[ort(ctx, t)]; };
  const labZiel = (ctx, t) => ort(ctx, t) === lab(ctx, t).nach ? ctx.live(haupt(ctx, t)).zeit : null;

  PA.spiele.labyrinth = {
    name: 'Blindes Labyrinth', einer: true,
    rolle: { frage: 'Wer steuert blind?', haupt: 'Du steuerst blind', andere: 'Du siehst das Labyrinth' },
    regel: 'Eine Person hat nur die Pfeile und sieht kein Labyrinth. Die andere sieht alles und sagt den Weg an. Wer in eine Wand läuft, muss kurz warten. Nicht aufs andere Handy schauen!',
    vorbereiten(ctx) {
      const m = labyrinth(), l = {};
      const arten = PA.mischen([[0, 0], [1, 0], [0, 1], [1, 1]]);
      ctx.teams.forEach((t, i) => { l[t] = gespiegelt(m, ...arten[i % 4]); if (i > 3) [l[t].von, l[t].nach] = [l[t].nach, l[t].von]; });
      return { lab: l };
    },
    spielen(el, ctx) {
      const t = ctx.ich.team, L = lab(ctx, t), steuert = haupt(ctx, t) === ctx.ich.id, sieht = !steuert || allein(ctx, t);
      const limite = PA.zeitlimite(LAB_ZEIT, () => ctx.start + LAB_ZEIT * 1000), alle = PA.standbalken(ctx, t, x => labStand(ctx, x), L.d[L.von]);
      const text = h('p.spieltext');
      let p = ort(ctx, t), gesperrt = false, warten, figur;
      const flaeche = h('div.brettspiel.lab', { stil: { '--team': PA.TEAMS[t].farbe } }, limite.el, alle.el, text);
      if (sieht) {
        let w = 'M0 0H' + B * 10 + 'V' + H * 10 + 'H0Z';
        L.m.forEach((v, c) => {
          const x = c % B * 10, y = Math.floor(c / B) * 10;
          if (!(v & 2)) w += `M${x + 10} ${y}v10`;
          if (!(v & 4)) w += `M${x} ${y + 10}h10`;
        });
        const mitte = c => [c % B * 10 + 5, Math.floor(c / B) * 10 + 5], [zx, zy] = mitte(L.nach);
        const bild = h('div.lab-bild');
        bild.innerHTML = `<svg viewBox="-1.5 -1.5 ${B * 10 + 3} ${H * 10 + 3}" aria-hidden="true"><rect width="${B * 10}" height="${H * 10}" fill="#2A2F63"/><rect x="${zx - 4}" y="${zy - 4}" width="8" height="8" fill="#fff"/><path d="M${zx - 4} ${zy - 4}h4v4h-4zM${zx} ${zy}h4v4h-4z" fill="#1B1F4B"/><path d="${w}" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><circle r="3.1" fill="${PA.TEAMS[t].farbe}" stroke="#fff" stroke-width="1"/></svg>`;
        figur = { setze(c) { const [x, y] = mitte(c); bild.querySelector('circle').style.transform = `translate(${x}px, ${y}px)`; } };
        flaeche.append(bild);
      }
      if (steuert) flaeche.append(h('div.pfeile' + (sieht ? '.klein' : ''), null, ['↑', '→', '↓', '←'].map((z, i) =>
        h('button.p' + i, { type: 'button', 'aria-label': NAMEN[i], onpointerdown: e => { e.preventDefault(); gehen(i); } }, z))));
      el.append(flaeche);
      function gehen(i) {
        if (gesperrt || p === L.nach) return;
        const [dx, dy, auf] = RICHTUNG[i];
        if (!(L.m[p] & auf)) {
          gesperrt = true; if (navigator.vibrate) navigator.vibrate(80); neu();
          warten = setTimeout(() => { gesperrt = false; neu(); }, 700);
          return;
        }
        p += dx + dy * B; ctx.sende({ p, zeit: jetzt() }); neu();
      }
      function neu() {
        if (!steuert) p = ort(ctx, t);
        const z = labZiel(ctx, t);
        alle.zeige(); if (figur) figur.setze(p);
        flaeche.classList.toggle('eingefroren', gesperrt);
        text.textContent = z ? 'Im Ziel nach ' + PA.sekunden(z - ctx.start) : gesperrt ? 'Wand!'
          : steuert ? (sieht ? 'Bring den Punkt ins Ziel' : 'Hör gut zu!') : `Sag ${ctx.name(haupt(ctx, t))} den Weg an!`;
      }
      neu();
      return { neu, stopp() { clearTimeout(warten); limite.stopp(); } };
    },
    dauer: () => LAB_ZEIT * 1000,
    fertig: ctx => PA.leitung.rennenVorbei(ctx, labZiel),
    auswerten(ctx) {
      const e = PA.leitung.rennwertung(ctx, labZiel, labStand, () => '');
      ctx.teams.forEach(t => { const n = lab(ctx, t).d[ort(ctx, t)]; if (n) e.werte[t].text = 'noch ' + n + (n === 1 ? ' Schritt' : ' Schritte'); });
      return e;
    },
    testspieler(ctx, s) {
      const t = s.team, l = ctx.live(s.id) || { zeit: ctx.start };
      if (haupt(ctx, t) !== s.id || labZiel(ctx, t) || jetzt() - l.zeit < PA.zufall(900, 2600)) return;
      const L = lab(ctx, t), p = ort(ctx, t), r = RICHTUNG.find(([dx, dy, auf]) => L.m[p] & auf && L.d[p + dx + dy * B] < L.d[p]);
      ctx.sendeFuer(s.id, { p: p + r[0] + r[1] * B, zeit: jetzt() });
    },
  };

  // ==================== Blitzmaler ====================
  const RUNDEN = 20;
  const rater = (ctx, t) => (ctx.mitglieder(t).find(s => s.id !== haupt(ctx, t)) || { id: haupt(ctx, t) }).id;
  const treffer = (ctx, t) => (ctx.live(allein(ctx, t) && !ctx.live(rater(ctx, t)) ? haupt(ctx, t) : rater(ctx, t)) || {}).n || 0;
  const wortNr = (ctx, t) => Math.min(RUNDEN - 1, treffer(ctx, t) + ((ctx.live(haupt(ctx, t)) || {}).weg || 0));
  const striche = (ctx, t) => Object.values(((ctx.live(haupt(ctx, t)) || {}).s || {})['w' + wortNr(ctx, t)] || {}).filter(Boolean);

  PA.spiele.blitzmaler = {
    name: 'Blitzmaler', einer: true,
    rolle: { frage: 'Wer zeichnet?', haupt: 'Du zeichnest', andere: 'Du rätst' },
    regel: `Eine Person zeichnet mit dem Finger, ohne Buchstaben und ohne zu reden. Die andere sieht die Zeichnung live und wählt aus vier Begriffen den richtigen. Falsch geraten kostet 2 Sekunden. Wer in ${PA.BLITZMALER_ZEIT} Sekunden am meisten schafft, gewinnt.`,
    vorbereiten: () => ({ woerter: PA.mischen(PA.MALBEGRIFFE.map((_, i) => i)).slice(0, RUNDEN).map(i => ({ wahl: PA.mischen(PA.MALBEGRIFFE[i]), z: Math.floor(Math.random() * 4) })) }),
    spielen(el, ctx) {
      const t = ctx.ich.team, malt = haupt(ctx, t) === ctx.ich.id, raet = !malt && rater(ctx, t) === ctx.ich.id, solo = malt && ctx.mitglieder(t).length === 1;
      const schluss = ctx.start + PA.BLITZMALER_ZEIT * 1000, limite = PA.zeitlimite(PA.BLITZMALER_ZEIT, () => schluss);
      const zahl = h('b'), wort = h('p.riesenwort.malwort'), leinwand = h('canvas', { width: 600, height: 600 }), unten = h('div.malunten');
      const flaeche = h('div.brettspiel.malen', { stil: { '--team': PA.TEAMS[t].farbe } }, limite.el, h('p.malkopf', null, zahl, ' geschafft'), malt ? wort : null, h('div.malfeld', null, leinwand), unten);
      el.append(flaeche);
      const g = leinwand.getContext('2d');
      let nr = -1, eigene = [], strich = null, gesendet = 0, gesperrt = false, sperre, vorbei = false;

      function male() {
        g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 600);
        g.strokeStyle = '#1B1F4B'; g.lineWidth = 13; g.lineCap = g.lineJoin = 'round';
        (malt ? eigene : striche(ctx, t).map(s => s.split(' ').map(p => p.split(',').map(Number)))).forEach(s => {
          g.beginPath(); s.forEach(([x, y], i) => i ? g.lineTo(x * 3, y * 3) : g.moveTo(x * 3, y * 3));
          if (s.length === 1) g.lineTo(s[0][0] * 3 + 0.1, s[0][1] * 3);
          g.stroke();
        });
      }
      // ---- Zeichnen: Punkte im Raster 200 x 200, zehnmal pro Sekunde übertragen
      const senden = () => {
        if (!eigene.length || strich === null && !gesendet) return;
        const k = eigene.length - 1;
        PA.leitung.setze(`live/${ctx.ich.id}/s/w${nr}/z${k}`, eigene[k].map(p => p.join(',')).join(' ')); gesendet = 0;
      };
      if (malt) {
        ctx.sende({ weg: (ctx.live(ctx.ich.id) || {}).weg || 0, n: (ctx.live(ctx.ich.id) || {}).n || 0 });
        const punkt = e => { const r = leinwand.getBoundingClientRect(), f = (v, a, b) => Math.max(0, Math.min(200, Math.round((v - a) / b * 200))); return [f(e.clientX, r.left, r.width), f(e.clientY, r.top, r.height)]; };
        leinwand.addEventListener('pointerdown', e => { e.preventDefault(); if (vorbei || strich !== null) return; leinwand.setPointerCapture(e.pointerId); strich = e.pointerId; eigene.push([punkt(e)]); gesendet = 1; male(); });
        leinwand.addEventListener('pointermove', e => {
          if (strich !== e.pointerId) return;
          const s = eigene[eigene.length - 1], p = punkt(e), l = s && s[s.length - 1];
          if (l && Math.hypot(p[0] - l[0], p[1] - l[1]) >= 3) { s.push(p); gesendet = 1; male(); }
        });
        const auf = e => { if (strich === e.pointerId) { strich = null; if (gesendet) senden(); } };
        leinwand.addEventListener('pointerup', auf); leinwand.addEventListener('pointercancel', auf);
      }
      const takt = malt && setInterval(() => { if (gesendet && strich !== null) senden(); }, 100);

      function raten(b) {
        if (gesperrt || vorbei) return;
        const w = ctx.daten.woerter[nr], ich = ctx.live(ctx.ich.id) || {};
        if (solo && eigene.reduce((a, s) => a + s.length, 0) < 12) return;            // allein: zuerst wirklich zeichnen
        if (b === w.wahl[w.z]) {
          if (malt) { PA.leitung.aendere({ [`live/${ctx.ich.id}/n`]: (ich.n || 0) + 1, [`live/${ctx.ich.id}/zeit`]: jetzt() }); }
          else ctx.sende({ n: (ich.n || 0) + 1, zeit: jetzt() });
        } else {
          gesperrt = true; unten.classList.add('gesperrt');
          sperre = setTimeout(() => { gesperrt = false; unten.classList.remove('gesperrt'); }, 2000);
        }
      }
      function neu() {
        const i = wortNr(ctx, t), n = treffer(ctx, t);
        zahl.textContent = n;
        if (!vorbei && PA.jetzt() > schluss) {
          vorbei = true;
          flaeche.replaceChildren(h('p.riesenzahl', null, String(n)), h('p.spieltext', null, n === 1 ? 'Begriff geschafft' : 'Begriffe geschafft'));
        }
        if (vorbei) return;
        if (i !== nr) {
          nr = i; eigene = []; strich = null; gesendet = 0;
          const w = ctx.daten.woerter[nr];
          wort.textContent = w.wahl[w.z];
          const wahl = h('div.malwahl', null, w.wahl.map(b => h('button', { type: 'button', disabled: !raet && !solo, onpointerdown: e => { e.preventDefault(); raten(b); } }, b)));
          unten.replaceChildren(malt && !solo ? h('button.knopf.leise', { type: 'button', onclick: () => PA.leitung.setze(`live/${ctx.ich.id}/weg`, ((ctx.live(ctx.ich.id) || {}).weg || 0) + 1) }, 'Überspringen') : wahl);
        }
        if (strich === null) male();
      }
      neu();
      const uhr = setInterval(neu, 200);
      return { neu, stopp() { clearInterval(uhr); clearInterval(takt); clearTimeout(sperre); limite.stopp(); } };
    },
    dauer: () => PA.BLITZMALER_ZEIT * 1000 + 300,
    fertig: () => false,
    auswerten(ctx) {
      const werte = {};
      ctx.teams.forEach(t => {
        const n = treffer(ctx, t), z = Math.max(...ctx.mitglieder(t).map(s => (ctx.live(s.id) || {}).zeit || 0));
        werte[t] = { wert: n ? n * 1e6 - (z - ctx.start) : 0, text: n === 1 ? '1 Begriff' : n + ' Begriffe' };   // bei Gleichstand das schnellere Team
      });
      return { werte, besser: 'gross' };
    },
    testspieler(ctx, s) {
      const t = s.team, l = ctx.live(s.id) || { zeit: ctx.start }, seit = jetzt() - l.zeit;
      if (rater(ctx, t) !== s.id || ctx.vergangen > PA.BLITZMALER_ZEIT * 1000) return;
      // Mit einem Menschen am Stift errät der Testspieler das Wort, sobald etwas gezeichnet ist
      if (echte(ctx, t).length ? seit > 3500 && striche(ctx, t).join(' ').length > 60 : seit > PA.zufall(5000, 30000)) ctx.sendeFuer(s.id, { n: (l.n || 0) + 1, zeit: jetzt() });
    },
  };

  // ==================== Bombe entschärfen ====================
  const KABEL = [['Rot', '#EE3B43'], ['Gelb', '#FFC42E'], ['Grün', '#2FC277'], ['Blau', '#4A8DFF'], ['Weiss', '#FFFFFF']];
  const STUFEN = [[4, 4], [5, 5], [5, 7], [6, 8]], BOMBEN_ZEIT = 120;                  // Kabel, Einträge in der Anleitung
  function bombe([kabel, eintraege]) {
    const zufall = () => Math.floor(Math.random() * KABEL.length), basis = Array.from({ length: kabel }, zufall), liste = [basis];
    while (liste.length < eintraege) {            // ähnliche Reihen: an ein bis zwei Stellen anders
      const n = [...PA.mischen(liste)[0]]; n[Math.floor(Math.random() * kabel)] = zufall(); if (Math.random() < 0.5) n[Math.floor(Math.random() * kabel)] = zufall();
      if (!liste.some(l => l.join() === n.join())) liste.push(n);
    }
    // Eintrag als Text: Farben, dann die Nummer des richtigen Kabels
    const e = PA.mischen(liste).map(l => l.join('') + ':' + Math.floor(Math.random() * kabel));
    return { liste: e, r: Math.floor(Math.random() * eintraege) };
  }
  const lesen = e => { const [f, k] = e.split(':'); return { farben: [...f].map(Number), k: Number(k) }; };
  const bStand = (ctx, t) => (ctx.live(haupt(ctx, t)) || {}).i || 0;
  const bZiel = (ctx, t) => bStand(ctx, t) >= STUFEN.length ? ctx.live(haupt(ctx, t)).zeit : null;

  PA.spiele.bombe = {
    name: 'Bombe entschärfen', einer: true,
    rolle: { frage: 'Wer schneidet?', haupt: 'Du schneidest die Kabel', andere: 'Du hast die Anleitung' },
    regel: `Eine Person sieht die Bombe mit den farbigen Kabeln, die andere die Anleitung. Beschreibt euch die Farben von links nach rechts, sucht die passende Reihe und schneidet das richtige Kabel durch. Falsch kostet 5 Sekunden. Wer zuerst ${STUFEN.length} Bomben entschärft, gewinnt. Nicht aufs andere Handy schauen!`,
    vorbereiten(ctx) { const b = {}; ctx.teams.forEach(t => { b[t] = STUFEN.map(bombe); }); return { bomben: b }; },
    spielen(el, ctx) {
      const t = ctx.ich.team, schneidet = haupt(ctx, t) === ctx.ich.id, liest = !schneidet || allein(ctx, t);
      const limite = PA.zeitlimite(BOMBEN_ZEIT, () => ctx.start + BOMBEN_ZEIT * 1000), alle = PA.standbalken(ctx, t, x => bStand(ctx, x), STUFEN.length);
      const text = h('p.spieltext'), inhalt = h('div.bombe-inhalt');
      const flaeche = h('div.brettspiel.scrollt', { stil: { '--team': PA.TEAMS[t].farbe } }, limite.el, alle.el, text, inhalt);
      el.append(flaeche);
      let i = bStand(ctx, t), alt = -1;
      const strafe = () => ((ctx.live(haupt(ctx, t)) || {}).strafe || 0) - PA.jetzt();
      function schneiden(k, el) {
        if (strafe() > 0 || i >= STUFEN.length) return;
        const b = ctx.daten.bomben[t][i];
        if (k === lesen(b.liste[b.r]).k) { i++; ctx.sende({ i, zeit: jetzt() }); }
        else { if (navigator.vibrate) navigator.vibrate(200); ctx.sende({ i, zeit: jetzt(), strafe: jetzt() + 5000 }); }
        neu();
      }
      const kabel = (f, extra) => h('i' + (extra || ''), { stil: { background: KABEL[f][1] } });
      function neu() {
        if (!schneidet) i = bStand(ctx, t);
        const z = bZiel(ctx, t), s = strafe();
        alle.zeige();
        flaeche.classList.toggle('eingefroren', s > 0);
        text.textContent = z ? 'Alle Bomben entschärft nach ' + PA.sekunden(z - ctx.start) : s > 0 ? `Falsches Kabel! Noch ${Math.ceil(s / 1000)} Sekunden`
          : `Bombe ${i + 1} von ${STUFEN.length}`;
        if (i === alt) return;
        alt = i;
        if (i >= STUFEN.length) { inhalt.replaceChildren(); return; }
        const b = ctx.daten.bomben[t][i];
        inhalt.replaceChildren(...[
          schneidet && h('div.bombe', null, lesen(b.liste[b.r]).farben.map((f, k) => h('button', { type: 'button', 'aria-label': `Kabel ${k + 1}, ${KABEL[f][0]}`, onpointerdown: e => { e.preventDefault(); schneiden(k); } }, kabel(f), String(k + 1)))),
          liest && h('ul.anleitung-liste', null, b.liste.map(lesen).map(e => h('li', null, h('span', null, e.farben.map(f => kabel(f))), h('b', null, 'Kabel ' + (e.k + 1))))),
        ].filter(Boolean));
      }
      neu();
      const uhr = setInterval(neu, 200);
      return { neu, stopp() { clearInterval(uhr); limite.stopp(); } };
    },
    dauer: () => BOMBEN_ZEIT * 1000,
    fertig: ctx => PA.leitung.rennenVorbei(ctx, bZiel),
    auswerten: ctx => PA.leitung.rennwertung(ctx, bZiel, bStand, s => s + ' von ' + STUFEN.length + ' Bomben'),
    testspieler(ctx, s) {
      const l = ctx.live(s.id) || { i: 0, zeit: ctx.start };
      if (haupt(ctx, s.team) !== s.id || bZiel(ctx, s.team) || jetzt() - l.zeit < PA.zufall(7000, 40000)) return;
      ctx.sendeFuer(s.id, { i: l.i + 1, zeit: jetzt() });
    },
  };
})();
