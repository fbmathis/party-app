// KOMMANDOZENTRALE, BALANCEAKT, TURMBAU und MUSTER NACHBAUEN: Das geht nur zu zweit.
(function () {
  const { h } = PA, { haupt, echte, allein } = PA.zuzweit;
  const jetzt = () => Math.round(PA.jetzt());
  const schluss = (flaeche, n, text) => flaeche.replaceChildren(h('p.riesenzahl', null, String(n)), h('p.spieltext', null, text));

  // ==================== Kommandozentrale ====================
  // Jeder zählt nur die Treffer auf dem eigenen Handy (n). Welchen Befehl ich sehe, ergibt
  // sich aus dem n der nächsten Person: So schreibt jedes Handy nur seinen eigenen Stand.
  const KNOEPFE = 8, FOLGE = 90;
  const kreis = (ctx, t) => ctx.daten.kreis[t];
  const kn = (ctx, id) => (ctx.live(id) || {}).n || 0;
  const befehl = (ctx, id, n) => { const p = ctx.daten.pulte[id]; return PA.KOMMANDOS[p.k[Number(p.f[Math.min(FOLGE - 1, n)])]]; };
  const kSumme = (ctx, t) => kreis(ctx, t).reduce((a, id) => a + kn(ctx, id), 0);

  PA.spiele.kommando = {
    name: 'Kommandozentrale',
    regel: `Oben steht ein Befehl. Ruf ihn laut deinem Partner zu, nur er hat den Knopf dafür. Gleichzeitig ruft er dir Befehle zu, die du drücken musst. Ihr müsst nicht aufeinander warten. Drückst du falsch, bist du ${PA.KOMMANDO_STRAFE} Sekunden gesperrt und siehst auch deinen Befehl nicht. Wer in ${PA.KOMMANDO_ZEIT} Sekunden am meisten schafft, gewinnt.`,
    vorbereiten(ctx) {
      const kr = {}, pulte = {};
      ctx.teams.forEach(t => {
        const ids = PA.mischen(ctx.mitglieder(t).map(s => s.id)), namen = PA.mischen(PA.KOMMANDOS.map((_, i) => i));
        kr[t] = ids;
        ids.forEach((id, i) => {
          let f = ''; while (f.length < FOLGE) { const z = Math.floor(Math.random() * KNOEPFE); if (String(z) !== f[f.length - 1]) f += z; }
          pulte[id] = { k: namen.slice(i * KNOEPFE, (i + 1) * KNOEPFE), f };
        });
      });
      return { kreis: kr, pulte };
    },
    spielen(el, ctx) {
      const t = ctx.ich.team, kr = kreis(ctx, t), platz = kr.indexOf(ctx.ich.id);
      if (platz < 0) return null;
      const ziel = kr[(platz + 1) % kr.length], ansager = kr[(platz + kr.length - 1) % kr.length], solo = allein(ctx, t);
      const ende = ctx.start + PA.KOMMANDO_ZEIT * 1000, limite = PA.zeitlimite(PA.KOMMANDO_ZEIT, () => ende);
      let n = kn(ctx, ctx.ich.id), gesperrt = false, sperre, vorbei = false, alt = '';
      const ruf = h('p.riesenwort.ruf'), wem = h('p.spieltext'), zahl = h('p.spieltext'), hoeren = h('p.spieltext.hoeren', { hidden: !solo });
      const pult = ctx.daten.pulte[ctx.ich.id];
      const brett = h('div.pult', null, pult.k.map((k, i) => h('button', { type: 'button', onpointerdown: e => { e.preventDefault(); druecken(i); } }, PA.KOMMANDOS[k])));
      const flaeche = h('div.brettspiel.kommando', { stil: { '--team': PA.TEAMS[t].farbe } }, limite.el, h('div.rufkarte', null, wem, ruf), hoeren, brett, zahl);
      el.append(flaeche);
      function druecken(i) {
        if (gesperrt || vorbei) return;
        if (i === Number(pult.f[n])) { n++; ctx.sende({ n, zeit: jetzt() }); neu(); return; }
        gesperrt = true; brett.classList.add('gesperrt');
        sperre = setTimeout(() => { gesperrt = false; brett.classList.remove('gesperrt'); alt = ''; neu(); }, PA.KOMMANDO_STRAFE * 1000);
        neu();
      }
      function neu() {
        if (vorbei) return;
        const summe = kSumme(ctx, t) - kn(ctx, ctx.ich.id) + n;
        if (PA.jetzt() > ende) { vorbei = true; schluss(flaeche, summe, summe === 1 ? 'Befehl ausgeführt' : 'Befehle ausgeführt'); return; }
        ruf.parentElement.classList.toggle('falsch', gesperrt);
        if (gesperrt) { ruf.textContent = 'Falsch!'; wem.textContent = 'Kurz gesperrt'; return; }   // auch der eigene Befehl ist weg
        const b = befehl(ctx, ziel, ziel === ctx.ich.id ? n : kn(ctx, ziel));
        if (b !== alt) { alt = b; ruf.textContent = b; ruf.parentElement.animate([{ transform: 'scale(1.05)' }, { transform: 'scale(1)' }], 180); }
        wem.textContent = ziel === ctx.ich.id ? 'Drücke:' : `Ruf ${ctx.name(ziel)} zu:`;
        if (solo && ansager !== ctx.ich.id) hoeren.textContent = `${ctx.name(ansager)} ruft: ${befehl(ctx, ctx.ich.id, n)}!`;
        else hoeren.hidden = true;
        zahl.textContent = summe + (summe === 1 ? ' Befehl geschafft' : ' Befehle geschafft');
      }
      neu();
      const uhr = setInterval(neu, 200);
      return { neu, stopp() { clearInterval(uhr); clearTimeout(sperre); limite.stopp(); } };
    },
    dauer: () => PA.KOMMANDO_ZEIT * 1000 + 400,
    fertig: () => false,
    auswerten(ctx) {
      const werte = {};
      ctx.teams.forEach(t => { const s = kSumme(ctx, t), m = kreis(ctx, t).length; werte[t] = { wert: s / m, text: s + (s === 1 ? ' Befehl' : ' Befehle') + (m === 2 ? '' : m === 1 ? ' allein' : ' zu ' + m) }; });
      return { werte, besser: 'gross' };
    },
    testspieler(ctx, s) {
      const l = ctx.live(s.id) || { n: 0, zeit: ctx.start };
      if (ctx.daten.pulte[s.id] && ctx.vergangen < PA.KOMMANDO_ZEIT * 1000 && jetzt() - l.zeit > PA.zufall(1800, 7000)) ctx.sendeFuer(s.id, { n: l.n + 1, zeit: jetzt() });
    },
  };

  // ==================== Balanceakt ====================
  // Das Handy mit dem linken Ende rechnet die Kugel, das andere schickt nur sein Ende.
  const LINKS = 8, RECHTS = 92, OBEN = 14, UNTEN = 112;
  const bN = (ctx, t) => (ctx.live(haupt(ctx, t)) || {}).n || 0;
  PA.spiele.balance = {
    name: 'Balanceakt',
    rolle: { haupt: ['Du bewegst das linke Ende', 'Schieb den Finger hoch und runter. {p} hat das rechte Ende.'],
      andere: ['Du bewegst das rechte Ende', 'Schieb den Finger hoch und runter. {p} hat das linke Ende.'] },
    regel: `Auf einem Brett rollt eine Kugel. Eine Person hebt und senkt das linke Ende, die andere das rechte. Rollt die Kugel zusammen zu den Sternen. Fällt sie herunter, müsst ihr 3 Sekunden warten. Wer in ${PA.BALANCE_ZEIT} Sekunden am meisten Sterne sammelt, gewinnt.`,
    vorbereiten() {
      const s = [[50, 46]];
      while (s.length < 60) { const p = [Math.round(PA.zufall(20, 80)), Math.round(PA.zufall(20, 94))], l = s[s.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 24) s.push(p); }
      return { sterne: s };
    },
    spielen(el, ctx) {
      const t = ctx.ich.team, A = haupt(ctx, t), B = (ctx.mitglieder(t).find(s => s.id !== A) || {}).id, istA = A === ctx.ich.id, beide = istA && allein(ctx, t), istB = !istA && B === ctx.ich.id;
      const ende = ctx.start + PA.BALANCE_ZEIT * 1000, limite = PA.zeitlimite(PA.BALANCE_ZEIT, () => ende), farbe = PA.TEAMS[t].farbe;
      const text = h('p.spieltext'), bild = h('div.bal-bild');
      const stern = 'M0-6 1.8-1.9 6.1-1.6 2.8 1.2 3.9 5.5 0 3.1-3.9 5.5-2.8 1.2-6.1-1.6-1.8-1.9Z';
      bild.innerHTML = `<svg viewBox="0 0 100 124" aria-hidden="true"><path class="fuehrung" d="M${LINKS} ${OBEN - 6}V${UNTEN + 6}M${RECHTS} ${OBEN - 6}V${UNTEN + 6}" stroke="rgba(255,255,255,.18)" stroke-width="2" stroke-linecap="round"/><path class="stern" d="${stern}" fill="#FFC42E" stroke="#fff" stroke-width=".6"/><line class="brett" stroke="${farbe}" stroke-width="3.4" stroke-linecap="round"/><circle class="gl" cx="${LINKS}" r="4.6"/><circle class="gr" cx="${RECHTS}" r="4.6"/><circle class="kugel" r="4.2" fill="#fff"/></svg>`;
      const svg = bild.firstChild, q = k => svg.querySelector(k), brett = q('.brett'), kugel = q('.kugel'), st = q('.stern'), gl = q('.gl'), gr = q('.gr');
      const mein = [istA, istB || beide];
      [gl, gr].forEach((g, i) => { g.setAttribute('fill', mein[i] ? farbe : '#8D91B5'); g.setAttribute('stroke', mein[i] ? '#fff' : 'none'); g.setAttribute('stroke-width', 1.4); });
      const flaeche = h('div.brettspiel.bal', null, limite.el, text, bild, h('p.spieltext.leise', null, beide ? 'Linke Hälfte: linkes Ende. Rechte Hälfte: rechtes Ende.' : istA || istB ? 'Finger irgendwo hoch und runter schieben' : 'Du schaust zu'));
      el.append(flaeche);

      const a0 = ctx.live(A) || {}, b0 = ctx.live(B) || {};
      let yl = a0.y ?? 62, yr = (beide ? a0.b : b0.y) ?? 62, x = a0.x ?? 50, v = 0, n = a0.n || 0, zeit = a0.zeit || 0, fall = 0, fallEnde = 0, tief = 0, alt = performance.now(), rahmen, gesendet = '', vorbei = false;
      const finger = new Map(), klemme = y => Math.max(OBEN, Math.min(UNTEN, y));
      flaeche.addEventListener('pointerdown', e => { e.preventDefault(); flaeche.setPointerCapture(e.pointerId); const links = beide ? e.clientX < innerWidth / 2 : istA; finger.set(e.pointerId, { y: e.clientY, links }); });
      flaeche.addEventListener('pointermove', e => {
        const f = finger.get(e.pointerId); if (!f) return;
        const d = (e.clientY - f.y) / svg.getScreenCTM().a; f.y = e.clientY;
        if (f.links && istA) yl = klemme(yl + d); else if (!f.links && (istB || beide)) yr = klemme(yr + d);
      });
      ['pointerup', 'pointercancel'].forEach(k => flaeche.addEventListener(k, e => finger.delete(e.pointerId)));
      const rund = z => Math.round(z * 10) / 10;
      const takt = (istA || istB) && setInterval(() => {
        const w = istA ? { x: rund(x), y: rund(yl), n, f: fall ? fallEnde : 0, zeit, ...(beide ? { b: rund(yr) } : {}) } : { y: rund(yr) }, k = JSON.stringify(w);
        if (k !== gesendet && !vorbei) { gesendet = k; ctx.sende(w); }
      }, 80);
      const hoehe = px => yl + (yr - yl) * (px - LINKS) / (RECHTS - LINKS);
      function rechnen(dt, zeitpunkt) {
        if (fall) { tief += 130 * dt; if (zeitpunkt > fall) { fall = 0; tief = 0; x = 50; v = 0; } return; }
        const steigung = (yr - yl) / (RECHTS - LINKS);
        v = (v + 105 * steigung / Math.hypot(1, steigung) * dt) * Math.exp(-0.7 * dt); x += v * dt;
        if (x < LINKS - 3 || x > RECHTS + 3) { fall = zeitpunkt + PA.BALANCE_STRAFE * 1000; fallEnde = Math.round(jetzt() + PA.BALANCE_STRAFE * 1000); if (navigator.vibrate) navigator.vibrate(90); return; }
        const s = ctx.daten.sterne[n % ctx.daten.sterne.length];
        if (Math.hypot(x - s[0], hoehe(x) - 6 - s[1]) < 9) { n++; zeit = jetzt(); }
      }
      (function zeichne(z) {
        rahmen = requestAnimationFrame(zeichne);
        const nun = performance.now(), dt = Math.min(0.05, (nun - alt) / 1000); alt = nun;
        if (vorbei) return;
        const a = ctx.live(A), b = ctx.live(B);
        if (istA) { if (!beide && b) yr += (b.y - yr) * 0.35; if (ctx.vergangen > 0) rechnen(dt, nun); }
        else if (a) {
          yl += (a.y - yl) * 0.35; if (!istB && b) yr += (b.y - yr) * 0.35;
          x += (a.x - x) * (Math.abs(a.x - x) > 25 ? 1 : 0.35); n = a.n; tief = a.f ? tief + 130 * dt : 0;
        }
        const s = ctx.daten.sterne[n % ctx.daten.sterne.length];
        brett.setAttribute('x1', LINKS); brett.setAttribute('x2', RECHTS); brett.setAttribute('y1', yl); brett.setAttribute('y2', yr); gl.setAttribute('cy', yl); gr.setAttribute('cy', yr);
        kugel.setAttribute('cx', x); kugel.setAttribute('cy', hoehe(Math.max(LINKS, Math.min(RECHTS, x))) - 6 + tief); st.setAttribute('transform', `translate(${s[0]} ${s[1]})`);
      })();
      function neu() {
        if (vorbei) return;
        if (PA.jetzt() > ende) { vorbei = true; const m = istA ? n : bN(ctx, t); schluss(flaeche, m, m === 1 ? 'Stern gesammelt' : 'Sterne gesammelt'); return; }
        const f = istA ? (fall ? fallEnde : 0) : (ctx.live(A) || {}).f;
        text.classList.toggle('sturz', !!f);
        if (f) { text.textContent = 'Heruntergefallen! ' + Math.max(1, Math.min(3, Math.ceil((f - PA.jetzt()) / 1000))); return; }
        text.textContent = (n === 1 ? '1 Stern' : n + ' Sterne') + ', ' + (beide ? 'du bewegst beide Enden' : istA ? 'du bewegst links' : istB ? 'du bewegst rechts' : 'hilf mit Zurufen');
      }
      neu();
      const uhr = setInterval(neu, 150);
      return { neu, stopp() { cancelAnimationFrame(rahmen); clearInterval(takt); clearInterval(uhr); limite.stopp(); } };
    },
    dauer: () => PA.BALANCE_ZEIT * 1000 + 400,
    fertig: () => false,
    auswerten(ctx) {
      const werte = {};
      ctx.teams.forEach(t => { const l = ctx.live(haupt(ctx, t)) || {}, n = l.n || 0; werte[t] = { wert: n ? n * 1e6 - (l.zeit - ctx.start) : 0, text: n === 1 ? '1 Stern' : n + ' Sterne' }; });   // bei Gleichstand das schnellere Team
      return { werte, besser: 'gross' };
    },
    testspieler(ctx, s) {
      const l = ctx.live(s.id) || { n: 0, zeit: ctx.start };
      if (haupt(ctx, s.team) !== s.id || ctx.vergangen > PA.BALANCE_ZEIT * 1000 || jetzt() - l.zeit < PA.zufall(2500, 9000)) return;
      ctx.sendeFuer(s.id, { n: l.n + 1, zeit: jetzt(), x: 50, y: 62 });
    },
  };

  // ==================== Turmbau ====================
  // Wer dran ist, lässt fallen und schreibt danach den ganzen Turm in seinen eigenen Stand.
  // Es gilt immer der Stand mit den meisten Blöcken.
  const BODEN = [26, 48], TURM_ZEIT = PA.TURM_ZEIT;
  const bauer = (ctx, t) => { const e = echte(ctx, t); return (e.length ? e : ctx.mitglieder(t)).map(s => s.id).sort(); };
  const turm = (ctx, t) => ctx.mitglieder(t).map(s => ctx.live(s.id)).filter(l => l && l.b).sort((a, b) => b.k - a.k)[0] || { k: 0, b: [BODEN.join()], t0: ctx.start, erst: true };
  const lesen = b => b.split(',').map(Number);
  const amZug = (ctx, t, s) => { const l = bauer(ctx, t); return l[(s.k + ctx.daten.erster) % l.length]; };
  const periode = k => Math.max(1250, 2900 - 110 * k);
  // Mitte des schwingenden Blocks zu einer Zeit
  const schwung = (s, zeit) => 50 - (s.k % 2 ? -1 : 1) * 46 * Math.cos(2 * Math.PI * Math.max(0, zeit - s.t0) / periode(s.k));
  function fallen(s, zeit, fehler = 0) {
    const [l, w] = lesen(s.b[s.b.length - 1]), roh = schwung(s, zeit) + fehler - w / 2;
    if (Math.abs(roh - l) < 1.6) return { k: s.k + 1, b: [...s.b, `${l},${w},${l}`], t0: jetzt() + 350, genau: 1 };   // fast perfekt: nichts abschneiden
    const von = Math.max(l, roh), bis = Math.min(l + w, roh + w), r = z => Math.round(z * 10) / 10;
    return bis - von < 1 ? { ...s, erst: null, k: s.k + 0.5, weg: `${r(roh)},${w}`, fertig: true } : { k: s.k + 1, b: [...s.b, `${r(von)},${r(bis - von)},${r(roh)}`], t0: jetzt() + 350 };
  }
  const tHoehe = (ctx, t) => Math.floor(turm(ctx, t).k);

  PA.spiele.turm = {
    name: 'Turmbau',
    regel: `Ein Block schwingt hin und her. Tippt, um ihn auf den Turm fallen zu lassen, immer abwechselnd. Was übersteht, wird abgeschnitten, euer Turm wird also immer schmaler. Trefft ihr ihn gar nicht mehr, ist Schluss. Der höchste Turm gewinnt. Ihr habt ${TURM_ZEIT} Sekunden.`,
    vorbereiten: () => ({ erster: Math.floor(Math.random() * 2) }),
    spielen(el, ctx) {
      const t = ctx.ich.team, farbe = PA.TEAMS[t].farbe, ende = ctx.start + TURM_ZEIT * 1000, limite = PA.zeitlimite(TURM_ZEIT, () => ende);
      const text = h('p.spieltext.gross'), leinwand = h('canvas'), hoch = h('b'), feld = h('div.turm-feld', null, leinwand);
      const flaeche = h('div.brettspiel.turm', { onpointerdown: tippen }, limite.el, h('p.malkopf', null, hoch, ' Blöcke hoch'), feld, text);
      el.append(flaeche);
      const g = leinwand.getContext('2d');
      let eigener = null, rahmen, kamera = 0, letzteK = -1, stueck = null, blitz = 0;
      const stand = () => { const s = turm(ctx, t); return eigener && eigener.k > s.k ? eigener : s; };
      const vorbei = s => s.fertig || PA.jetzt() > ende;
      function tippen(e) {
        e.preventDefault();
        const s = stand(), zeit = PA.jetzt() - (performance.now() - PA.tippzeit(e));
        if (vorbei(s) || amZug(ctx, t, s) !== ctx.ich.id || zeit < s.t0) return;
        eigener = fallen(s, zeit); ctx.sende({ ...eigener, zeit: jetzt() }); neu();
      }
      function neu() {
        const s = stand(), k = Math.floor(s.k), v = vorbei(s), dran = amZug(ctx, t, s);
        hoch.textContent = k;
        text.textContent = s.fertig ? 'Daneben! Euer Turm ist fertig.' : v ? 'Zeit um!' : dran === ctx.ich.id ? 'Du bist dran!' : ctx.name(dran) + ' ist dran';
        text.classList.toggle('dran', !v && dran === ctx.ich.id);
        if (s.k !== letzteK) {                    // abgeschnittenes Stück herunterfallen lassen
          if (letzteK >= 0 && s.k > letzteK) {
            const [l, w, roh] = lesen(s.b[s.b.length - 1]), vw = s.fertig ? 0 : lesen(s.b[s.b.length - 2] || s.b[0])[1];
            if (s.fertig && s.weg) { const [a, b] = lesen(s.weg); stueck = { l: a, w: b, k: k + 1, t: performance.now() }; }
            else if (!s.genau && vw - w > 0.3) stueck = { l: roh < l ? roh : l + w, w: vw - w, k, t: performance.now() };
            if (s.genau) blitz = performance.now();
          }
          letzteK = s.k;
        }
      }
      (function bild() {
        rahmen = requestAnimationFrame(bild);
        const r = feld.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
        if (leinwand.width !== Math.round(r.width * d) || leinwand.height !== Math.round(r.height * d)) { leinwand.width = Math.round(r.width * d); leinwand.height = Math.round(r.height * d); }
        const m = leinwand.width / 100, hh = 7 * m, s = stand(), k = Math.floor(s.k), passen = Math.max(3, Math.floor(leinwand.height / hh) - 4);
        kamera += (Math.max(0, k - passen) - kamera) * 0.12;
        const y = i => leinwand.height - (i - kamera + 1) * hh;
        const block = (l, w, i, f) => { g.fillStyle = f; g.fillRect(l * m, y(i) + 1, w * m, hh - 2); };
        g.clearRect(0, 0, leinwand.width, leinwand.height);
        s.b.forEach((b, i) => { const [l, w] = lesen(b); block(l, w, i, i ? farbe : '#8D91B5'); if (i % 2 && i) { g.fillStyle = 'rgba(27,31,75,.14)'; g.fillRect(l * m, y(i) + 1, w * m, hh - 2); } });
        const nun = performance.now();
        if (nun - blitz < 300) { const [l, w] = lesen(s.b[s.b.length - 1]); g.globalAlpha = 1 - (nun - blitz) / 300; block(l, w, s.b.length - 1, '#fff'); g.globalAlpha = 1; }
        if (stueck) { const a = (nun - stueck.t) / 1000; if (a > 0.9) stueck = null; else { g.globalAlpha = 1 - a; g.fillStyle = farbe; g.fillRect(stueck.l * m, y(stueck.k) + 1 + a * a * 90 * m, stueck.w * m, hh - 2); g.globalAlpha = 1; } }
        if (!vorbei(s)) { const w = lesen(s.b[s.b.length - 1])[1]; block(schwung(s, PA.jetzt()) - w / 2, w, k + 2, amZug(ctx, t, s) === ctx.ich.id ? '#fff' : '#B9BDDC'); }
      })();
      neu();
      const uhr = setInterval(neu, 150);
      return { neu, stopp() { cancelAnimationFrame(rahmen); clearInterval(uhr); limite.stopp(); } };
    },
    dauer: () => TURM_ZEIT * 1000 + 400,
    fertig: ctx => ctx.teams.every(t => turm(ctx, t).fertig),
    auswerten(ctx) {
      const werte = {};
      ctx.teams.forEach(t => { const n = tHoehe(ctx, t); werte[t] = { wert: n, text: n === 1 ? '1 Block' : n + ' Blöcke' }; });
      return { werte, besser: 'gross' };
    },
    testspieler(ctx, sp) {
      const s = turm(ctx, sp.team);
      if (s.fertig || ctx.vergangen > TURM_ZEIT * 1000 || amZug(ctx, sp.team, s) !== sp.id || PA.jetzt() < s.t0 + periode(s.k) / 4 + (sp.id.charCodeAt(5) % 3) * 300) return;
      const [l, w] = lesen(s.b[s.b.length - 1]), ab = schwung(s, PA.jetzt()) - (l + w / 2);
      if (Math.abs(ab) < 6) ctx.sendeFuer(sp.id, { ...fallen(s, PA.jetzt(), PA.zufall(-3, 3)), zeit: jetzt() });
    },
  };

  // ==================== Muster nachbauen ====================
  const FARBEN = [['Rot', '#EE3B43'], ['Gelb', '#FFC42E'], ['Grün', '#2FC277'], ['Blau', '#4A8DFF']], STUFEN = [[3, 5], [3, 7], [4, 9]], MUSTER_ZEIT = 120;   // Seitenlänge, Anzahl Felder
  const leer = n => '-'.repeat(n * n);
  const mStand = (ctx, t) => ctx.live(haupt(ctx, t)) || { i: 0, f: leer(STUFEN[0][0]) };
  const mZiel = (ctx, t) => { const l = mStand(ctx, t); return l.i >= STUFEN.length ? l.zeit : null; };
  const richtige = (f, m) => [...m].filter((c, i) => c !== '-' && f[i] === c).length;
  const mFort = (ctx, t) => { const l = mStand(ctx, t); return l.i >= STUFEN.length ? l.i : l.i + 0.9 * richtige(l.f, ctx.daten.muster[t][l.i]) / STUFEN[l.i][1]; };

  PA.spiele.muster = {
    name: 'Muster nachbauen', bilder: 2,
    rolle: { haupt: ['Du baust nach', '{p} beschreibt dir das Muster. Tippe zuerst auf die Farbe, dann auf das Feld.'],
      andere: ['Du beschreibst das Muster', 'Sag {p}, welche Farbe auf welches Feld kommt.'] },
    regel: `Eine Person sieht ein Muster aus farbigen Feldern und beschreibt es. Die andere baut es nach. Wer beschreibt, sieht live mit und kann korrigieren. Stimmt alles, kommt sofort das nächste. Wer zuerst ${STUFEN.length} Muster schafft, gewinnt. Nicht aufs andere Handy schauen!`,
    vorbereiten(ctx) {
      // Alle Teams haben gleich schwierige Muster: gespiegelt, gedreht und mit anderen Farben.
      // Die Form wird so gewählt, dass sie bei keinen zwei Teams gleich aussieht.
      const muster = {}; ctx.teams.forEach(t => { muster[t] = []; });
      const farben = [];                          // für jedes Team eine andere Zuordnung
      while (farben.length < ctx.teams.length) { const f = PA.mischen([0, 1, 2, 3]).join(''); if (!farben.includes(f)) farben.push(f); }
      STUFEN.forEach(([n, felder]) => {
        let alle;
        do {
          const z = Array(n * n).fill(-1);
          PA.mischen(Array.from({ length: n * n }, (_, i) => i)).slice(0, felder).forEach((p, k) => { z[p] = k < 4 ? k : Math.floor(Math.random() * 4); });
          alle = ctx.teams.map((t, k) => Array.from({ length: n * n }, (_, i) => {
            let x = i % n, y = Math.floor(i / n);
            if (k & 4) [x, y] = [y, x];
            const c = z[(k & 1 ? n - 1 - x : x) + (k & 2 ? n - 1 - y : y) * n];
            return c < 0 ? '-' : farben[k][c];
          }).join(''));
        } while (new Set(alle.map(m => m.replace(/\d/g, 'x'))).size < alle.length);
        ctx.teams.forEach((t, k) => { muster[t].push(alle[k]); });
      });
      return { muster };
    },
    spielen(el, ctx) {
      const t = ctx.ich.team, baut = haupt(ctx, t) === ctx.ich.id, sieht = !baut || allein(ctx, t), muster = ctx.daten.muster[t];
      const limite = PA.zeitlimite(MUSTER_ZEIT, () => ctx.start + MUSTER_ZEIT * 1000), alle = PA.standbalken(ctx, t, x => mFort(ctx, x), STUFEN.length);
      const text = h('p.spieltext'), inhalt = h('div.muster-inhalt'), flaeche = h('div.brettspiel.muster', { stil: { '--team': PA.TEAMS[t].farbe } }, limite.el, alle.el, text, inhalt);
      el.append(flaeche);
      const st = mStand(ctx, t);
      let i = st.i, f = st.f, pinsel = 0, alt = -1, zellen = [], ziele = [];
      const raster = (n, klasse, bauen) => h('div.raster' + klasse, { stil: { '--n': n } }, Array.from({ length: n * n }, (_, k) => bauen(k)));
      const faerbe = (z, c) => { z.style.background = c === '-' ? '' : FARBEN[c][1]; };
      const toepfe = [...FARBEN.map(([name, c], k) => h('button', { type: 'button', 'aria-label': name, stil: { background: c }, onpointerdown: e => { e.preventDefault(); waehlen(k); } })),
        h('button.radierer', { type: 'button', onpointerdown: e => { e.preventDefault(); waehlen('-'); } }, 'leer')];
      function waehlen(k) { pinsel = k; toepfe.forEach((b, j) => b.setAttribute('aria-pressed', String(j === (k === '-' ? 4 : k)))); }
      function malen(k) {
        if (i >= STUFEN.length) return;
        f = f.slice(0, k) + (f[k] === String(pinsel) ? '-' : pinsel) + f.slice(k + 1);   // gleiche Farbe nochmals: wieder leer
        if (f === muster[i]) { i++; f = i < STUFEN.length ? leer(STUFEN[i][0]) : ''; if (navigator.vibrate) navigator.vibrate(60); }
        ctx.sende({ i, f, zeit: jetzt() }); neu();
      }
      function neu() {
        if (!baut) ({ i, f } = mStand(ctx, t));
        const z = i >= STUFEN.length ? mZiel(ctx, t) || jetzt() : null;
        alle.zeige();
        text.textContent = z ? 'Alle Muster geschafft nach ' + PA.sekunden(z - ctx.start) : `Muster ${i + 1} von ${STUFEN.length}`;
        if (i !== alt) {
          alt = i;
          if (z) { inhalt.replaceChildren(); return; }
          const n = STUFEN[i][0];
          zellen = Array.from({ length: n * n }, (_, k) => baut ? h('button', { type: 'button', 'aria-label': 'Feld ' + (k + 1), onpointerdown: e => { e.preventDefault(); malen(k); } }) : h('i'));
          ziele = sieht ? [...muster[i]].map(c => { const q = h('i'); faerbe(q, c); return q; }) : [];
          inhalt.replaceChildren(...[
            sieht && h('div.muster-ziel' + (baut ? '.klein' : ''), null, h('p.spieltext', null, baut ? 'Das ist das Muster' : 'Beschreibe dieses Muster'), raster(n, '', k => ziele[k])),
            h('div.muster-bau' + (baut ? '' : '.klein'), null, !baut && h('p.spieltext', null, 'So weit ist ' + ctx.name(haupt(ctx, t))), raster(n, '', k => zellen[k])),
            baut && h('div.farbtoepfe', null, toepfe),
          ].filter(Boolean));
        }
        if (!z) [...f].forEach((c, k) => zellen[k] && faerbe(zellen[k], c));
      }
      waehlen(0); neu();
      return { neu, stopp: limite.stopp };
    },
    dauer: () => MUSTER_ZEIT * 1000,
    fertig: ctx => PA.leitung.rennenVorbei(ctx, mZiel),
    auswerten: ctx => PA.leitung.rennwertung(ctx, mZiel, mFort, s => Math.floor(s) + ' von ' + STUFEN.length + ' Mustern'),
    testspieler(ctx, s) {
      const l = ctx.live(s.id) || { i: 0, zeit: ctx.start };
      if (haupt(ctx, s.team) !== s.id || l.i >= STUFEN.length || jetzt() - l.zeit < PA.zufall(9000, 60000)) return;
      const i = l.i + 1; ctx.sendeFuer(s.id, { i, f: i < STUFEN.length ? leer(STUFEN[i][0]) : '', zeit: jetzt() });
    },
  };
})();
