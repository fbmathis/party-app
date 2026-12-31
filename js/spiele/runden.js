// DREI DURCHGÄNGE: gemeinsamer Ablauf für Punktlandung, Wie viele? und Schätzen.
// Die Leitung führt den Stand {k, start, zu}: Durchgang, Beginn, und seit wann die Lösung sichtbar ist.
// Jede Person sammelt ihre Antworten im eigenen Stand unter a: {r0, r1, r2}.
PA.runden = (function () {
  const { h } = PA, N = 3;
  const antwort = (ctx, id, k) => ((ctx.live(id) || {}).a || {})['r' + k] ?? null;
  const stand = ctx => ctx.daten.stand;

  // dauer: so lange darf man antworten, pause: so lange sieht man die Lösung, luecke: Atempause vor dem nächsten
  function takt(ctx, { dauer, pause, luecke }) {
    const s = stand(ctx), jetzt = Math.round(PA.jetzt());
    if (!s.zu) {
      const alle = ctx.spieler().filter(p => p.online).every(p => antwort(ctx, p.id, s.k) != null);
      // Nach Ablauf kurz warten, bis die automatisch abgegebenen Zahlen da sind
      if ((alle && jetzt > s.start) || jetzt > s.start + dauer + 700) ctx.schreibe('stand', { ...s, zu: jetzt });
    } else if (s.k < N - 1 && jetzt > s.zu + pause) ctx.schreibe('stand', { k: s.k + 1, start: jetzt + luecke });
  }
  const fertig = (ctx, pause) => { const s = stand(ctx); return s.k === N - 1 && !!s.zu && PA.jetzt() > s.zu + pause; };
  function sende(ctx, k, wert) { const l = ctx.live(ctx.ich.id) || {}; ctx.sende({ a: { ...(l.a || {}), ['r' + k]: wert }, zeit: Math.round(PA.jetzt()) }); }
  function sendeFuer(ctx, id, k, wert) { const l = ctx.live(id) || {}; ctx.sendeFuer(id, { a: { ...(l.a || {}), ['r' + k]: wert }, zeit: Math.round(PA.jetzt()) }); }
  const titel = k => h('p.durchgang', null, `Runde ${k + 1} von ${N}`);

  // ---------- Schätzungen: Abweichung in Prozent, mit Vorzeichen ----------
  // Im Team gleichen sich zu hoch und zu tief innerhalb eines Durchgangs aus.
  const prozent = (n, wahr, jahr) => n == null ? null : Math.max(-100, Math.min(100, jahr ? n - wahr : (n / wahr - 1) * 100));
  const zeige = x => { const a = Math.abs(x); return (a < 9.95 ? String(Math.round(a * 10) / 10).replace('.', ',') : Math.round(a)) + ' %'; };
  const richtung = x => x == null ? 'keine Antwort' : Math.abs(x) < 0.05 ? 'genau richtig!' : zeige(x) + (x > 0 ? ' zu hoch' : ' zu tief');
  // ab(id, k) liefert die Abweichung einer Person oder null
  function teamAb(ctx, t, k, ab) { const l = ctx.mitglieder(t).map(s => ab(s.id, k)).filter(x => x != null); return l.length ? PA.schnitt(l) : null; }
  function auswerten(ctx, ab) {
    const summe = f => Math.round(Array.from({ length: N }, (_, k) => { const x = f(k); return x == null ? 100 : Math.abs(x); }).reduce((a, b) => a + b, 0) * 10) / 10;
    const werte = {}, text = w => zeige(w) + ' daneben';
    ctx.teams.forEach(t => { const w = summe(k => teamAb(ctx, t, k, ab)); werte[t] = { wert: w, text: text(w) }; });
    const personen = ctx.spieler().map(s => { const w = summe(k => ab(s.id, k)); return { id: s.id, wert: w, text: text(w) }; });
    return { werte, besser: 'klein', personen };
  }
  // Was nach einem Durchgang gezeigt wird: ich, mein Partner, und was zusammen herauskommt
  function urteil(ctx, k, ab) {
    const t = ctx.ich.team, m = ctx.mitglieder(t), z = teamAb(ctx, t, k, ab);
    return h('div.urteil', null, m.sort(a => a.id === ctx.ich.id ? -1 : 1).map(s => h('p', null, h('b', null, s.id === ctx.ich.id ? 'Du' : s.name), h('span', null, richtung(ab(s.id, k))))),
      m.length > 1 && h('p.zusammen', null, h('b', null, 'Zusammen'), h('span', null, z == null ? '100 % daneben' : Math.abs(z) < 1 ? 'perfekt!' : zeige(z) + ' daneben')));
  }
  return { N, antwort, stand, takt, fertig, sende, sendeFuer, titel, prozent, zeige, richtung, auswerten, urteil };
})();
