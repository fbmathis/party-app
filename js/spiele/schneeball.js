// SCHNEEBALLSCHLACHT: Alle laufen als Figuren durchs selbe Feld. Wer eine fremde Figur
// antippt, trifft sie. Die Wege stehen schon beim Start fest, jedes Handy rechnet sie
// selbst aus. So sehen alle dasselbe, ohne dass ständig Daten fliessen.
(function () {
  const { h } = PA, NACHLADEN = 500, SCHUTZ = 2500, RADIUS = 36;   // Millisekunden, Millisekunden, Pixel
  const dauer = () => PA.SCHNEEBALL_ZEIT * 1000;
  const getroffen = id => ((PA.app.raum.live || {}).treffer || {})[id];
  const geschuetzt = id => { const g = getroffen(id); return !!g && PA.jetzt() - g.zeit < SCHUTZ; };
  // Ort einer Figur zu einer Zeit, in Prozent des Felds
  function ort(w, sek) {
    const s = i => Math.sin(w[i] * sek + w[i + 1]);
    return [50 + 42 * (0.6 * s(0) + 0.4 * s(2)), 50 + 41 * (0.6 * s(4) + 0.4 * s(6))];
  }
  function werfen(ctx, von, ziel, n) {
    ctx.sendeFuer(von, { n, zeit: Math.round(PA.jetzt()) });
    PA.leitung.setze('live/treffer/' + ziel, { zeit: Math.round(PA.jetzt()), von });
  }

  PA.spiele.schneeball = {
    name: 'Schneeballschlacht',
    regel: `Ihr lauft alle als Figuren durch den Schnee. Tippe auf die Figuren der anderen Teams, um sie zu treffen. Zielen lohnt sich: Nach jedem Wurf brauchst du eine halbe Sekunde für den nächsten Ball. Wer getroffen wird, hat kurz Schnee auf dem Bildschirm. Weisse Figuren sind einen Moment geschützt. Nach ${PA.SCHNEEBALL_ZEIT} Sekunden gewinnt das Team mit den meisten Treffern.`,
    vorbereiten(ctx) {
      const wege = {}, r = (a, b) => Math.round(PA.zufall(a, b) * 100) / 100;
      ctx.spieler().forEach(s => { wege[s.id] = [0, 1, 2, 3].flatMap(i => [r(i % 2 ? 1.3 : 0.6, i % 2 ? 1.9 : 1), r(0, 6.28)]); });
      return { wege };
    },
    spielen(el, ctx) {
      const limite = PA.zeitlimite(PA.SCHNEEBALL_ZEIT, () => ctx.start + dauer());
      let n = (ctx.live(ctx.ich.id) || {}).n || 0, bereit = 0, rahmen, vorbei = false, letzter = (getroffen(ctx.ich.id) || {}).zeit || 0, tauen;
      const zahl = h('b', null, String(n)), feld = h('div.schneefeld'), schnee = h('div.schnee', { hidden: true }), ball = h('i');
      const figuren = ctx.spieler().filter(s => ctx.daten.wege[s.id]).map(s => {
        const f = PA.TEAMS[s.team].farbe, fig = h('div.figur' + (s.id === ctx.ich.id ? '.ich' : ''));
        fig.innerHTML = `<svg viewBox="0 0 40 46" aria-hidden="true"><rect x="13" y="38" width="5" height="7" rx="2" fill="#1B1F4B"/><rect x="22" y="38" width="5" height="7" rx="2" fill="#1B1F4B"/><rect x="8" y="22" width="24" height="19" rx="8" fill="${f}" stroke="#1B1F4B" stroke-width="2"/><circle cx="20" cy="15" r="9" fill="#FFE2C6" stroke="#1B1F4B" stroke-width="2"/><path d="M10 13a10 10 0 0 1 20 0z" fill="${f}" stroke="#1B1F4B" stroke-width="2"/><circle cx="20" cy="3.5" r="3" fill="#fff" stroke="#1B1F4B" stroke-width="1.5"/><circle cx="17" cy="17" r="1.3" fill="#1B1F4B"/><circle cx="23" cy="17" r="1.3" fill="#1B1F4B"/></svg>`;
        fig.append(h('span', null, s.name));
        feld.append(fig);
        return { ...s, fig };
      });
      const flaeche = h('div.brettspiel.schneeball', null, limite.el, h('div.schneekopf', null, h('p', null, zahl, ' Treffer'), h('span.ball', null, ball)), feld, schnee);
      el.append(flaeche);
      const wo = id => ort(ctx.daten.wege[id], Math.max(0, ctx.vergangen) / 1000);

      feld.addEventListener('pointerdown', e => {
        e.preventDefault();
        const t = performance.now();
        if (vorbei || t < bereit) return;
        bereit = t + NACHLADEN;
        ball.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], NACHLADEN);
        const r = feld.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        // Die nächste fremde Figur unter dem Finger
        const ziel = figuren.filter(f => f.team !== ctx.ich.team && !geschuetzt(f.id))
          .map(f => { const [a, b] = wo(f.id); return { f, d: Math.hypot(a / 100 * r.width - x, b / 100 * r.height - y) }; })
          .sort((a, b) => a.d - b.d)[0];
        const flug = h('div.flugball'); feld.append(flug);
        flug.animate([{ transform: `translate(${r.width / 2}px, ${r.height}px) scale(1.6)` }, { transform: `translate(${x}px, ${y}px) scale(1)` }], { duration: 180, easing: 'ease-out' })
          .finished.then(() => { flug.style.transform = `translate(${x}px, ${y}px)`; flug.classList.add('platsch'); setTimeout(() => flug.remove(), 260); }).catch(() => flug.remove());
        if (ziel && ziel.d < RADIUS) { n++; zahl.textContent = n; werfen(ctx, ctx.ich.id, ziel.f.id, n); }
      });

      function einschneien(von) {
        schnee.replaceChildren(...Array.from({ length: 16 }, () => { const g = PA.zufall(24, 52); return h('i', { stil: { width: g + 'vw', height: g + 'vw', left: PA.zufall(-14, 78) + '%', top: PA.zufall(-10, 82) + '%' } }); }),
          h('p', null, 'Getroffen von ' + ctx.name(von) + '!'));
        schnee.hidden = false; schnee.classList.remove('taut'); void schnee.offsetWidth; schnee.classList.add('taut');
        if (navigator.vibrate) navigator.vibrate(90);
        clearTimeout(tauen); tauen = setTimeout(() => { schnee.hidden = true; }, 1300);
      }
      function neu() {
        const g = getroffen(ctx.ich.id);
        if (g && g.zeit > letzter) { letzter = g.zeit; if (!vorbei) einschneien(g.von); }
      }
      (function bild() {
        rahmen = requestAnimationFrame(bild);
        if (vorbei) return;
        if (ctx.vergangen > dauer()) {
          vorbei = true;
          flaeche.replaceChildren(h('p.riesenzahl', null, String(n)), h('p.spieltext', null, 'Treffer für dich'));
          return;
        }
        const b = feld.clientWidth, hh = feld.clientHeight;
        figuren.forEach(f => {
          const [x, y] = wo(f.id);
          f.fig.style.transform = `translate(${x / 100 * b}px, ${y / 100 * hh}px)`;
          f.fig.style.zIndex = Math.round(y);
          f.fig.classList.toggle('weiss', geschuetzt(f.id));
        });
      })();
      return { neu, stopp() { cancelAnimationFrame(rahmen); clearTimeout(tauen); limite.stopp(); } };
    },
    dauer: () => dauer() + 400,
    fertig: () => false,
    auswerten: ctx => PA.leitung.einzelwertung(ctx, { besser: 'gross', wert: l => (l && l.n) || 0,
      text: w => { const z = String(Math.round(w * 10) / 10).replace('.', ','); return z + ' Treffer'; } }),
    testspieler(ctx, s) {
      const l = ctx.live(s.id) || { n: 0, zeit: ctx.start };
      if (ctx.vergangen > dauer() || PA.jetzt() - l.zeit < PA.zufall(1100, 5000)) return;
      const ziele = ctx.spieler().filter(x => x.team !== s.team && !geschuetzt(x.id));
      if (ziele.length) werfen(ctx, s.id, PA.mischen(ziele)[0].id, l.n + 1);
    },
  };
})();
