// WIE VIELE? und SCHÄTZEN: drei Durchgänge, jede Person schätzt für sich.
(function () {
  const { h } = PA, U = PA.runden, ZEIT = PA.SCHAETZ_ZEIT * 1000;
  const zahl = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '’');

  // Zifferntasten, damit nicht die Handytastatur aufgeht
  function ziffern(max, abgeben) {
    let text = '';
    const anzeige = h('output.anzeige', null, '–');
    const ok = h('button.ok-taste', { type: 'button', disabled: true, onclick: () => text && abgeben(Number(text)) }, 'OK');
    const taste = (t, f) => h('button', { type: 'button', 'aria-label': t === '⌫' ? 'Löschen' : t, onclick: () => { f(); anzeige.textContent = text ? zahl(Number(text)) : '–'; ok.disabled = !text; } }, t);
    const ziffer = z => taste(z, () => { if (text.length < max) text = String(Number(text + z)); });
    return { wert: () => text ? Number(text) : null,
      el: h('div.ziffern', null, anzeige, h('div.tasten', null, [...'123456789'].map(ziffer), taste('⌫', () => { text = text.slice(0, -1); }), ziffer('0'), ok)) };
  }

  // Beide Spiele laufen gleich ab, nur die Frage sieht anders aus.
  //   vorlauf: Millisekunden, bevor man tippen darf, vorher(k): was solange zu sehen ist,
  //   frage(k): Element über den Tasten, ziffernMax, wert(k, n): Zahl als Text, wahr(k): die Lösung
  function schaetzspiel({ vorlauf, pause, luecke, ziffernMax, vorher, frage, wert, wahr, jahr }) {
    const dauer = vorlauf + ZEIT;
    const ab = ctx => (id, k) => U.prozent(U.antwort(ctx, id, k), wahr(ctx, k), jahr && jahr(ctx, k));
    return {
      takt: ctx => U.takt(ctx, { dauer, pause, luecke }),
      dauer: () => 3 * (dauer + 700 + pause + luecke) + 3000,
      fertig: ctx => U.fertig(ctx, pause),
      auswerten: ctx => U.auswerten(ctx, ab(ctx)),
      testspieler(ctx, s) {
        const { k, start, zu } = U.stand(ctx), seit = PA.jetzt() - start - vorlauf;
        if (zu || seit < 1500 || U.antwort(ctx, s.id, k) != null || (seit < 9000 && Math.random() > 0.012)) return;
        U.sendeFuer(ctx, s.id, k, Math.max(1, Math.round(wahr(ctx, k) * (jahr && jahr(ctx, k) ? PA.zufall(0.985, 1.015) : PA.zufall(0.6, 1.4)))));
      },
      spielen(el, ctx) {
        const f = h('div.brettspiel.schaetzen'); el.append(f);
        const limite = PA.zeitlimite(PA.SCHAETZ_ZEIT, () => { const s = U.stand(ctx); return s.zu ? null : s.start + dauer; });
        let alt = '', tasten = null, eigene = {};
        const meine = k => eigene[k] ?? U.antwort(ctx, ctx.ich.id, k);
        function abgeben(k, n) { if (meine(k) != null || U.stand(ctx).zu) return; eigene[k] = n; U.sende(ctx, k, n); neu(); }
        function neu() {
          const { k, start, zu } = U.stand(ctx), jetzt = PA.jetzt(), n = meine(k);
          const teil = zu ? 'zu' : jetzt < start ? 'gleich' : jetzt < start + vorlauf ? 'vorher' : n != null ? 'wartet' : 'tippt';
          // Zeit um: Was gerade dasteht, zählt auch ohne OK
          if (teil === 'tippt' && jetzt > start + dauer && tasten && tasten.wert() != null) { abgeben(k, tasten.wert()); return; }
          const schluessel = k + teil + (zu ? JSON.stringify(ctx.mitglieder(ctx.ich.team).map(s => U.antwort(ctx, s.id, k))) : '');
          if (schluessel === alt) return;
          alt = schluessel;
          if (teil !== 'tippt') tasten = null;
          if (teil === 'gleich') f.replaceChildren(h('p.riesenwort', null, `Runde ${k + 1}`), h('p.spieltext', null, 'gleich geht es los'));
          else if (teil === 'vorher') f.replaceChildren(vorher(ctx, k));
          else if (teil === 'tippt') { tasten = ziffern(ziffernMax, x => abgeben(k, x)); f.replaceChildren(limite.el, U.titel(k), frage(ctx, k), tasten.el); }
          else if (teil === 'wartet') f.replaceChildren(limite.el, U.titel(k), frage(ctx, k), h('p.spieltext', null, 'Deine Schätzung'), h('p.riesenwort', null, wert(ctx, k, n)), h('p.spieltext', null, 'Die anderen überlegen noch.'));
          else f.replaceChildren(U.titel(k), frage(ctx, k), h('p.spieltext', null, 'Richtig ist'), h('p.riesenwort.loesung', null, wert(ctx, k, wahr(ctx, k))),
            n != null && h('p.spieltext', null, 'Deine Schätzung: ' + wert(ctx, k, n)) || '', U.urteil(ctx, k, ab(ctx)));
        }
        neu();
        const uhr = setInterval(neu, 60);
        return { neu, stopp() { clearInterval(uhr); limite.stopp(); } };
      },
    };
  }

  // ---------- Wie viele? ----------
  const MENGEN = [[15, 25], [25, 45], [45, 70]];
  const punkte = (ctx, k) => ctx.daten.punkte[k];
  PA.spiele.wieviele = {
    name: 'Wie viele?',
    regel: `Für 2 Sekunden erscheinen viele Punkte. Wie viele waren es? Jeder schätzt für sich. Es gibt drei Runden, pro Runde hast du ${PA.SCHAETZ_ZEIT} Sekunden zum Antworten. Schätzt du zu hoch und dein Partner zu tief, gleicht sich das aus. Das Team mit der kleinsten Abweichung gewinnt.`,
    vorbereiten(ctx, start) {
      return { stand: { k: 0, start }, punkte: MENGEN.map(([min, max]) => {
        const l = [], anzahl = Math.round(PA.zufall(min, max));
        while (l.length < anzahl) {               // nicht übereinander
          const p = [Math.round(PA.zufall(4, 96)), Math.round(PA.zufall(3, 97))];
          if (l.every(q => Math.hypot(p[0] - q[0], (p[1] - q[1]) * 1.4) > 6.6)) l.push(p);
        }
        return l;
      }) };
    },
    ...schaetzspiel({ vorlauf: 2000, pause: 3500, luecke: 1300, ziffernMax: 3,
      vorher: (ctx, k) => h('div.punktfeld', null, punkte(ctx, k).map(([x, y]) => h('i', { stil: { left: x + '%', top: y + '%' } }))),
      frage: () => h('p.frage', null, 'Wie viele Punkte waren es?'),
      wert: (ctx, k, n) => String(n), wahr: (ctx, k) => punkte(ctx, k).length }),
  };

  // ---------- Schätzen ----------
  const fr = (ctx, k) => PA.SCHAETZFRAGEN[ctx.daten.nr[k]];
  PA.spiele.schaetzen = {
    name: 'Schätzen',
    regel: `Es kommen drei Schätzfragen, jeder antwortet für sich. Pro Frage hast du ${PA.SCHAETZ_ZEIT} Sekunden. Schätzt du zu hoch und dein Partner zu tief, gleicht sich das aus. Das Team mit der kleinsten Abweichung in Prozent gewinnt. Bei Jahreszahlen gilt: 1 Jahr daneben = 1 %.`,
    vorrat: () => PA.SCHAETZFRAGEN.length, proRunde: 3,
    vorbereiten: (ctx, start) => ({ nr: ctx.nr, stand: { k: 0, start } }),
    ...schaetzspiel({ vorlauf: 0, pause: 4500, luecke: 300, ziffernMax: 7,
      frage: (ctx, k) => h('p.frage', null, fr(ctx, k).frage + (fr(ctx, k).einheit && !fr(ctx, k).frage.includes(fr(ctx, k).einheit) ? ` (${fr(ctx, k).einheit})` : '')),
      wert: (ctx, k, n) => (fr(ctx, k).einheit ? zahl(n) + ' ' + fr(ctx, k).einheit : String(n)), wahr: (ctx, k) => fr(ctx, k).antwort, jahr: (ctx, k) => !fr(ctx, k).einheit }),
  };
})();
