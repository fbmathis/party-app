// BLINDES LABYRINTH, BLITZMALER und VIER HÄNDE, EIN STIFT: Beide Partner haben verschiedene
// Aufgaben und müssen sich verständigen. Wer was macht, lost die App aus.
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
  PA.zuzweit = { echte, haupt, allein };          // auch für zusammen.js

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
    name: 'Blindes Labyrinth', bilder: 2,
    rolle: { haupt: ['Du steuerst blind', 'Du hast nur die Pfeile. {p} sagt dir, wohin du gehen musst.'],
      andere: ['Du sagst den Weg an', 'Du siehst das Labyrinth. Führe {p} mit Worten ins Ziel.'] },
    regel: 'Eine Person hat nur die Pfeile und sieht kein Labyrinth. Die andere sieht alles und sagt den Weg an. Wer in eine Wand läuft, muss kurz warten. Nicht aufs andere Handy schauen! Wer zuerst im Ziel ist, gewinnt.',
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
  const RUNDEN = 20, SPERRE = 2000;
  const rater = (ctx, t) => (ctx.mitglieder(t).find(s => s.id !== haupt(ctx, t)) || { id: haupt(ctx, t) }).id;
  // n = Punkte (falsch geraten zieht einen ab), g = Anzahl erratene Begriffe, die bestimmt das nächste Wort
  const ratestand = (ctx, t) => ctx.live(allein(ctx, t) && !ctx.live(rater(ctx, t)) ? haupt(ctx, t) : rater(ctx, t)) || {};
  // Jedes Team hat dieselben Begriffe in einer eigenen Reihenfolge, damit Zuhören nichts bringt
  const begriff = (ctx, t, nr) => ctx.daten.woerter[ctx.daten.folge[t][nr]];
  const treffer = (ctx, t) => ratestand(ctx, t).n || 0;
  const wortNr = (ctx, t) => Math.min(RUNDEN - 1, (ratestand(ctx, t).g || 0) + ((ctx.live(haupt(ctx, t)) || {}).weg || 0));
  const striche = (ctx, t) => Object.values(((ctx.live(haupt(ctx, t)) || {}).s || {})['w' + wortNr(ctx, t)] || {}).filter(Boolean);

  PA.spiele.blitzmaler = {
    name: 'Blitzmaler', bilder: 2,
    rolle: { testspielerHilft: true, haupt: ['Du zeichnest', 'Zeichne den Begriff für {p}.'],
      andere: ['Du rätst', 'Tippe auf das, was {p} zeichnet.'] },
    regel: `Eine Person zeichnet, ohne zu reden. Die andere sieht es live und wählt aus sechs Begriffen. Richtig gibt einen Punkt, dann kommt das nächste Wort. Falsch zieht einen ab und sperrt euch beide 2 Sekunden. Wer nach ${PA.BLITZMALER_ZEIT} Sekunden führt, gewinnt.`,
    wichtig: 'Keine Buchstaben, keine Wörter!',
    vorbereiten: ctx => ({ folge: Object.fromEntries(ctx.teams.map(t => [t, PA.mischen(Array.from({ length: RUNDEN }, (_, i) => i))])), woerter: PA.mischen(PA.MALBEGRIFFE.map((_, i) => i)).slice(0, RUNDEN).map(i => ({ wahl: PA.mischen(PA.MALBEGRIFFE[i]), z: Math.floor(Math.random() * 6) })) }),
    spielen(el, ctx) {
      const t = ctx.ich.team, malt = haupt(ctx, t) === ctx.ich.id, raet = !malt && rater(ctx, t) === ctx.ich.id, solo = malt && ctx.mitglieder(t).length === 1;
      const schluss = ctx.start + PA.BLITZMALER_ZEIT * 1000, limite = PA.zeitlimite(PA.BLITZMALER_ZEIT, () => schluss);
      const zahl = h('b'), punktwort = h('span'), wort = h('p.riesenwort.malwort'), leinwand = h('canvas', { width: 600, height: 600 }), unten = h('div.malunten'), falsch = h('p.malfalsch', { hidden: true });
      const flaeche = h('div.brettspiel.malen', { stil: { '--team': PA.TEAMS[t].farbe } }, limite.el, h('p.malkopf', null, zahl, punktwort), malt ? h('p.malverbot', null, 'Keine Wörter, keine Buchstaben!') : null, malt ? wort : null, h('div.malfeld', null, leinwand, falsch), unten);
      el.append(flaeche);
      const g = leinwand.getContext('2d');
      let nr = -1, eigene = [], strich = null, gesendet = 0, vorbei = false;
      // Falsch geraten sperrt beide: f = {t: Zeitpunkt, w: das falsche Wort}
      const fehler = () => { const f = ratestand(ctx, t).f; return f && PA.jetzt() < f.t + SPERRE ? f : null; };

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
        ctx.sende({ weg: (ctx.live(ctx.ich.id) || {}).weg || 0, n: (ctx.live(ctx.ich.id) || {}).n || 0, g: (ctx.live(ctx.ich.id) || {}).g || 0 });
        const punkt = e => { const r = leinwand.getBoundingClientRect(), f = (v, a, b) => Math.max(0, Math.min(200, Math.round((v - a) / b * 200))); return [f(e.clientX, r.left, r.width), f(e.clientY, r.top, r.height)]; };
        leinwand.addEventListener('pointerdown', e => { e.preventDefault(); if (vorbei || strich !== null || fehler()) return; leinwand.setPointerCapture(e.pointerId); strich = e.pointerId; eigene.push([punkt(e)]); gesendet = 1; male(); });
        leinwand.addEventListener('pointermove', e => {
          if (strich !== e.pointerId || fehler()) return;
          const s = eigene[eigene.length - 1], p = punkt(e), l = s && s[s.length - 1];
          if (l && Math.hypot(p[0] - l[0], p[1] - l[1]) >= 3) { s.push(p); gesendet = 1; male(); }
        });
        const auf = e => { if (strich === e.pointerId) { strich = null; if (gesendet) senden(); } };
        leinwand.addEventListener('pointerup', auf); leinwand.addEventListener('pointercancel', auf);
      }
      const takt = malt && setInterval(() => { if (gesendet && strich !== null) senden(); }, 100);

      function raten(b) {
        if (vorbei || fehler()) return;
        const w = begriff(ctx, t, nr), ich = ctx.live(ctx.ich.id) || {};
        if (solo && eigene.reduce((a, s) => a + s.length, 0) < 12) return;            // allein: zuerst wirklich zeichnen
        if (b === w.wahl[w.z]) {
          if (malt) { PA.leitung.aendere({ [`live/${ctx.ich.id}/n`]: (ich.n || 0) + 1, [`live/${ctx.ich.id}/g`]: (ich.g || 0) + 1, [`live/${ctx.ich.id}/zeit`]: jetzt() }); }
          else ctx.sende({ n: (ich.n || 0) + 1, g: (ich.g || 0) + 1, zeit: jetzt() });
        } else {
          const l = `live/${ctx.ich.id}/`, w = { [l + 'runde']: PA.app.raum.lage.runde, [l + 'n']: Math.max(0, (ich.n || 0) - 1), [l + 'f']: { t: jetzt(), w: b } };   // nie unter 0
          PA.leitung.aendere(w);
        }
      }
      function neu() {
        const i = wortNr(ctx, t), n = treffer(ctx, t);
        zahl.textContent = n; punktwort.textContent = n === 1 ? ' Punkt' : ' Punkte';
        if (!vorbei && PA.jetzt() > schluss) {
          vorbei = true;
          flaeche.replaceChildren(h('p.riesenzahl', null, String(n)), h('p.spieltext', null, n === 1 ? 'Punkt' : 'Punkte'));
        }
        if (vorbei) return;
        const f = fehler();
        falsch.hidden = !f; unten.classList.toggle('gesperrt', !!f);
        if (f) { falsch.textContent = 'Falsch: ' + f.w; if (strich !== null) { if (gesendet) senden(); strich = null; } }
        if (i !== nr) {
          nr = i; eigene = []; strich = null; gesendet = 0;
          const w = begriff(ctx, t, nr);
          wort.textContent = w.wahl[w.z];
          const wahl = h('div.malwahl', null, w.wahl.map(b => h('button', { type: 'button', disabled: !raet && !solo, onpointerdown: e => { e.preventDefault(); raten(b); } }, b)));
          unten.replaceChildren(malt && !solo ? h('button.knopf.leise', { type: 'button', onclick: () => PA.leitung.setze(`live/${ctx.ich.id}/weg`, ((ctx.live(ctx.ich.id) || {}).weg || 0) + 1) }, 'Überspringen') : wahl);
        }
        if (strich === null) male();
      }
      neu();
      const uhr = setInterval(neu, 200);
      return { neu, stopp() { clearInterval(uhr); clearInterval(takt); limite.stopp(); } };
    },
    dauer: () => PA.BLITZMALER_ZEIT * 1000 + 300,
    fertig: () => false,
    auswerten(ctx) {
      const werte = {};
      ctx.teams.forEach(t => {
        const n = treffer(ctx, t), z = Math.max(...ctx.mitglieder(t).map(s => (ctx.live(s.id) || {}).zeit || 0));
        werte[t] = { wert: n ? n * 1e6 - (z - ctx.start) : 0, text: PA.punkteText(n) };   // bei Gleichstand das schnellere Team
      });
      return { werte, besser: 'gross' };
    },
    testspieler(ctx, s) {
      const t = s.team, l = ctx.live(s.id) || { zeit: ctx.start }, seit = jetzt() - l.zeit;
      if (rater(ctx, t) !== s.id || ctx.vergangen > PA.BLITZMALER_ZEIT * 1000) return;
      // Mit einem Menschen am Stift errät der Testspieler das Wort, sobald etwas gezeichnet ist
      if (echte(ctx, t).length ? seit > 3500 && striche(ctx, t).join(' ').length > 60 : seit > PA.zufall(5000, 30000)) ctx.sendeFuer(s.id, { n: (l.n || 0) + 1, g: (l.g || 0) + 1, zeit: jetzt() });
    },
  };

  // ==================== Vier Hände, ein Stift ====================
  // Die Person mit der Hauptaufgabe steuert links/rechts, ihr Handy entscheidet auch, ob der
  // Rand berührt wurde. r zählt die Berührungen: So merkt das andere Handy, dass es zurückgeht.
  const N = 240, STIFT = 1.8, VH_ZEIT = 90, EINFRIEREN = 700;
  const linien = {};
  // Glatte Kurve durch die Stützpunkte, als N gleichmässig verteilte Punkte
  function linie(punkte) {
    const k = punkte.join(';');
    if (linien[k]) return linien[k];
    const roh = [], P = i => punkte[Math.max(0, Math.min(punkte.length - 1, i))];
    for (let i = 0; i < punkte.length - 1; i++) for (let j = 0; j < 30; j++) {
      const u = j / 30, f = d => { const [a, b, c, e] = [P(i - 1)[d], P(i)[d], P(i + 1)[d], P(i + 2)[d]]; return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - e) * u * u + (3 * b - a - 3 * c + e) * u * u * u); };
      roh.push([f(0), f(1)]);
    }
    roh.push(P(punkte.length - 1));
    const weg = [0]; roh.slice(1).forEach((p, i) => weg.push(weg[i] + Math.hypot(p[0] - roh[i][0], p[1] - roh[i][1])));
    const Z = []; let j = 0;
    for (let i = 0; i < N; i++) {
      const s = weg[weg.length - 1] * i / (N - 1);
      while (j < weg.length - 2 && weg[j + 1] < s) j++;
      const u = (s - weg[j]) / (weg[j + 1] - weg[j] || 1);
      Z.push([roh[j][0] + (roh[j + 1][0] - roh[j][0]) * u, roh[j][1] + (roh[j + 1][1] - roh[j][1]) * u]);
    }
    return (linien[k] = Z);
  }
  // Grundformen im Feld 100 x 130. Jede wird zufällig verbogen, gespiegelt und manchmal rückwärts gefahren.
  const FORMEN = [
    [[12, 116], [45, 115], [78, 112], [89, 97], [70, 83], [38, 83], [12, 74], [12, 60], [36, 49], [68, 51], [89, 42], [88, 26], [62, 16], [34, 17], [12, 14]],
    [[12, 116], [12, 84], [12, 52], [13, 22], [25, 12], [37, 22], [37, 54], [37, 88], [38, 108], [50, 118], [62, 108], [62, 76], [62, 44], [63, 22], [75, 12], [87, 22], [88, 48], [88, 66]],
    [[12, 116], [12, 84], [12, 52], [13, 22], [24, 12], [50, 12], [76, 12], [87, 22], [88, 52], [88, 82], [87, 106], [76, 117], [58, 117], [40, 114], [37, 98], [37, 74], [38, 50], [50, 40], [61, 48]],
    [[44, 118], [64, 118], [84, 115], [87, 98], [64, 92], [38, 92], [14, 88], [12, 70], [12, 44], [13, 22], [25, 12], [37, 22], [37, 46], [39, 62], [50, 68], [62, 60], [62, 40], [63, 22], [75, 12], [87, 22], [88, 40]],
    [[56, 118], [30, 116], [12, 101], [26, 85], [50, 82], [76, 86], [89, 72], [78, 58], [52, 57], [26, 58], [12, 44], [22, 31], [48, 33], [74, 34], [88, 22], [72, 10], [44, 10]],
  ];
  // Kommt sich die Strecke selbst nirgends zu nahe, und bleibt sie im Feld?
  function brauchbar(Z) {
    const s = [0]; for (let i = 1; i < Z.length; i++) s.push(s[i - 1] + Math.hypot(Z[i][0] - Z[i - 1][0], Z[i][1] - Z[i - 1][1]));
    const min = PA.VIERHAENDE_BREITE + 2.5;
    // Keine Kurve schärfer als etwa 80 Grad auf 8 Einheiten, sonst ist sie kaum zu fahren
    const richtung = i => Math.atan2(Z[i + 1][1] - Z[i][1], Z[i + 1][0] - Z[i][0]);
    for (let i = 0, j = 0; i < Z.length - 1; i++) {
      while (j < Z.length - 2 && s[j] - s[i] < 8) j++;
      const d = Math.abs(richtung(i) - richtung(j)); if (Math.min(d, 2 * Math.PI - d) > 1.4) return false;
    }
    return Z.every(([x, y], i) => x > 7.5 && x < 92.5 && y > 7.5 && y < 122.5 && Z.every((q, j) => j <= i || s[j] - s[i] < 42 || Math.hypot(x - q[0], y - q[1]) > min));
  }
  let letzteForm = -1;
  function strecke() {
    letzteForm = PA.mischen(FORMEN.map((_, i) => i).filter(i => i !== letzteForm))[0];
    const spiegel = Math.random() < 0.5, rueckwaerts = Math.random() < 0.5;
    let p;
    for (let n = 0; n < 60; n++) {
      const w = n < 59 ? 4.2 - n / 16 : 0;          // klappt es nicht, wird weniger verbogen
      p = FORMEN[letzteForm].map(([x, y]) => [Math.round((x + PA.zufall(-w, w)) * 10) / 10, Math.round((y + PA.zufall(-w, w)) * 10) / 10]);
      if (brauchbar(linie(p))) break;
    }
    if (spiegel) p = p.map(([x, y]) => [Math.round((100 - x) * 10) / 10, y]);
    return rueckwaerts ? p.reverse() : p;
  }
  PA.zuzweit.strecke = { FORMEN, brauchbar, strecke, linie };   // zum Testen
  const vStand = (ctx, t) => (ctx.live(haupt(ctx, t)) || {}).i || 0;
  const vBeste = (ctx, t) => (ctx.live(haupt(ctx, t)) || {}).m || vStand(ctx, t);   // so weit kam das Team im besten Versuch
  const vZiel = (ctx, t) => { const l = ctx.live(haupt(ctx, t)); return l && l.fertig ? l.zeit : null; };

  PA.spiele.vierhaende = {
    name: 'Vier Hände, ein Stift', linie,
    rolle: { haupt: ['Du steuerst links und rechts', 'Schieb den Finger seitwärts. {p} steuert hoch und runter.'],
      andere: ['Du steuerst hoch und runter', 'Schieb den Finger hoch und runter. {p} steuert links und rechts.'] },
    regel: 'Ihr steuert zusammen einen Stift und seht beide dieselbe Strecke. Eine Person schiebt ihn nur nach links und rechts, die andere nur hoch und runter. Berührt ihr den Rand, müsst ihr ganz von vorne beginnen! Wer zuerst im Ziel ist, gewinnt.',
    vorbereiten: () => ({ punkte: strecke() }),
    spielen(el, ctx) {
      const t = ctx.ich.team, Z = linie(ctx.daten.punkte), A = haupt(ctx, t), B = (ctx.mitglieder(t).find(s => s.id !== A) || {}).id;
      const istA = A === ctx.ich.id, beide = istA && allein(ctx, t), istB = !istA && B === ctx.ich.id;
      const breite = PA.VIERHAENDE_BREITE, erlaubt = breite / 2 - STIFT;
      const limite = PA.zeitlimite(VH_ZEIT, () => ctx.start + VH_ZEIT * 1000), alle = PA.standbalken(ctx, t, x => vStand(ctx, x), N - 1);
      const text = h('p.spieltext'), bild = h('div.vh-bild');
      const f = PA.TEAMS[t].farbe, d = 'M' + Z.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L'), [zx, zy] = Z[N - 1];
      bild.innerHTML = `<svg viewBox="-1 -1 102 132" aria-hidden="true"><path d="${d}" fill="none" stroke="#fff" stroke-width="${breite}" stroke-linecap="round" stroke-linejoin="round"/><path d="M${zx - 5} ${zy - 5}h5v5h-5zM${zx} ${zy}h5v5h-5z" fill="#1B1F4B"/><rect x="${zx - 5}" y="${zy - 5}" width="10" height="10" fill="none" stroke="#1B1F4B" stroke-width="1"/><circle class="stift" r="3.6" fill="${f}" stroke="#1B1F4B" stroke-width="1.6"/></svg>`;
      const svg = bild.firstChild, stift = svg.querySelector('.stift');
      const griff = h('div.vh-griff', { stil: { background: f } }, beide ? 'Hier schieben' : istA ? '← schieben →' : istB ? '↑ schieben ↓' : 'Du schaust zu');
      const flaeche = h('div.brettspiel.vh', null, limite.el, alle.el, text, bild, griff);
      el.append(flaeche);

      const a0 = ctx.live(A) || {}, b0 = ctx.live(B) || {};
      let r = a0.r || 0, i = a0.i || 0, m = a0.m || 0, fertig = !!a0.fertig;
      let x = a0.x ?? Z[0][0], y = (b0.r === r ? b0.y : null) ?? a0.y ?? Z[0][1], px = x, py = y;
      let frei = 0, finger = null, gesendet = '', rahmen;
      const rund = v => Math.round(v * 10) / 10;

      flaeche.addEventListener('pointerdown', e => { e.preventDefault(); if (finger) return; finger = { id: e.pointerId, x: e.clientX, y: e.clientY }; flaeche.setPointerCapture(e.pointerId); });
      flaeche.addEventListener('pointermove', e => {
        if (!finger || finger.id !== e.pointerId) return;
        const m = svg.getScreenCTM().a * 1.15, dx = (e.clientX - finger.x) / m, dy = (e.clientY - finger.y) / m;
        finger.x = e.clientX; finger.y = e.clientY;
        if (fertig || performance.now() < frei) return;
        if (istA) x = Math.max(0, Math.min(100, x + dx));
        if (istB || beide) y = Math.max(0, Math.min(130, y + dy));
      });
      const los = e => { if (finger && finger.id === e.pointerId) finger = null; };
      flaeche.addEventListener('pointerup', los); flaeche.addEventListener('pointercancel', los);

      function senden(sofort) {
        const w = istA ? { x: rund(x), ...(beide ? { y: rund(y) } : {}), i, m, r } : { y: rund(y), r }, k = JSON.stringify(w);
        if (k === gesendet && !sofort) return;
        gesendet = k; ctx.sende({ ...w, zeit: jetzt(), ...(fertig ? { fertig: true } : {}) });
      }
      const takt = (istA || istB) && setInterval(() => { if (!fertig) senden(); }, 80);
      function zurueck() {
        [x, y] = Z[0]; px = x; py = y; i = 0; frei = performance.now() + EINFRIEREN;
        if (navigator.vibrate) navigator.vibrate(80);
      }
      // Fährt vom letzten zum neuen Ort und prüft unterwegs den Rand. Gesucht wird nur in der
      // Nähe des bisherigen Fortschritts, Abkürzungen in die nächste Bahn gibt es also nicht.
      function pruefen() {
        const schritte = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / 1.2));
        for (let s = 1; s <= schritte; s++) {
          const qx = px + (x - px) * s / schritte, qy = py + (y - py) * s / schritte;
          let beste = Infinity, wo = i;
          for (let k = Math.max(0, i - 10); k <= Math.min(N - 1, i + 10); k++) { const e = Math.hypot(Z[k][0] - qx, Z[k][1] - qy); if (e < beste) { beste = e; wo = k; } }
          if (beste > erlaubt) { r++; zurueck(); senden(true); return; }
          i = wo;
        }
        px = x; py = y; m = Math.max(m, i);
        if (i >= N - 4) { fertig = true; i = m = N - 1; senden(true); }
      }
      (function zeichne() {
        rahmen = requestAnimationFrame(zeichne);
        if (istA) {
          if (!beide && !fertig) { const b = ctx.live(B), ziel = b && (b.r || 0) === r && b.y != null ? b.y : Z[0][1]; y += (ziel - y) * 0.4; }
          if (!fertig && performance.now() >= frei && ctx.vergangen >= 0) pruefen();
        } else {
          const a = ctx.live(A);
          if (a) {
            if ((a.r || 0) !== r) { r = a.r; zurueck(); if (istB) senden(true); }
            else if (performance.now() >= frei) x += (a.x - x) * 0.4;
            if (!istB) { const b = ctx.live(B); if (b && b.r === r) y += (b.y - y) * 0.4; }
            i = a.i; fertig = !!a.fertig;
          }
        }
        stift.setAttribute('cx', x); stift.setAttribute('cy', y);
      })();
      function neu() {
        const z = vZiel(ctx, t), kalt = performance.now() < frei;
        alle.zeige(); flaeche.classList.toggle('eingefroren', kalt && !z);
        text.textContent = z ? 'Im Ziel nach ' + PA.sekunden(z - ctx.start) : kalt ? 'Rand berührt, zurück an den Start!' : beide ? 'Du steuerst beides' : istA ? 'Du steuerst links und rechts' : istB ? 'Du steuerst hoch und runter' : 'Hilf mit Zurufen!';
      }
      neu();
      const uhr = setInterval(neu, 100);
      return { neu, stopp() { cancelAnimationFrame(rahmen); clearInterval(takt); clearInterval(uhr); limite.stopp(); } };
    },
    dauer: () => VH_ZEIT * 1000,
    fertig: ctx => PA.leitung.rennenVorbei(ctx, vZiel),
    auswerten: ctx => PA.leitung.rennwertung(ctx, vZiel, vBeste, s => Math.round(s / (N - 1) * 100) + ' % der Strecke'),
    testspieler(ctx, s) {
      const l = ctx.live(s.id) || { i: 0, zeit: ctx.start };
      if (haupt(ctx, s.team) !== s.id || l.fertig || jetzt() - l.zeit < PA.zufall(500, 1700)) return;
      const i = Math.min(N - 1, Math.max(0, l.i + Math.round(PA.zufall(-6, 18))));
      ctx.sendeFuer(s.id, { i, zeit: jetzt(), ...(i >= N - 1 ? { fertig: true } : {}) });
    },
  };
})();
