// PONG IM FÜNFECK: Jede Kante gehört einem Team, beide Partner haben einen Schläger darauf.
// Die zwei Schläger können nicht aneinander vorbei.
//
// So bleibt es trotz Verzögerung fair: Der Ball fliegt immer geradeaus. In der Datenbank
// steht nur seine Bahn (Ecken mit Uhrzeit), und jedes Handy rechnet selbst aus, wo er gerade
// ist. Ob ein Schläger trifft, entscheidet das Handy, dem der Schläger gehört.
//
// Bis zum ersten verlorenen Leben ist ein Ball im Spiel, danach immer zwei. Jeder hat seinen eigenen
// Platz in der Datenbank (baelle/b0, baelle/b1). Neue Bälle gibt es erst, wenn alle draussen sind.
(function () {
  const { h } = PA;
  const LIMITE = PA.PONG_ZEIT, BALL = 0.045, GNADE = 400, PAUSE = 2200;    // GNADE: so lange wartet die Leitung auf einen Treffer
  const runden = x => Math.round(x * 1e4) / 1e4;

  // ---------- Spielfeld ----------
  // Ecken pro Anzahl Teams, und welche Seite welchem Team gehört. Freie Seiten sind Wände.
  const FORM = { 2: [4, [0, 2]], 3: [6, [0, 2, 4]], 4: [4, [0, 1, 2, 3]], 5: [5, [0, 1, 2, 3, 4]] };
  function feld(ctx) {
    const teams = ctx.daten.teams, [ecken, belegt] = FORM[teams.length];
    const innen = Math.cos(Math.PI / ecken), laenge = 2 * Math.sin(Math.PI / ecken);
    const seiten = Array.from({ length: ecken }, (_, i) => {
      const w = Math.PI / 2 + i * 2 * Math.PI / ecken, k = belegt.indexOf(i);   // Seite 0 liegt unten
      return { w, nx: Math.cos(w), ny: Math.sin(w), tx: Math.sin(w), ty: -Math.cos(w), team: k < 0 ? null : teams[k] };
    });
    return { ecken, innen, laenge, seiten, seiteVon: t => seiten.findIndex(s => s.team === t) };
  }
  // Breite eines Schlägers als Anteil der Kante
  const breite = (ctx, t) => ({ 1: 0.3, 2: 0.2 })[ctx.daten.reihenfolge[t].length] || 0.14;
  const lebt = (ctx, t) => t != null && ctx.daten.leben[t] > 0;
  // Startplatz: gleichmässig verteilt, von links nach rechts
  const startplatz = (ctx, t, i) => (i + 0.5) / ctx.daten.reihenfolge[t].length;
  const platz = (ctx, t, i) => { const l = ctx.live(ctx.daten.reihenfolge[t][i]); return l ? l.s : startplatz(ctx, t, i); };

  // Bahn des Balls ab einem Punkt, bis er bei einer lebenden Kante ankommt. Wände spiegeln ihn.
  function bahn(F, lebendig, x, y, w, tempo, zeit) {
    const punkte = [[runden(x), runden(y), Math.round(zeit)]];
    let dx = Math.cos(w), dy = Math.sin(w);
    for (let n = 0; n < 14; n++) {
      let weg = Infinity, seite = -1;
      F.seiten.forEach((s, i) => {
        const zu = dx * s.nx + dy * s.ny, d = (F.innen - BALL - (x * s.nx + y * s.ny)) / zu;
        if (zu > 1e-6 && d < weg) { weg = d; seite = i; }
      });
      weg = Math.max(weg, 0);
      x += dx * weg; y += dy * weg; zeit += weg / tempo * 1000;
      punkte.push([runden(x), runden(y), Math.round(zeit)]);
      const s = F.seiten[seite];
      if (lebendig(s.team)) return { punkte, seite, stelle: runden((x * s.tx + y * s.ty) / F.laenge + 0.5), richtung: runden(Math.atan2(dy, dx)), tempo };
      const p = 2 * (dx * s.nx + dy * s.ny); dx -= p * s.nx; dy -= p * s.ny;
    }
    return null;                                  // hängt zwischen Wänden fest
  }
  function anspiel(F, lebendig, zeit, tempo, meiden) {
    for (let i = 0; i < 40; i++) {
      const b = bahn(F, lebendig, 0, 0, Math.random() * 2 * Math.PI, tempo, zeit);
      // Nicht direkt in die Ecke, und nach einem Tor zuerst zu jemand anderem
      if (b && b.stelle > 0.12 && b.stelle < 0.88 && (i > 25 || !meiden.includes(F.seiten[b.seite].team))) return b;
    }
    return bahn(F, lebendig, 0, 0, F.seiten.find(s => lebendig(s.team)).w, tempo, zeit);
  }
  // Zwei Bälle fliegen zuerst zu verschiedenen Teams. nr zählt pro Ball weiter, damit jede Bahn eindeutig ist.
  function neueBaelle(F, lebendig, zeit, tempo, satz, anzahl, meiden) {
    const l = {};
    let nicht = meiden == null ? [] : [meiden];
    for (let i = 0; i < anzahl; i++) { const b = anspiel(F, lebendig, zeit, tempo, nicht); l['b' + i] = { ...b, nr: satz * 1000 + 1 }; nicht = [F.seiten[b.seite].team]; }
    return l;
  }
  const baelle = ctx => Object.entries(ctx.daten.baelle || {}).filter(([, b]) => b);
  // Wo ist der Ball, und wohin fliegt er gerade?
  function lage(b, jetzt) {
    const p = b.punkte;
    let i = 1; while (i < p.length - 1 && jetzt > p[i][2]) i++;
    const [x0, y0, t0] = p[i - 1], [x1, y1, t1] = p[i], a = Math.max(0, Math.min(1, (jetzt - t0) / Math.max(1, t1 - t0)));
    return { x: x0 + (x1 - x0) * a, y: y0 + (y1 - y0) * a, w: Math.atan2(y1 - y0, x1 - x0) };
  }
  // Abprall: Je weiter aussen am Schläger, desto schräger
  function abprall(ctx, F, b, mitte, br) {
    const s = F.seiten[b.seite], [x, y, zeit] = b.punkte[b.punkte.length - 1];
    const seitlich = Math.cos(b.richtung) * s.tx + Math.sin(b.richtung) * s.ty;
    const aussen = Math.max(-1, Math.min(1, (b.stelle - mitte) / (br / 2)));
    const w = Math.max(-1.05, Math.min(1.05, 0.35 * Math.asin(Math.max(-1, Math.min(1, seitlich))) + 0.85 * aussen + PA.zufall(-0.06, 0.06)));
    const dx = -s.nx * Math.cos(w) + s.tx * Math.sin(w), dy = -s.ny * Math.cos(w) + s.ty * Math.sin(w);
    const neu = bahn(F, t => lebt(ctx, t), x, y, Math.atan2(dy, dx), Math.min(PA.PONG_TEMPO * 2.4, b.tempo * 1.05), zeit);
    return neu && { ...neu, nr: b.nr + 1 };
  }
  const ankunft = b => b.punkte[b.punkte.length - 1][2];
  const trifft = (b, mitte, br) => Math.abs(b.stelle - mitte) <= br / 2 + 0.03;
  // Erlaubter Bereich eines Schlägers: zwischen den Nachbarn. Wer schon klemmt, bleibt stehen.
  function begrenzen(ctx, t, i, jetzt, wunsch) {
    const br = breite(ctx, t), n = ctx.daten.reihenfolge[t].length;
    let min = br * (i + 0.5), max = 1 - br * (n - i - 0.5);
    if (i > 0) min = Math.max(min, Math.min(jetzt, platz(ctx, t, i - 1) + br));
    if (i < n - 1) max = Math.min(max, Math.max(jetzt, platz(ctx, t, i + 1) - br));
    return Math.max(min, Math.min(max, wunsch));
  }

  PA.spiele.pong = {
    name: 'Pong',
    regel: `Eure Kante liegt immer unten. Beide haben einen Schläger, bewegt ihn mit dem Daumen im Streifen unter dem Feld. Ihr kommt nicht aneinander vorbei! Fliegt ein Ball an euch vorbei, verliert ihr eines von 3 Leben. Sobald ein Team eines verloren hat, fliegen immer zwei Bälle. Wer keine Leben mehr hat, ist raus. Nach ${PA.PONG_ZEIT} Sekunden gewinnt, wer am meisten Leben hat.`,

    vorbereiten(ctx, start) {
      const teams = PA.mischen(ctx.teams), reihenfolge = {}, leben = { x: 0 };
      teams.forEach(t => { reihenfolge[t] = PA.mischen(ctx.mitglieder(t).map(s => s.id)); leben[t] = PA.PONG_LEBEN; });
      const F = feld({ daten: { teams } });
      return { teams, reihenfolge, leben, raus: { x: 0 }, satz: 1, baelle: neueBaelle(F, t => t != null, start + 800, PA.PONG_TEMPO, 1, 1) };
    },

    // Nur die Leitung: Tore zählen und für die Testspieler abprallen lassen
    takt(ctx) {
      const F = feld(ctx), jetzt = PA.jetzt();
      if (this.spiel !== ctx.start) { this.spiel = ctx.start; this.erledigt = {}; }
      for (const [k, b] of baelle(ctx)) {
        const { leben, raus, satz } = ctx.daten, t = F.seiten[b.seite].team;
        if (this.erledigt[k] >= b.nr || jetzt < ankunft(b)) continue;
        const r = ctx.daten.reihenfolge[t], i = r.findIndex((id, i) => trifft(b, platz(ctx, t, i), breite(ctx, t)));
        const person = i >= 0 && ctx.mitglieder(t).find(s => s.id === r[i]);
        if (person && person.test && lebt(ctx, t)) {
          this.erledigt[k] = b.nr;
          ctx.schreibe('baelle/' + k, abprall(ctx, F, b, platz(ctx, t, i), breite(ctx, t)));
          continue;
        }
        if (jetzt < ankunft(b) + GNADE) continue;
        // Tor: Dieser Ball ist draussen
        this.erledigt[k] = b.nr;
        const neu = { ...leben, [t]: Math.max(0, leben[t] - 1) }, lebendig = x => x != null && neu[x] > 0, da = ctx.daten.teams.filter(lebendig).length;
        const w = { 'lage/daten/leben': neu, 'lage/daten/tor': { t, zeit: Math.round(jetzt) }, ['lage/daten/baelle/' + k]: null };
        if (!neu[t] && leben[t]) w['lage/daten/raus'] = { ...raus, [t]: Object.keys(raus).length };
        const andere = baelle(ctx).filter(([x]) => x !== k);
        if (da > 1 && !andere.length) {           // alle draussen: Pause, dann zwei neue
          const l = neueBaelle(F, lebendig, jetzt + PAUSE, PA.PONG_TEMPO * (1 + 0.7 * ctx.vergangen / LIMITE / 1000), satz + 1, 2, t);
          w['lage/daten/satz'] = satz + 1; w['lage/daten/baelle'] = l; delete w['lage/daten/baelle/' + k];
        } else if (da > 1 && !neu[t]) {           // Fliegt der andere Ball zu diesem Team, wird dessen Kante für ihn zur Wand
          andere.filter(([, x]) => F.seiten[x.seite].team === t).forEach(([x, c]) => {
            const o = lage(c, jetzt), neuB = bahn(F, lebendig, o.x, o.y, o.w, c.tempo, jetzt);
            w['lage/daten/baelle/' + x] = neuB && { ...neuB, nr: c.nr + 1 };
          });
        }
        PA.leitung.aendere(w);
        return;                                   // der andere Ball kommt im nächsten Takt dran, mit frischen Daten
      }
      // Sollte je kein Ball mehr da sein (zum Beispiel festgeklemmt), gibt es neue
      const lebendig = x => lebt(ctx, x);
      if (!baelle(ctx).length && ctx.daten.teams.filter(lebendig).length > 1 && jetzt > (ctx.daten.tor || {}).zeit + 1500)
        PA.leitung.aendere({ 'lage/daten/satz': ctx.daten.satz + 1, 'lage/daten/baelle': neueBaelle(F, lebendig, jetzt + PAUSE, PA.PONG_TEMPO, ctx.daten.satz + 1, 2) });
    },

    spielen(el, ctx) {
      const F = feld(ctx), wir = ctx.ich.team, seite = F.seiteVon(wir), ich = ctx.daten.reihenfolge[wir].indexOf(ctx.ich.id);
      if (ich < 0) return null;
      const limite = PA.zeitlimite(LIMITE, () => ctx.start + LIMITE * 1000);
      const leinwand = h('canvas'), text = h('p.pong-text'), griff = h('i');
      const streifen = h('div.pong-streifen', { stil: { background: PA.TEAMS[wir].farbe } }, griff, h('span', null, 'Hier schieben'));
      const buehne = h('div.pong-feld', null, leinwand, text);
      el.append(h('div.pong', null, limite.el, buehne, streifen));

      let s = platz(ctx, wir, ich), gesendet = null, wunsch = null, rahmen, geprueft = {};
      const br = breite(ctx, wir);
      // Der ganze Streifen steht für die ganze Kante: links im Streifen = links an der Kante
      function bewegen(e) {
        const r = streifen.getBoundingClientRect();
        wunsch = (e.clientX - r.left - 14) / (r.width - 28);
      }
      streifen.addEventListener('pointerdown', e => { e.preventDefault(); streifen.setPointerCapture(e.pointerId); streifen.classList.add('benutzt'); bewegen(e); });
      streifen.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') bewegen(e); });
      const takt = setInterval(() => { const x = runden(s); if (x !== gesendet && lebt(ctx, wir)) { gesendet = x; ctx.sende({ s: x }); } }, 90);

      const g = leinwand.getContext('2d');
      let B = 0, H = 0, R = 0, mx = 0, my = 0;
      function masse() {
        const d = Math.min(devicePixelRatio || 1, 2), r = buehne.getBoundingClientRect();
        B = r.width; H = r.height; leinwand.width = B * d; leinwand.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
        const oben = F.ecken % 2 ? 1 : F.innen, breit = Math.max(...F.seiten.map((_, i) => Math.abs(Math.sin(Math.PI / F.ecken + i * 2 * Math.PI / F.ecken))));
        R = Math.min((B - 44) / (2 * breit), (H - 44) / (oben + F.innen));
        mx = B / 2; my = (H - R * (oben + F.innen)) / 2 + R * oben;
      }
      masse(); addEventListener('resize', masse);
      // Drehen, damit die eigene Kante unten liegt
      const dreh = -seite * 2 * Math.PI / F.ecken, dc = Math.cos(dreh), ds = Math.sin(dreh);
      const auf = (x, y) => [mx + (x * dc - y * ds) * R, my + (x * ds + y * dc) * R];
      const anKante = (k, p, hoehe) => { const l = (p - 0.5) * F.laenge; return auf(k.nx * (F.innen + hoehe) + k.tx * l, k.ny * (F.innen + hoehe) + k.ty * l); };
      const linie = (a, b, farbe, dicke) => { g.strokeStyle = farbe; g.lineWidth = dicke; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };

      // Gezeigte Schläger der anderen gleiten weich zum gemeldeten Ort
      const gezeigt = {};
      const weich = (id, ziel) => (gezeigt[id] = gezeigt[id] == null ? ziel : gezeigt[id] + (ziel - gezeigt[id]) * 0.35);
      function ballort(b, jetzt) {
        const p = b.punkte;
        if (jetzt <= p[0][2]) return [p[0][0], p[0][1]];
        for (let i = 1; i < p.length; i++) if (jetzt <= p[i][2]) {
          const a = (jetzt - p[i - 1][2]) / Math.max(1, p[i][2] - p[i - 1][2]);
          return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * a, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * a];
        }
        // Angekommen, aber noch kein Abprall gemeldet: kurz warten, dann fliegt er hinaus
        const l = p[p.length - 1], vorbei = Math.max(0, jetzt - l[2] - 130) / 1000 * b.tempo;
        return [l[0] + Math.cos(b.richtung) * vorbei, l[1] + Math.sin(b.richtung) * vorbei];
      }

      (function bild() {
        rahmen = requestAnimationFrame(bild);
        const { teams } = ctx.daten, jetzt = PA.jetzt(), alle = baelle(ctx);
        if (wunsch != null && lebt(ctx, wir)) s = begrenzen(ctx, wir, ich, s, wunsch);
        // Mein Schläger, meine Entscheidung
        alle.forEach(([k, b]) => {
          if (b.nr === geprueft[k] || b.seite !== seite || jetzt < ankunft(b) || !lebt(ctx, wir)) return;
          geprueft[k] = b.nr;
          if (jetzt < ankunft(b) + GNADE - 100 && trifft(b, s, br)) { const neu = abprall(ctx, F, b, s, br); if (neu) ctx.schreibe('baelle/' + k, neu); }
        });
        griff.style.left = `calc(14px + ${s} * (100% - 28px))`;

        g.clearRect(0, 0, B, H); g.lineCap = 'butt';
        g.fillStyle = '#2A2F63'; g.beginPath();
        F.seiten.forEach((k, i) => { const e = anKante(k, 0, 0); i ? g.lineTo(...e) : g.moveTo(...e); }); g.closePath(); g.fill();
        F.seiten.forEach(k => {
          const da = lebt(ctx, k.team), farbe = da ? PA.TEAMS[k.team].farbe : '#8D91B5';
          g.globalAlpha = da ? 0.45 : 1; linie(anKante(k, 0, 0.012), anKante(k, 1, 0.012), farbe, da ? 4 : 7); g.globalAlpha = 1;
          if (!da) return;
          // Leben als Punkte ausserhalb der Kante
          for (let i = 0; i < ctx.daten.leben[k.team]; i++) { g.fillStyle = farbe; g.beginPath(); g.arc(...anKante(k, 0.5 + (i - (ctx.daten.leben[k.team] - 1) / 2) * 0.075, 0.085), 5, 0, 7); g.fill(); }
          const halb = breite(ctx, k.team) / 2 - 0.008; g.lineCap = 'round';
          ctx.daten.reihenfolge[k.team].forEach((id, i) => {
            const meiner = id === ctx.ich.id, p = meiner ? s : weich(id, platz(ctx, k.team, i)), dicke = R * 0.05;
            const rand = dicke / 2 / (F.laenge * R), a = anKante(k, p - halb + rand, 0), e = anKante(k, p + halb - rand, 0);
            if (meiner) linie(a, e, '#fff', dicke + 6);
            linie(a, e, farbe, dicke);
          });
          g.lineCap = 'butt';
        });
        if (teams.filter(t => lebt(ctx, t)).length > 1) alle.forEach(([, b]) => { const [x, y] = ballort(b, jetzt); g.fillStyle = '#fff'; g.beginPath(); g.arc(...auf(x, y), BALL * R, 0, 7); g.fill(); });
      })();

      function neu() {
        const { leben, tor, teams } = ctx.daten, jetzt = PA.jetzt(), drin = teams.filter(t => lebt(ctx, t)), alle = baelle(ctx);
        const rest = alle.length ? Math.min(...alle.map(([, b]) => b.punkte[0][2])) - jetzt : 0, pause = tor && alle.length > 1 && alle.every(([, b]) => b.nr % 1000 === 1) && rest > 0;
        const satz = tor && (leben[tor.t] ? 'Tor bei ' + PA.TEAMS[tor.t].name + '!' : PA.TEAMS[tor.t].name + ' ist raus!');
        text.textContent = drin.length === 1 ? PA.TEAMS[drin[0]].name + ' gewinnt!'
          : pause ? satz + '\nZwei Bälle in ' + Math.max(1, Math.ceil(rest / 1000 - 0.2))
          : tor && jetzt < tor.zeit + 1200 ? satz
          : !lebt(ctx, wir) ? 'Ihr seid raus' : '';
        streifen.classList.toggle('raus', !lebt(ctx, wir));
      }
      neu();
      const uhr = setInterval(neu, 150);
      return { neu, stopp() { cancelAnimationFrame(rahmen); clearInterval(takt); clearInterval(uhr); limite.stopp(); removeEventListener('resize', masse); } };
    },

    dauer: () => LIMITE * 1000,
    fertig: ctx => ctx.daten.teams.filter(t => lebt(ctx, t)).length <= 1,
    auswerten(ctx) {
      const { leben, raus } = ctx.daten, werte = {};
      // Wer noch lebt, liegt vor allen Ausgeschiedenen. Bei denen zählt, wer später raus war.
      ctx.teams.forEach(t => { werte[t] = leben[t] > 0 ? { wert: 100 + leben[t], text: `noch ${leben[t]} Leben` } : { wert: raus[t] || 0, text: `als ${raus[t]}. raus` }; });
      return { werte, besser: 'gross' };
    },

    // Testspieler laufen dem Ball nach, aber nicht perfekt
    testspieler(ctx, sp) {
      const t = sp.team, F = feld(ctx), i = ctx.daten.reihenfolge[t].indexOf(sp.id);
      // Auf den Ball achten, der als Nächster bei der eigenen Kante ankommt
      const b = baelle(ctx).map(x => x[1]).filter(b => ankunft(b) > PA.jetzt() - 200).sort((x, y) => (F.seiten[y.seite].team === t) - (F.seiten[x.seite].team === t) || ankunft(x) - ankunft(y))[0];
      if (!b || !lebt(ctx, t) || i < 0 || PA.jetzt() < ankunft(b) - 1400) return;
      const l = ctx.live(sp.id), s = l ? l.s : startplatz(ctx, t, i), jetzt = PA.jetzt();
      if (l && jetzt - l.zeit < 110) return;
      const n = ctx.daten.reihenfolge[t].length, zustaendig = Math.min(n - 1, Math.floor(b.stelle * n)) === i && F.seiten[b.seite].team === t;
      const fehler = Math.sin(b.nr * 12.9898 + i * 78.233 + t * 37.7) * 0.15;      // pro Ball ein fester Zielfehler
      const wunsch = zustaendig ? b.stelle + fehler : startplatz(ctx, t, i);
      const neu = begrenzen(ctx, t, i, s, s + Math.max(-0.08, Math.min(0.08, wunsch - s)));
      if (Math.abs(neu - s) > 0.004) ctx.sendeFuer(sp.id, { s: runden(neu), zeit: Math.round(jetzt) });
    },
  };
})();
