// RENNAUTO: Jedes Team treibt sein Auto auf der 8er-Strecke an. Jeder Tipp zählt.
(function () {
  const { h } = PA;
  const LIMITE = 90, NACHLAUF = 15000;            // Sekunden im Ganzen, Millisekunden nach dem ersten Ziel
  const STRECKE = 'M150 210C190 170 265 150 265 95C265 45 215 20 150 20C85 20 35 45 35 95C35 150 110 170 150 210C190 250 265 270 265 325C265 375 215 400 150 400C85 400 35 375 35 325C35 270 110 250 150 210Z';
  const ziel = () => PA.RENNEN_RUNDEN * PA.RENNEN_TIPPS;   // pro Person
  const tipps = (ctx, id) => (ctx.live(id) || {}).n || 0;
  const stand = (ctx, t) => PA.schnitt(ctx.mitglieder(t).map(s => tipps(ctx, s.id)));
  const zielzeit = (ctx, t) => stand(ctx, t) < ziel() ? null : Math.max(...ctx.mitglieder(t).map(s => (ctx.live(s.id) || {}).zeit || 0));
  // Wann ist spätestens Schluss?
  const ende = ctx => {
    const erster = Math.min(...ctx.teams.map(t => zielzeit(ctx, t) || Infinity));
    return Math.min(ctx.start + LIMITE * 1000, erster + NACHLAUF);
  };

  PA.spiele.rennen = {
    name: 'Rennauto',
    regel: `Tippt so schnell ihr könnt auf den Bildschirm, alle Finger sind erlaubt. Jeder Tipp treibt euer Auto an, die Tipps von euch beiden zählen zusammen. Wer zuerst ${PA.RENNEN_RUNDEN} Runden geschafft hat, gewinnt.`,
    vorbereiten: () => ({}),

    spielen(el, ctx) {
      const wir = ctx.ich.team, teams = ctx.teams, partner = () => ctx.mitglieder(wir).filter(s => s.id !== ctx.ich.id);
      const bild = h('div.strecke');
      bild.innerHTML = `<svg viewBox="-2 -12 304 444" aria-hidden="true"><path class="rand" d="${STRECKE}"/><path class="belag" d="${STRECKE}"/><path class="mitte-linie" d="${STRECKE}"/><g class="start"></g><g class="autos"></g></svg>`;
      const svg = bild.firstChild, pfad = svg.querySelector('.belag');
      const runde = h('p.renn-runde'), rang = h('p.renn-rang'), limite = PA.zeitlimite(LIMITE, () => ende(ctx));
      const flaeche = h('div.rennen', null, limite.el, bild, h('div.renn-fuss', { stil: { background: PA.TEAMS[wir].farbe } }, runde, rang));
      el.append(flaeche);

      const laenge = pfad.getTotalLength(), versatz = laenge * 0.11;
      // Punkt auf der Strecke, spur = seitlicher Abstand zur Mitte
      function ort(weg, spur) {
        const l = ((versatz + weg * laenge) % laenge + laenge) % laenge;
        const a = pfad.getPointAtLength(l), b = pfad.getPointAtLength((l + 2) % laenge), w = Math.atan2(b.y - a.y, b.x - a.x);
        return { x: a.x - Math.sin(w) * spur, y: a.y + Math.cos(w) * spur, w: w * 180 / Math.PI };
      }
      const s = ort(0, 0);
      svg.querySelector('.start').innerHTML = `<g transform="translate(${s.x} ${s.y}) rotate(${s.w})"><rect x="-3" y="-26" width="6" height="52" fill="#fff"/><path d="M0-26V26" stroke="#1B1F4B" stroke-width="6" stroke-dasharray="6.5 6.5"/></g>`;
      const autos = teams.map((t, i) => {
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        const f = PA.TEAMS[t].farbe, rahmen = t === wir ? 'stroke="#fff" stroke-width="2"' : '';
        g.innerHTML = `<path d="M-7-6h4M4-6h4M-7 6h4M4 6h4" stroke="#0d1030" stroke-width="3"/><rect x="-11" y="-5" width="22" height="10" rx="4" fill="${f}" ${rahmen}/><rect x="0" y="-3.4" width="5" height="6.8" rx="1.5" fill="#1B1F4B"/>`;
        svg.querySelector('.autos').append(g);
        return { t, g, spur: (i - (teams.length - 1) / 2) * 9.5, weg: stand(ctx, t) / PA.RENNEN_TIPPS };
      });
      svg.querySelector('.autos').append(autos.find(a => a.t === wir).g);   // eigenes Auto zuoberst

      let n = tipps(ctx, ctx.ich.id), zeit = (ctx.live(ctx.ich.id) || {}).zeit || 0, gesendet = n, rahmen;
      const eigen = () => PA.schnitt([n, ...partner().map(s => tipps(ctx, s.id))]);
      flaeche.addEventListener('pointerdown', e => {
        e.preventDefault();
        if (eigen() >= ziel() || PA.jetzt() > ende(ctx)) return;
        n++; zeit = Math.round(PA.jetzt());
        if (eigen() >= ziel()) senden();
      });
      function senden() { if (n !== gesendet) { gesendet = n; ctx.sende({ n, zeit }); } }
      const takt = setInterval(senden, 150);

      (function zeichne() {
        rahmen = requestAnimationFrame(zeichne);
        autos.forEach(a => {
          const soll = Math.min(a.t === wir ? eigen() : stand(ctx, a.t), ziel()) / PA.RENNEN_TIPPS;
          a.weg += (soll - a.weg) * 0.14;
          const o = ort(a.weg, a.spur);
          a.g.setAttribute('transform', `translate(${o.x} ${o.y}) rotate(${o.w}) scale(1.25)`);
        });
      })();
      function neu() {
        const ich = eigen(), platz = 1 + teams.filter(t => {
          if (t === wir) return false;
          const a = zielzeit(ctx, t), b = zielzeit(ctx, wir);
          return a && b ? a < b : a ? true : b ? false : stand(ctx, t) > ich;
        }).length;
        runde.textContent = ich >= ziel() ? 'Im Ziel!' : `Runde ${Math.min(PA.RENNEN_RUNDEN, Math.floor(ich / PA.RENNEN_TIPPS) + 1)} von ${PA.RENNEN_RUNDEN}`;
        rang.textContent = platz + '. Rang';
      }
      neu();
      const uhr = setInterval(neu, 200);
      return { stopp() { cancelAnimationFrame(rahmen); clearInterval(takt); clearInterval(uhr); limite.stopp(); } };
    },

    dauer: () => LIMITE * 1000 + 500,
    fertig: ctx => PA.leitung.rennenVorbei(ctx, zielzeit) || PA.jetzt() > ende(ctx) + 300,
    auswerten: ctx => PA.leitung.rennwertung(ctx, zielzeit, stand,
      s => String(Math.floor(s / PA.RENNEN_TIPPS * 10) / 10).replace('.', ',') + ' Runden'),
    testspieler(ctx, s) {
      const l = ctx.live(s.id) || { n: 0, zeit: ctx.start };
      if (stand(ctx, s.team) >= ziel() || PA.jetzt() - l.zeit < 300) return;
      ctx.sendeFuer(s.id, { n: l.n + Math.round(PA.zufall(1.5, 4)), zeit: Math.round(PA.jetzt()) });
    },
  };
})();
