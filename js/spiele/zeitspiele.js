// PUNKTLANDUNG und VOLLTREFFER: genau im richtigen Moment tippen. Alle gleichzeitig.
(function () {
  const { h } = PA;
  const U = PA.runden, ZIEL = 7000, SICHTBAR = 2000, ENDE = 12000, HOECHSTENS = ENDE - ZIEL, ABLAUF = { dauer: ENDE, pause: 2200, luecke: 1300 };
  const daneben = ms => ms == null ? HOECHSTENS : Math.min(HOECHSTENS, Math.abs(ms - ZIEL));
  const wieWeit = ms => ms >= ENDE ? 'nicht gestoppt' : ms === ZIEL ? 'genau richtig!' : PA.sekunden(Math.abs(ms - ZIEL)) + (ms < ZIEL ? ' zu früh' : ' zu spät');
  const total = (ctx, id) => [0, 1, 2].reduce((a, k) => a + daneben(U.antwort(ctx, id, k)), 0);
  PA.spiele.punktlandung = {
    name: 'Punktlandung',
    regel: 'Eine Uhr läuft von 0 los. Nach 2 Sekunden siehst du sie nicht mehr, sie läuft aber weiter. Tippe auf den Bildschirm, wenn sie genau bei 7 Sekunden ist. Das machst du dreimal. Die Abweichungen von euch beiden werden zusammengezählt. Das Team mit der kleinsten gewinnt.',
    vorbereiten: (ctx, start) => ({ stand: { k: 0, start } }),
    takt: ctx => U.takt(ctx, ABLAUF),
    spielen(el, ctx) {
      const zahl = h('p.riesenzahl', null, '0,00'), text = h('p.spieltext'), kopf = h('p.durchgang'), felder = [0, 1, 2].map(() => h('span.versuch', null, '–'));
      const f = h('div.tippfeld', { onpointerdown: tippen }, kopf, zahl, text, h('div.versuche', null, felder));
      el.append(f);
      let rahmen, eigene = {};
      const meine = k => eigene[k] ?? U.antwort(ctx, ctx.ich.id, k);
      function abgeben(k, ms) { eigene[k] = ms; U.sende(ctx, k, ms); }
      function tippen(e) {
        e.preventDefault();
        const { k, start, zu } = U.stand(ctx), ms = Math.round(PA.jetzt() - start - (performance.now() - PA.tippzeit(e)));
        if (!zu && meine(k) == null && ms > SICHTBAR) abgeben(k, Math.min(ENDE, ms));
      }
      (function bild() {
        rahmen = requestAnimationFrame(bild);
        const { k, start, zu } = U.stand(ctx), ms = PA.jetzt() - start, n = meine(k);
        kopf.textContent = `Runde ${k + 1} von 3`;
        felder.forEach((x, i) => { const w = meine(i); x.textContent = w == null ? '–' : PA.sekunden(daneben(w)).replace(' s', ''); });
        if (n == null && !zu && ms >= ENDE) abgeben(k, ENDE);
        if (n != null) { zahl.textContent = PA.sekunden(n).replace(' s', ''); text.textContent = k === 2 && zu ? 'Zusammen ' + PA.sekunden(total(ctx, ctx.ich.id)) + ' daneben' : wieWeit(n); }
        else { zahl.textContent = ms < 0 ? '0,00' : ms < SICHTBAR ? PA.sekunden(ms).replace(' s', '') : '?'; text.textContent = ms < 0 ? 'Gleich geht es weiter' : 'Stoppe bei 7,00'; }
      })();
      return { stopp: () => cancelAnimationFrame(rahmen) };
    },
    dauer: () => 3 * (ENDE + 700 + ABLAUF.pause + ABLAUF.luecke) + 3000,
    fertig: ctx => U.fertig(ctx, ABLAUF.pause),
    auswerten(ctx) {
      const werte = {}, text = w => PA.sekunden(w) + ' daneben';
      ctx.teams.forEach(t => { const w = Math.round(PA.schnitt(ctx.mitglieder(t).map(s => total(ctx, s.id)))); werte[t] = { wert: w, text: text(w) }; });
      return { werte, besser: 'klein', personen: ctx.spieler().map(s => { const w = total(ctx, s.id); return { id: s.id, wert: w, text: text(w) }; }) };
    },
    testspieler(ctx, s) {
      const { k, start, zu } = U.stand(ctx), ms = PA.jetzt() - start;
      if (!zu && U.antwort(ctx, s.id, k) == null && ms > 7300) U.sendeFuer(ctx, s.id, k, Math.round(ZIEL + PA.zufall(-900, 900)));
    },
  };

  const TEMPI = [2600, 2000, 1500];               // Dauer für einmal hin und her, in Millisekunden
  PA.spiele.volltreffer = {
    name: 'Volltreffer',
    regel: 'Ein Balken saust auf und ab. Tippe, wenn er genau auf der Linie in der Mitte ist. Du hast drei Versuche, jeder ist schneller, und alle drei zählen. Je näher an der Linie, desto besser. Der Durchschnitt von euch beiden zählt.',
    vorbereiten: () => ({}),
    spielen(el, ctx) {
      const werte = []; let beginn = performance.now(), pause = false, fertig = false, rahmen, warten;
      const balken = h('div.treffer-balken'), text = h('p.spieltext', null, 'Tippe in der Mitte');
      const felder = TEMPI.map(() => h('span.versuch', null, '–'));
      const limite = PA.zeitlimite(7, () => fertig || pause ? null : PA.jetzt() + 7000 - (performance.now() - beginn));
      const f = h('div.treffer', { onpointerdown: tippen }, h('div.treffer-ziel'), balken, limite.el, h('div.treffer-info', null, text, h('div.versuche', null, felder)));
      el.append(f);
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
          if (werte.length === TEMPI.length) { fertig = true; const d = PA.schnitt(werte); text.textContent = `Im Schnitt ${Math.round(d)} % daneben`; ctx.sende({ daneben: d, fertig: true }); }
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
      return { stopp() { cancelAnimationFrame(rahmen); clearTimeout(warten); limite.stopp(); } };
    },
    dauer: () => 27000,
    auswerten: ctx => PA.leitung.einzelwertung(ctx, { besser: 'klein', wert: l => l ? l.daneben : 100, text: w => Math.round(w) + ' % daneben' }),
    testspieler(ctx, s) {
      if (!ctx.live(s.id) && ctx.vergangen > 7000) ctx.sendeFuer(s.id, { daneben: PA.zufall(5, 40), fertig: true });
    },
  };
})();
