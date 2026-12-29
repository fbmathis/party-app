// WIE VIELE?, SCHÄTZEN UND WETTEN und KLEINSTE ZAHL
(function () {
  const { h } = PA;
  const zahl = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '’');

  // Zifferntasten, damit nicht die Handytastatur aufgeht
  function ziffern(max, abgeben) {
    let text = '';
    const anzeige = h('output.anzeige', null, '–');
    const ok = h('button.ok-taste', { type: 'button', disabled: true, onclick: () => text && abgeben(Number(text)) }, 'OK');
    const taste = (t, f) => h('button', { type: 'button', 'aria-label': t === '⌫' ? 'Löschen' : t, onclick: () => { f(); anzeige.textContent = text ? zahl(Number(text)) : '–'; ok.disabled = !text; } }, t);
    const ziffer = z => taste(z, () => { if (text.length < max) text = String(Number(text + z)); });
    return h('div.ziffern', null, anzeige, h('div.tasten', null, [...'123456789'].map(ziffer), taste('⌫', () => { text = text.slice(0, -1); }), ziffer('0'), ok));
  }
  // Erste Angabe eines Teams zu einem Feld, egal wer sie gemacht hat
  function vomTeam(ctx, t, feld) {
    const l = ctx.mitglieder(t).map(s => ctx.live(s.id)).filter(l => l && l[feld] != null).sort((a, b) => a.zeit - b.zeit)[0];
    return l || null;
  }
  const anwesend = ctx => ctx.teams.filter(t => ctx.mitglieder(t).some(s => s.online));

  // ---------- Wie viele? ----------
  PA.spiele.wieviele = {
    name: 'Wie viele?', art: 'gruppe',
    regel: 'Für 2 Sekunden erscheinen viele Punkte. Wie viele waren es? Schätzt beide für euch, der Durchschnitt eures Teams zählt.',
    vorbereiten() {
      const punkte = [], anzahl = Math.round(PA.zufall(18, 60));
      while (punkte.length < anzahl) {            // nicht übereinander
        const p = [Math.round(PA.zufall(4, 96)), Math.round(PA.zufall(3, 97))];
        if (punkte.every(q => Math.hypot(p[0] - q[0], (p[1] - q[1]) * 1.4) > 7)) punkte.push(p);
      }
      return { punkte };
    },
    spielen(el, ctx) {
      const f = h('div.brettspiel'); el.append(f);
      const fertig = n => f.replaceChildren(h('p.riesenzahl', null, String(n)), h('p.spieltext', null, 'Deine Schätzung ist abgegeben.'));
      const alt = ctx.live(ctx.ich.id);
      if (alt) { fertig(alt.n); return {}; }
      f.append(h('div.punktfeld', null, ctx.daten.punkte.map(([x, y]) => h('i', { stil: { left: x + '%', top: y + '%' } }))));
      const warten = setTimeout(() => f.replaceChildren(h('p.spieltext', null, 'Wie viele Punkte waren es?'),
        ziffern(3, n => { ctx.sende({ n, fertig: true }); fertig(n); })), Math.max(0, ctx.start + 2000 - PA.jetzt()));
      return { stopp: () => clearTimeout(warten) };
    },
    dauer: () => 32000,
    auswerten(ctx) {
      const wahr = ctx.daten.punkte.length, werte = {};
      ctx.teams.forEach(t => {
        const n = ctx.mitglieder(t).map(s => ctx.live(s.id)).filter(Boolean).map(l => l.n);
        werte[t] = n.length ? { wert: Math.abs(PA.schnitt(n) - wahr), text: 'geschätzt: ' + String(PA.schnitt(n)).replace('.', ',').slice(0, 5) } : { wert: 9999, text: 'keine Schätzung' };
      });
      return { werte, besser: 'klein', info: `Es waren ${wahr} Punkte.` };
    },
    testspieler(ctx, s) {
      if (!ctx.live(s.id) && ctx.vergangen > 5000) ctx.sendeFuer(s.id, { n: Math.round(ctx.daten.punkte.length * PA.zufall(0.6, 1.4)), fertig: true });
    },
  };

  // ---------- Schätzen und Wetten ----------
  const SCHAETZZEIT = 60000, WETTZEIT = 40000;
  const frage = ctx => PA.SCHAETZFRAGEN[ctx.daten.nr];
  // Sind alle Schätzungen da? Dann wird gewettet.
  const wettphase = ctx => ctx.vergangen > SCHAETZZEIT || anwesend(ctx).every(t => vomTeam(ctx, t, 'n'));
  const einheit = f => f.einheit ? ' ' + f.einheit : '';
  const wert = (f, n) => (f.einheit ? zahl(n) : String(n)) + einheit(f);
  PA.spiele.schaetzen = {
    name: 'Schätzen und Wetten', art: 'gruppe', menue: true,
    regel: 'Einigt euch als Team auf eine Schätzung. Danach seht ihr alle Antworten und setzt Punkte darauf, welche am nächsten liegt. Das darf auch die eines anderen Teams sein.',
    vorrat: () => PA.SCHAETZFRAGEN.length,
    vorbereiten: ctx => ({ nr: ctx.nr ?? Math.floor(Math.random() * PA.SCHAETZFRAGEN.length) }),
    spielen(el, ctx) {
      const t = ctx.ich.team, f = frage(ctx), flaeche = h('div.brettspiel.scrollt'); el.append(flaeche);
      let auf = null, stufe = '';
      const meins = () => { const { runde, ...l } = ctx.live(ctx.ich.id) || {}; return l; };
      function neu(erzwingen) {
        const s = vomTeam(ctx, t, 'n'), w = vomTeam(ctx, t, 'einsatz'), wetten = wettphase(ctx);
        const k = [!!s, !!w, wetten].join();
        if (k === stufe && !erzwingen) return;
        stufe = k;
        const oben = h('p.frage', null, f.frage);
        if (!wetten) {
          flaeche.replaceChildren(oben, s ? h('p.spieltext', null, `Euer Tipp: ${wert(f, s.n)}. Die anderen überlegen noch.`)
            : h('div.unten', null, h('p.spieltext', null, 'Sprecht euch leise ab, eine Person gibt ein' + (f.einheit ? ' (' + f.einheit + ')' : '') + '.'),
              ziffern(7, n => ctx.sende({ ...meins(), n, zeit: Math.round(PA.jetzt()) }))));
          return;
        }
        const antworten = ctx.teams.map(x => ({ x, a: vomTeam(ctx, x, 'n') })).filter(y => y.a).sort((a, b) => a.a.n - b.a.n);
        const punkte = PA.lies.punkte(PA.app.raum, t);
        flaeche.replaceChildren(oben,
          h('div.antworten', null, antworten.map(({ x, a }) => h('button', { type: 'button', disabled: !!w, 'aria-pressed': String((w ? w.auf : auf) === x),
            stil: { background: PA.TEAMS[x].farbe }, onclick: () => { auf = x; neu(true); } }, h('span', null, PA.TEAMS[x].name), h('b', null, wert(f, a.n))))),
          w ? h('p.spieltext', null, w.einsatz ? `Ihr setzt ${PA.punkteText(w.einsatz)} auf ${PA.TEAMS[w.auf].name}.` : 'Ihr setzt nichts.')
            : h('div', null, h('p.spieltext', null, auf == null ? 'Welche Antwort liegt am nächsten? Tippt sie an.' : 'Wie viele Punkte setzt ihr?'),
              h('div.reihe.einsatz', null, PA.EINSAETZE.map(e => h('button.knopf.leise', { type: 'button', disabled: e > punkte || (e > 0 && auf == null),
                onclick: () => ctx.sende({ ...meins(), auf: auf ?? t, einsatz: e, zeit: Math.round(PA.jetzt()) }) }, e ? String(e) : 'Nichts')))));
      }
      neu();
      const takt = setInterval(() => neu(), 500);  // für den Ablauf der Schätzzeit
      return { neu: () => neu(), stopp: () => clearInterval(takt) };
    },
    dauer: () => SCHAETZZEIT + WETTZEIT,
    fertig: ctx => wettphase(ctx) && (anwesend(ctx).every(t => vomTeam(ctx, t, 'einsatz')) || ctx.teams.every(t => !vomTeam(ctx, t, 'n'))),
    auswerten(ctx) {
      const f = frage(ctx), plus = {}, texte = {};
      const l = ctx.teams.map(t => { const a = vomTeam(ctx, t, 'n'); return { t, a, d: a ? Math.abs(a.n - f.antwort) : Infinity }; }).sort((a, b) => a.d - b.d);
      const beste = l[0].d, weiteste = l[l.length - 1].d;
      l.forEach(({ t, a, d }) => {
        const w = vomTeam(ctx, t, 'einsatz');
        texte[t] = a ? wert(f, a.n) : 'keine Antwort';
        plus[t] = beste !== Infinity && d === beste ? PA.SCHAETZ_PUNKTE : 0;
        if (w && w.einsatz) {
          const ziel = l.find(x => x.t === w.auf), ok = ziel && ziel.d === beste;
          plus[t] += ok ? w.einsatz : -w.einsatz;
          texte[t] += `, ${w.einsatz} auf ${PA.TEAMS[w.auf].name}`;
        }
      });
      return { plus, texte, reihe: l.map(x => x.t), niemand: beste === Infinity,
        trinkt: weiteste > beste ? l.filter(x => x.d === weiteste).map(x => x.t) : [], info: `Richtig ist: ${wert(f, f.antwort)}.` };
    },
    testspieler(ctx, s) {
      if (ctx.vergangen < 2500 || ctx.mitglieder(s.team).some(m => !m.test)) return;
      const l = ctx.live(s.id) || {}, { runde, ...rest } = l;
      if (!vomTeam(ctx, s.team, 'n')) ctx.sendeFuer(s.id, { n: Math.max(1, Math.round(frage(ctx).antwort * PA.zufall(0.5, 1.6))), zeit: Math.round(PA.jetzt()) });
      else if (wettphase(ctx) && !vomTeam(ctx, s.team, 'einsatz')) {
        const mit = ctx.teams.filter(t => vomTeam(ctx, t, 'n'));
        ctx.sendeFuer(s.id, { ...rest, auf: PA.mischen(mit)[0], einsatz: Math.min(1, PA.lies.punkte(PA.app.raum, s.team)), zeit: Math.round(PA.jetzt()) });
      }
    },
  };

  // ---------- Kleinste Zahl ----------
  PA.spiele.kleinste = {
    name: 'Kleinste Zahl', art: 'gruppe',
    regel: 'Jedes Team wählt geheim eine Zahl. Es gewinnt die kleinste Zahl, die nur ein einziges Team gewählt hat. Sprecht euch leise ab, der erste Tipp zählt.',
    vorbereiten: ctx => ({ max: Math.max(3, ctx.teams.length) }),
    spielen(el, ctx) {
      const f = h('div.brettspiel'); el.append(f);
      let alt;
      function neu() {
        const w = vomTeam(ctx, ctx.ich.team, 'n'), k = w ? w.n : 0;
        if (k === alt) return;
        alt = k;
        if (w) f.replaceChildren(h('p.riesenzahl', null, String(w.n)), h('p.spieltext', null, 'Das ist eure Zahl. Die anderen überlegen noch.'));
        else f.replaceChildren(h('p.spieltext', null, 'Welche Zahl nehmt ihr?'), h('div.zahlenwahl', { stil: { '--team': PA.TEAMS[ctx.ich.team].farbe } },
          Array.from({ length: ctx.daten.max }, (_, i) => h('button', { type: 'button', onclick: () => ctx.sende({ n: i + 1, zeit: Math.round(PA.jetzt()) }) }, String(i + 1)))));
      }
      neu();
      return { neu };
    },
    dauer: () => 40000,
    fertig: ctx => anwesend(ctx).every(t => vomTeam(ctx, t, 'n')),
    auswerten(ctx) {
      const l = ctx.teams.map(t => ({ t, n: (vomTeam(ctx, t, 'n') || {}).n ?? 99 }));
      const allein = x => x.n < 99 && l.filter(y => y.n === x.n).length === 1;
      const gut = l.filter(allein).sort((a, b) => a.n - b.n), rest = l.filter(x => !allein(x)).sort((a, b) => a.n - b.n);
      const plus = {}, texte = {}, punkte = PA.GRUPPEN_PUNKTE[l.length];
      gut.forEach((x, i) => { plus[x.t] = punkte[i]; });
      l.forEach(x => { texte[x.t] = x.n === 99 ? 'keine Zahl' : String(x.n); });
      return { plus, texte, reihe: [...gut, ...rest].map(x => x.t), niemand: !gut.length, trinkt: rest.map(x => x.t),
        info: rest.length ? 'Wer dieselbe Zahl hat wie ein anderes Team, geht leer aus.' : 'Alle Zahlen kamen nur einmal vor.' };
    },
    testspieler(ctx, s) {
      if (ctx.vergangen > 3000 && !vomTeam(ctx, s.team, 'n') && ctx.mitglieder(s.team).every(m => m.test))
        ctx.sendeFuer(s.id, { n: 1 + Math.floor(Math.random() * ctx.daten.max), zeit: Math.round(PA.jetzt()) });
    },
  };
})();
