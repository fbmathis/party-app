// AMPEL: Alle Teams gleichzeitig. Dreimal wird es grün, wer drückt am schnellsten?
// Gemessen wird auf jedem Handy selbst, langsames WLAN macht also nichts aus.
(function () {
  const { h } = PA;
  const STRAFE = 1000;                            // zu früh oder gar nicht gedrückt

  PA.spiele.ampel = {
    name: 'Ampel',
    regel: 'Warte, bis es grün wird, und tippe dann sofort irgendwo auf den Bildschirm. Das machst du dreimal. Tippst du zu früh, zählt dieser Versuch als 1 Sekunde. Das Team mit dem schnellsten Durchschnitt gewinnt.',

    vorbereiten() {
      let t = 0;
      return { gruen: [0, 1, 2].map(() => (t += Math.round(PA.zufall(2000, 5500)) + (t ? STRAFE : 0))) };
    },

    spielen(el, ctx) {
      const { start, daten } = ctx;
      const zeiten = [];
      let gezeigt = null, fertig = false, rahmen;
      const licht = h('div.licht'), wort = h('p.ampel-wort', null, 'Warten …');
      const felder = daten.gruen.map(() => h('span.versuch', null, '–'));
      const flaeche = h('div.ampel', { onpointerdown: tippen }, licht, wort, h('div.versuche', null, felder));
      el.append(flaeche);

      function eintragen(ms, text) {
        const i = zeiten.length;
        zeiten.push(ms);
        felder[i].textContent = ms >= STRAFE ? '1 s' : ms + ' ms';
        wort.textContent = text;
        flaeche.dataset.licht = 'aus';
        gezeigt = null;
        if (zeiten.length === daten.gruen.length) { fertig = true; wort.textContent = `Dein Schnitt: ${Math.round(PA.schnitt(zeiten))} ms`; ctx.sende({ zeiten, fertig: true }); }
      }
      function tippen(e) {
        e.preventDefault();
        const i = zeiten.length;
        if (fertig) return;
        if (gezeigt != null) {
          const ms = Math.max(1, Math.round(PA.tippzeit(e) - gezeigt));
          eintragen(Math.min(ms, STRAFE), ms < 300 ? 'Blitzschnell!' : ms < 450 ? 'Gut!' : 'Etwas verschlafen …');
        } else if (PA.jetzt() > beginn(i)) eintragen(STRAFE, 'Zu früh!');
      }
      const schon = ctx.live(ctx.ich.id);           // nach dem Neuladen: schon gespielt?
      if (schon && schon.zeiten) { fertig = true; wort.textContent = 'Du bist fertig.'; }
      // Ab wann zählt der nächste Versuch? Kurz nach dem letzten Grün.
      const beginn = i => start + (i ? daten.gruen[i - 1] + STRAFE : 0);

      (function bild() {
        rahmen = requestAnimationFrame(bild);
        if (fertig) return;
        const i = zeiten.length, t = PA.jetzt();
        if (t < beginn(i)) return;
        if (gezeigt == null && t > start + daten.gruen[i] + STRAFE) { eintragen(STRAFE, 'Verpasst!'); return; }
        if (gezeigt == null) {
          if (t >= start + daten.gruen[i]) {
            flaeche.dataset.licht = 'gruen'; wort.textContent = 'Jetzt!';
            gezeigt = performance.now();
          } else if (flaeche.dataset.licht !== 'rot') {
            flaeche.dataset.licht = 'rot'; wort.textContent = 'Warten …';
          }
        } else if (performance.now() - gezeigt >= STRAFE) eintragen(STRAFE, 'Verpasst!');
      })();
      return { stopp: () => cancelAnimationFrame(rahmen) };
    },

    dauer: daten => daten.gruen[2] + STRAFE + 2500,

    auswerten: ctx => PA.leitung.einzelwertung(ctx, { besser: 'klein', wert: l => l && l.zeiten ? PA.schnitt(l.zeiten) : STRAFE, text: w => Math.round(w) + ' ms' }),

    testspieler(ctx, s) {
      if (!ctx.live(s.id) && ctx.vergangen > ctx.daten.gruen[2] + 500)
        ctx.sendeFuer(s.id, { zeiten: [0, 1, 2].map(() => Math.round(PA.zufall(260, 480))), fertig: true });
    },
  };
})();
