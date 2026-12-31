// RENNAUTO: Jedes Team treibt sein Auto über eine lange Runde an. Jeder Tipp zählt.
(function () {
  const { h } = PA;
  const LIMITE = PA.RENNEN_ZEIT;
  const STRECKE = 'M32 330V62A37 37 0 0 1 69 25H231A37 37 0 0 1 231 99H132A37 37 0 0 0 132 173H231A37 37 0 0 1 231 247H132A37 37 0 0 0 132 321H231A37 37 0 0 1 231 395H69A37 37 0 0 1 32 358Z';
  const ziel = () => PA.RENNEN_TIPPS;   // pro Person
  const tipps = (ctx, id) => (ctx.live(id) || {}).n || 0;
  const stand = (ctx, t) => PA.schnitt(ctx.mitglieder(t).map(s => tipps(ctx, s.id)));
  const zielzeit = (ctx, t) => stand(ctx, t) < ziel() ? null : Math.max(...ctx.mitglieder(t).map(s => (ctx.live(s.id) || {}).zeit || 0));
  const ende = ctx => ctx.start + LIMITE * 1000;

  PA.spiele.rennen = {
    name: 'Rennauto',
    regel: `Tippt so schnell ihr könnt auf den Bildschirm, alle Finger sind erlaubt. Jeder Tipp treibt euer Auto an, die Tipps von euch beiden zählen zusammen. Es ist nur eine Runde, aber eine lange. Wer zuerst im Ziel ist, gewinnt.`,
    vorbereiten: () => ({}),

    spielen(el, ctx) {
      const wir = ctx.ich.team, teams = ctx.teams, partner = () => ctx.mitglieder(wir).filter(s => s.id !== ctx.ich.id);
      const bild = h('div.strecke');
      bild.innerHTML = `<svg viewBox="-2 -12 304 444" aria-hidden="true"><path class="rand" d="${STRECKE}"/><path class="belag" d="${STRECKE}"/><path class="mitte-linie" d="${STRECKE}"/><g class="start"></g><g class="autos"></g></svg>`;
      const svg = bild.firstChild, pfad = svg.querySelector('.belag');
      const runde = h('p.renn-runde'), rang = h('p.renn-rang'), limite = PA.zeitlimite(LIMITE, () => ende(ctx));
      const flaeche = h('div.rennen', null, limite.el, bild, h('div.renn-fuss', { stil: { background: PA.TEAMS[wir].farbe } }, runde, rang));
      el.append(flaeche);

      const laenge = pfad.getTotalLength(), versatz = 0;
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
        return { t, g, spur: (i - (teams.length - 1) / 2) * 9, weg: stand(ctx, t) / PA.RENNEN_TIPPS };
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
        runde.textContent = ich >= ziel() ? 'Im Ziel!' : `${Math.floor(ich / ziel() * 100)} % geschafft`;
        rang.textContent = platz + '. Rang';
      }
      neu();
      const uhr = setInterval(neu, 200);
      return { stopp() { cancelAnimationFrame(rahmen); clearInterval(takt); clearInterval(uhr); limite.stopp(); } };
    },

    dauer: () => LIMITE * 1000 + 500,
    fertig: ctx => PA.leitung.rennenVorbei(ctx, zielzeit),
    auswerten: ctx => PA.leitung.rennwertung(ctx, zielzeit, stand,
      s => Math.floor(s / ziel() * 100) + ' % der Strecke'),
    testspieler(ctx, s) {
      const l = ctx.live(s.id) || { n: 0, zeit: ctx.start };
      if (stand(ctx, s.team) >= ziel() || PA.jetzt() - l.zeit < 300) return;
      ctx.sendeFuer(s.id, { n: l.n + Math.round(PA.zufall(1.5, 4)), zeit: Math.round(PA.jetzt()) });
    },
  };
})();
