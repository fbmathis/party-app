// DUELLE IN ECHT und ANAGRAMM: Die Zuschauer entscheiden am Handy, wer gewonnen hat.
// Jedes Zuschauerteam hat eine Stimme, die Mehrheit zählt.
(function () {
  const { h } = PA;

  // Wer stimmt ab? Die anderen Teams. Gibt es keine, müssen sich die zwei Teams einig sein.
  function richter(ctx) {
    const da = PA.lies.aktiveTeams(PA.app.raum).filter(t => ctx.mitglieder(t).some(s => s.online));
    const andere = da.filter(t => !ctx.duell.includes(t));
    return andere.length ? andere : ctx.duell;
  }
  function stimme(ctx, t) {
    const l = ctx.mitglieder(t).map(s => ctx.live(s.id)).filter(l => l && l.stimme != null).sort((a, b) => b.zeit - a.zeit)[0];
    return l ? l.stimme : null;
  }
  function entscheid(ctx) {
    const r = richter(ctx), noetig = r === ctx.duell ? 2 : Math.floor(r.length / 2) + 1;
    return ctx.duell.find(t => r.filter(x => stimme(ctx, x) === t).length >= noetig) ?? null;
  }

  function abstimmen(ctx, titel) {
    const text = h('p.spieltext', null, titel);
    const knoepfe = ctx.duell.map(t => h('button', { type: 'button', stil: { background: PA.TEAMS[t].farbe },
      onclick: () => ctx.sende({ stimme: t, zeit: Math.round(PA.jetzt()) }) }, h('b', null, PA.TEAMS[t].name), h('span')));
    return {
      el: h('div.abstimmung', null, text, h('div.antworten', null, knoepfe)),
      neu() {
        const r = richter(ctx), meine = stimme(ctx, ctx.ich.team);
        ctx.duell.forEach((t, i) => {
          knoepfe[i].setAttribute('aria-pressed', String(meine === t));
          const n = r.filter(x => stimme(ctx, x) === t).length;
          knoepfe[i].lastChild.textContent = n ? n + (n === 1 ? ' Stimme' : ' Stimmen') : '';
        });
        const alle = r.every(x => stimme(ctx, x) != null);
        text.textContent = alle && entscheid(ctx) == null ? 'Ihr seid euch nicht einig, einigt euch!' : titel;
      },
    };
  }
  const gemeinsam = {
    zuschauerTesten: true, menue: true,
    dauer: () => 300000,
    fertig: ctx => entscheid(ctx) != null,
    auswerten: ctx => ({ sieger: entscheid(ctx), texte: {} }),
    // Testspieler schliessen sich den echten Stimmen an, sonst raten sie nach einer Weile
    testspieler(ctx, s) {
      const r = richter(ctx);
      if (!r.includes(s.team) || stimme(ctx, s.team) != null || ctx.mitglieder(s.team).some(m => !m.test)) return;
      const echt = r.filter(t => ctx.mitglieder(t).some(m => !m.test));
      const s1 = echt.map(t => stimme(ctx, t)).find(x => x != null);
      if (s1 != null) ctx.sendeFuer(s.id, { stimme: s1, zeit: Math.round(PA.jetzt()) });
      else if (!echt.length && ctx.vergangen > 8000) ctx.sendeFuer(s.id, { stimme: ctx.duell[0], zeit: Math.round(PA.jetzt()) });
    },
  };

  function echt(id, name, regel, kurz) {
    const bild = (el, ctx) => {
      const stimmt = richter(ctx).includes(ctx.ich.team), a = abstimmen(ctx, 'Wer hat gewonnen?'), uhr = h('p.stoppuhr');
      const nameVon = t => h('p', { stil: { background: PA.TEAMS[t].farbe } }, h('b', null, PA.TEAMS[t].name), ' ', PA.aufzaehlen(ctx.mitglieder(t).map(s => s.name)));
      el.append(h('div.brettspiel.scrollt', null, h('div.paarung', null, ctx.duell.map(nameVon)),
        h('p.riesenwort', null, name), h('p.frage', null, kurz), uhr,
        stimmt ? a.el : h('p.spieltext', null, 'Los geht’s! Die anderen entscheiden am Handy, wer gewonnen hat.')));
      const zeit = () => { const s = Math.max(0, Math.floor(ctx.vergangen / 1000)); uhr.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
      zeit(); a.neu();
      const takt = setInterval(zeit, 250);
      return { neu: a.neu, stopp: () => clearInterval(takt) };
    };
    PA.spiele[id] = { name, art: 'duell', regel, vorbereiten: () => ({}), spielen: bild, zuschauen: bild, ...gemeinsam };
  }
  echt('deckel', 'Deckel an die Wand', 'Alle vier werfen je einen Flaschendeckel aus etwa 3 Metern. Der Deckel, der am nächsten an der Wand liegt, gewinnt für sein Team. Holt vier Deckel!', 'Je ein Wurf. Wer am nächsten an der Wand liegt, gewinnt.');
  echt('flaschenflip', 'Flaschen-Flip', 'Jedes Team braucht eine PET-Flasche, etwa zu einem Drittel gefüllt. Werft sie so, dass sie aufrecht landet. Nach jedem Versuch ist der Partner dran. Die erste stehende Flasche gewinnt.', 'Partner wechseln sich ab. Die erste stehende Flasche gewinnt.');
  echt('becherflip', 'Becher-Flip', 'Jeder braucht einen Becher. Stellt ihn auf die Tischkante und schnippt ihn so hoch, dass er kopfüber landet. Erst wenn das klappt, darf der Partner. Das schnellere Team gewinnt.', 'Stafette: Erst wenn dein Becher kopfüber steht, darf der Partner.');
  echt('einbein', 'Einbeinstand', 'Alle vier stehen auf ein Bein und schliessen die Augen. Wer absteht oder die Augen öffnet, ist draussen. Wer zuletzt noch steht, gewinnt für sein Team. Macht genug Platz!', 'Augen zu, ein Bein hoch. Wer zuletzt steht, gewinnt.');
  echt('schere', 'Schere, Stein, Papier', 'Alle vier spielen gleichzeitig. Wer allein gewinnt, holt den Sieg fürs Team. Wer allein verliert, scheidet aus. Bei allem anderen wiederholt ihr.', 'Allein gewonnen: Sieg! Allein verloren: draussen. Sonst nochmals.');

  // ---------- Anagramm ----------
  const TIPP = 25000, SCHLUSS = 75000;
  PA.spiele.anagramm = {
    name: 'Anagramm', art: 'duell',
    regel: 'Die vier Spieler sehen ein Wort mit vertauschten Buchstaben. Wer die Lösung zuerst laut sagt, gewinnt für sein Team. Alle anderen sehen das richtige Wort und entscheiden.',
    vorrat: () => PA.ANAGRAMME.length,
    vorbereiten(ctx) {
      const wort = PA.ANAGRAMME[ctx.nr ?? Math.floor(Math.random() * PA.ANAGRAMME.length)];
      let m; do m = PA.mischen([...wort]).join(''); while (m === wort || m[0] === wort[0]);
      return { wort, gemischt: m };
    },
    spielen(el, ctx) {
      const stimmt = richter(ctx) === ctx.duell || richter(ctx).includes(ctx.ich.team), a = abstimmen(ctx, 'Wer hat es zuerst gesagt?');
      const tipp = h('p.spieltext', null, 'Ruft die Lösung laut!');
      el.append(h('div.brettspiel.scrollt', null, h('div.buchstaben', null, [...ctx.daten.gemischt].map(b => h('span', null, b))), tipp, stimmt && a.el));
      const takt = setInterval(() => { if (ctx.vergangen > TIPP) tipp.textContent = `Tipp: Das Wort beginnt mit ${ctx.daten.wort[0]}.`; }, 300);
      a.neu();
      return { neu: a.neu, stopp: () => clearInterval(takt) };
    },
    zuschauen(el, ctx) {
      const a = abstimmen(ctx, 'Wer hat es zuerst gesagt?');
      el.append(h('div.brettspiel.scrollt', null, h('p.spieltext', null, 'Die Lösung, nicht verraten!'), h('p.riesenwort.loesung', null, ctx.daten.wort),
        h('p.spieltext', null, 'Die Spieler sehen: ' + ctx.daten.gemischt), a.el));
      a.neu();
      return { neu: a.neu };
    },
    ...gemeinsam,
    dauer: () => SCHLUSS,
    auswerten: ctx => ({ sieger: entscheid(ctx), texte: {}, info: `Das Wort war ${ctx.daten.wort}.` }),
  };
})();
