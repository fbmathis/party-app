// PUNKTLANDUNG und VOLLTREFFER: genau im richtigen Moment tippen. Alle gleichzeitig.
(function () {
  const { h } = PA;
  // Teamwert = Durchschnitt der Personen, kleiner ist besser
  const nachDurchschnitt = (ctx, feld, ersatz, text) => {
    const werte = {};
    ctx.teams.forEach(t => {
      const w = PA.schnitt(ctx.mitglieder(t).map(s => (ctx.live(s.id) || {})[feld] ?? ersatz));
      werte[t] = { wert: w, text: text(w) };
    });
    return { werte, besser: 'klein' };
  };

  const ZIEL = 7000, SICHTBAR = 2000, ENDE = 12000;
  PA.spiele.punktlandung = {
    name: 'Punktlandung', art: 'gruppe',
    regel: 'Eine Uhr läuft los und verschwindet nach 2 Sekunden. Tippe auf den Bildschirm, wenn genau 7 Sekunden vorbei sind.',
    vorbereiten: () => ({}),
    spielen(el, ctx) {
      const zahl = h('p.riesenzahl', null, '0,00'), text = h('p.spieltext', null, 'Stoppe bei 7,00');
      const f = h('div.tippfeld', { onpointerdown: stopp }, zahl, text);
      el.append(f);
      let fertig = false, rahmen;
      const los = performance.now() - (PA.jetzt() - ctx.start);
      const alt = ctx.live(ctx.ich.id);
      if (alt && alt.fertig) { fertig = true; zeigen(alt.zeit); }
      function zeigen(ms) { zahl.textContent = PA.sekunden(ms).replace(' s', ''); text.textContent = 'Daneben um ' + PA.sekunden(Math.abs(ms - ZIEL)); }
      function abgeben(ms) { fertig = true; zeigen(ms); ctx.sende({ zeit: ms, daneben: Math.abs(ms - ZIEL), fertig: true }); }
      function stopp(e) {
        e.preventDefault();
        const ms = Math.round(PA.tippzeit(e) - los);
        if (!fertig && ms > SICHTBAR) abgeben(ms);
      }
      (function bild() {
        if (fertig) return;
        rahmen = requestAnimationFrame(bild);
        const ms = performance.now() - los;
        if (ms >= ENDE) abgeben(ENDE);
        else zahl.textContent = ms < SICHTBAR ? PA.sekunden(ms).replace(' s', '') : '?';
      })();
      return { stopp: () => cancelAnimationFrame(rahmen) };
    },
    dauer: () => ENDE + 2500,
    auswerten: ctx => nachDurchschnitt(ctx, 'daneben', ENDE - ZIEL, w => PA.sekunden(w) + ' daneben'),
    testspieler(ctx, s) {
      if (!ctx.live(s.id) && ctx.vergangen > 7500) { const d = Math.round(PA.zufall(50, 1200)); ctx.sendeFuer(s.id, { zeit: ZIEL + d, daneben: d, fertig: true }); }
    },
  };

  const TEMPI = [2600, 2000, 1500];               // Dauer für einmal hin und her, in Millisekunden
  PA.spiele.volltreffer = {
    name: 'Volltreffer', art: 'gruppe',
    regel: 'Ein Balken saust auf und ab. Tippe, wenn er genau auf der Linie in der Mitte ist. Du hast drei Versuche, und es wird immer schneller.',
    vorbereiten: () => ({}),
    spielen(el, ctx) {
      const balken = h('div.treffer-balken'), text = h('p.spieltext', null, 'Tippe in der Mitte');
      const felder = TEMPI.map(() => h('span.versuch', null, '–'));
      const f = h('div.treffer', { onpointerdown: tippen }, h('div.treffer-ziel'), balken, h('div.treffer-info', null, text, h('div.versuche', null, felder)));
      el.append(f);
      const werte = []; let beginn = performance.now(), pause = false, fertig = false, rahmen, warten;
      const alt = ctx.live(ctx.ich.id);
      if (alt && alt.fertig) { fertig = true; text.textContent = 'Du bist fertig.'; }
      // Lage von -1 (oben) bis 1 (unten)
      const lage = zeit => { const p = ((zeit - beginn) / TEMPI[werte.length]) % 1; return p < 0.5 ? -1 + 4 * p : 3 - 4 * p; };
      const setze = l => { balken.style.transform = `translateY(${(l + 1) * 50}%)`; };
      function eintragen(l, wert) {
        felder[werte.length].textContent = Math.round(wert) + ' %';
        text.textContent = wert < 4 ? 'Volltreffer!' : wert < 15 ? 'Knapp!' : 'Daneben';
        setze(l); pause = true; werte.push(Math.round(wert * 10) / 10);
        warten = setTimeout(() => {
          if (werte.length === TEMPI.length) { fertig = true; ctx.sende({ daneben: PA.schnitt(werte), fertig: true }); }
          else { pause = false; beginn = performance.now(); text.textContent = 'Nochmals, schneller!'; }
        }, 1000);
      }
      function tippen(e) {
        e.preventDefault();
        if (fertig || pause) return;
        const l = lage(PA.tippzeit(e)); eintragen(l, Math.abs(l) * 100);
      }
      (function bild() {
        if (fertig) return;
        rahmen = requestAnimationFrame(bild);
        if (pause) return;
        const jetzt = performance.now();
        if (jetzt - beginn > 7000) eintragen(1, 100); else setze(lage(jetzt));
      })();
      return { stopp() { cancelAnimationFrame(rahmen); clearTimeout(warten); } };
    },
    dauer: () => 27000,
    auswerten: ctx => nachDurchschnitt(ctx, 'daneben', 100, w => Math.round(w) + ' % daneben'),
    testspieler(ctx, s) {
      if (!ctx.live(s.id) && ctx.vergangen > 7000) ctx.sendeFuer(s.id, { daneben: PA.zufall(5, 40), fertig: true });
    },
  };
})();
