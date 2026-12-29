// ANSICHTEN: Was auf dem Handy zu sehen ist (ausser den Spielen selbst).
// Jede Funktion baut einen ganzen Bildschirm aus den aktuellen Raumdaten.

PA.ansichten = (function () {
  const { h } = PA, L = PA.lies;
  const team = t => PA.TEAMS[t];
  const farbe = t => ({ background: team(t).farbe });
  const namen = (R, t) => PA.aufzaehlen(L.team(R, t).map(s => s.name));
  const knopf = (text, klick, art) => h('button.knopf' + (art ? '.' + art : ''), { type: 'button', onclick: klick }, text);
  const leitungName = R => ((R.spieler || {})[R.leitung] || {}).name || 'die Leitung';

  // ---------- Startseite ----------
  function start(code) {
    const name = h('input', { id: 'name', maxlength: 12, autocomplete: 'given-name', placeholder: 'Dein Name', value: PA.app.meinName() });
    const raum = h('input', { id: 'raum', maxlength: 4, autocomplete: 'off', autocapitalize: 'characters', placeholder: 'ABCD', value: code || '' });
    const fehler = h('p.fehler', { role: 'alert' });
    const versuch = f => async () => {
      const n = name.value.trim();
      if (!n) { fehler.textContent = 'Gib zuerst deinen Namen ein.'; name.focus(); return; }
      fehler.textContent = '';
      try { await f(n); } catch (e) { fehler.textContent = e.message; }
    };
    const beitreten = versuch(n => PA.app.beitreten(raum.value.trim().toUpperCase(), n));
    return h('main.start', null,
      h('div.titel', null, PA.TEAMS.map((t, i) => h('span', { stil: farbe(i) }, ['Neu', 'jahrs-', 'Olym', 'pia', 'de'][i]))),
      h('form.start-form', { onsubmit: e => { e.preventDefault(); if (raum.value) beitreten(); } },
        h('label', { for: 'name' }, 'Dein Name'), name,
        h('label', { for: 'raum' }, 'Raum-Code'), raum,
        h('button.knopf', { type: 'submit' }, 'Beitreten'),
        fehler),
      h('div.oder', null, h('p', null, 'Noch kein Raum offen?'), knopf('Neuen Raum eröffnen', versuch(n => PA.app.eroeffnen(n)), 'leise'), knopf('So funktioniert es', anleitung, 'leise')),
      PA.datenbank.art === 'test' && h('p.testhinweis', null, 'Testmodus: Die Handys sind noch nicht verbunden. Du kannst aber alleine mit Testspielern ausprobieren.'));
  }

  function qr(link) {
    const q = qrcode(0, 'M'); q.addData(link); q.make();
    const el = h('div.qr', { role: 'img', 'aria-label': 'QR-Code zum Beitreten' });
    el.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    return el;
  }
  async function teilen(e) {
    const link = PA.app.link(), k = e.currentTarget;
    try {
      if (navigator.share) return await navigator.share({ title: 'Neujahrs-Olympiade', url: link });
      await navigator.clipboard.writeText(link);
      k.textContent = 'Link kopiert';
    } catch (f) { if (f.name !== 'AbortError') k.textContent = link; }
  }

  // ---------- Warteraum ----------
  function lobby(R) {
    const ich = PA.app.ich(), leite = R.leitung === ich.id;
    const alle = L.spieler(R), ohne = alle.filter(s => s.team == null);
    const chip = s => {
      const el = h('span.chip' + (s.id === ich.id ? '.ich' : '') + (s.online ? '' : '.weg') + (leite ? '.ziehbar' : ''), null, s.name,
        leite && s.id !== ich.id && h('button.x', { type: 'button', 'aria-label': s.name + ' entfernen',
          onpointerdown: e => e.stopPropagation(), onclick: () => PA.leitung.setze('spieler/' + s.id, null) }, '×'));
      if (leite) ziehbar(el, s);
      return el;
    };
    return h('main.lobby', null,
      h('div.raumkopf', null,
        h('div', null, h('p', null, 'Raum'), h('p.code', null, PA.app.code), h('button.knopf.klein', { type: 'button', onclick: teilen }, 'Link teilen')),
        qr(PA.app.link())),
      (ohne.length > 0 || leite) && h('div.ohne', { 'data-team': 'ohne' }, h('p', null, leite ? 'Ziehe die Namen in die Teams' : 'Noch ohne Team'), h('div.chips', null, ohne.map(chip))),
      h('div.teams', null, PA.TEAMS.map((t, i) => h('div.teamzeile' + (ich.team === i ? '.meins' : ''), { stil: farbe(i), 'data-team': i },
        h('button.wahl', { type: 'button', 'aria-pressed': String(ich.team === i), onclick: () => PA.leitung.setze('spieler/' + ich.id + '/team', i) },
          h('b', null, t.name), h('small', null, ich.team === i ? 'dein Team' : 'beitreten')),
        h('div.chips', null, L.team(R, i).map(chip))))),
      leite ? h('div.fuss', null,
          h('div.reihe', null, knopf('Teams auslosen', PA.leitung.teamsAuslosen, 'leise'), alle.length < 10 && knopf('+ Testspieler', PA.leitung.testspieler, 'leise')),
          h('div.reihe', null, knopf('Spiel testen', spielWaehlen, 'leise'), knopf('Ganzen Abend starten', () => starten())))
        : h('p.warten', null, 'Wähle dein Team. ' + leitungName(R) + ' startet das Spiel.'),
      knopf('So funktioniert es', anleitung, 'leise'));
  }

  // Namen mit dem Finger oder der Maus in ein Team ziehen (nur die Leitung)
  function ziehbar(el, s) {
    el.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      PA.app.zieht = true;                        // Bildschirm währenddessen nicht neu aufbauen
      const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      const geist = h('span.chip.geist', { stil: { width: r.width + 'px' } }, s.name);
      let x = e.clientX, y = e.clientY, ziel = null, rahmen;
      document.body.append(geist); el.classList.add('gezogen');
      (function bild() {
        rahmen = requestAnimationFrame(bild);
        geist.style.transform = `translate(${x - dx}px, ${y - dy}px)`;
        if (y < 36) scrollBy(0, -5); else if (y > innerHeight - 36) scrollBy(0, 5);
        const unter = document.elementFromPoint(x, y), neu = unter && unter.closest('[data-team]');
        if (neu !== ziel) { if (ziel) ziel.classList.remove('ziel'); if (neu) neu.classList.add('ziel'); ziel = neu; }
      })();
      const bewegt = e => { x = e.clientX; y = e.clientY; };
      const fertig = e => {
        cancelAnimationFrame(rahmen); geist.remove(); el.classList.remove('gezogen');
        ['pointermove', 'pointerup', 'pointercancel'].forEach((n, i) => el.removeEventListener(n, i ? fertig : bewegt));
        PA.app.zieht = false;
        if (ziel) ziel.classList.remove('ziel');
        if (ziel && e.type === 'pointerup') {
          const t = ziel.dataset.team === 'ohne' ? null : Number(ziel.dataset.team);
          if (t !== (s.team ?? null)) PA.leitung.setze('spieler/' + s.id + '/team', t);
        }
        PA.app.zeichnen();
      };
      el.addEventListener('pointermove', bewegt);
      el.addEventListener('pointerup', fertig);
      el.addEventListener('pointercancel', fertig);
    });
  }

  // ---------- Anleitung ----------
  function anleitung() {
    const dlg = h('dialog.anleitung', { onclose: () => dlg.remove(), 'aria-label': 'So funktioniert es' });
    const zu = () => h('button.knopf', { type: 'button', onclick: () => dlg.close() }, 'Schliessen');
    const abschnitt = (titel, ...inhalt) => h('section', null, h('h2', null, titel), inhalt);
    const p = text => h('p', null, text);
    const spiele = art => Object.values(PA.spiele).filter(s => s.art === art).map(s => h('details', null, h('summary', null, s.name), p(s.regel)));
    const G = PA.GRUPPEN_PUNKTE[5], max = Math.max(...PA.EINSAETZE);
    const zeile = (a, b) => h('li', null, h('span', null, a), h('b', null, b));
    dlg.append(
      h('h1', null, 'So funktioniert es'),
      abschnitt('Worum es geht', p('Ihr spielt in Zweierteams gegeneinander, jeder auf dem eigenen Handy. Wer am Schluss am meisten Punkte hat, gewinnt die Olympiade.')),
      abschnitt('Der Ablauf', h('ol.schritte', null,
        h('li', null, 'Eine Person eröffnet einen Raum und ist die Spielleitung. Alle anderen scannen den QR-Code oder geben den Raum-Code ein.'),
        h('li', null, 'Die Teams werden ausgelost, von der Spielleitung eingeteilt oder selbst gewählt.'),
        h('li', null, 'Es wechseln sich Spiele für alle und Duelle ab. Bei 5 Teams sind es 20 Runden, und jedes Team tritt einmal gegen jedes andere an.'),
        h('li', null, 'Vor jeder Runde steht die Regel auf dem Handy. Tippt auf «Ich bin bereit», dann geht es los.'),
        h('li', null, 'Nach jeder Runde seht ihr das Resultat und die Rangliste. Die Spielleitung tippt auf «Weiter».'))),
      abschnitt('Spiele für alle', p('Alle Teams spielen gleichzeitig. Bei 5 Teams gibt es Punkte nach Rang:'),
        h('ul.punkteliste', null, G.map((n, i) => zeile(`${i + 1}. Rang`, PA.punkteText(n)))),
        p(`Ausnahme «Schätzen und Wetten»: ${PA.punkteText(PA.SCHAETZ_PUNKTE)} für die beste Schätzung, dazu kommt der Gewinn oder Verlust aus eurer Wette.`)),
      abschnitt('Duelle', p(`Zwei Teams treten gegeneinander an. Der Sieger bekommt ${PA.punkteText(PA.DUELL_PUNKTE)}, der Verlierer nichts.`),
        p(`Die anderen Teams wetten vorher, wer gewinnt. Ihr setzt bis zu ${PA.punkteText(max)}. Liegt ihr richtig, gewinnt ihr euren Einsatz dazu, liegt ihr falsch, verliert ihr ihn. Ihr dürft auch nichts setzen.`),
        p('Bei Duellen in echt stimmen die zuschauenden Teams am Handy ab, wer gewonnen hat. Jedes Team hat eine Stimme.')),
      abschnitt('Gut zu wissen', h('ul.punkteliste', null,
        zeile('Jedes Team startet mit', PA.punkteText(PA.STARTPUNKTE)),
        zeile(`Die letzten ${PA.DOPPELTE_RUNDEN} Runden`, 'zählen doppelt'),
        zeile('Tiefster Stand', '0 Punkte')),
        p('Die doppelte Wertung gilt für die Spielpunkte, bei Duellen nicht für die Wetten.'),
        p('Wer eine Runde verliert, nimmt einen Schluck oder macht eine Aufgabe, die die anderen bestimmen. Alkohol ist nie Pflicht.')),
      abschnitt('Für die Spielleitung', p('Dein Handy führt durch den Abend. Ziehe im Warteraum die Namen in die Teams oder lose sie aus. Im Menü kannst du eine Runde überspringen oder das Spiel abbrechen. Fällt dein Handy aus, übernimmt automatisch ein anderes.'),
        p('Bereitlegen: 4 Flaschendeckel, 2 PET-Flaschen und 4 Becher.')),
      abschnitt('Alle Spiele', h('h3', null, 'Für alle Teams'), spiele('gruppe'), h('h3', null, 'Duelle'), spiele('duell')),
      h('div.dialogfuss', null, zu()));
    document.body.append(dlg); dlg.showModal(); dlg.scrollTop = 0;
  }

  function starten(nurSpiel) {
    if (!PA.leitung.abendStarten(nurSpiel)) PA.app.melden('Es braucht mindestens zwei Teams.');
  }
  // Ein einzelnes Spiel ausprobieren
  function spielWaehlen() {
    const dlg = h('dialog.menue', { onclose: () => dlg.remove() });
    const liste = art => Object.entries(PA.spiele).filter(([, s]) => s.art === art).map(([k, s]) => knopf(s.name, () => { dlg.close(); starten(k); }, 'leise'));
    dlg.append(h('h2', null, 'Welches Spiel?'), h('p', null, 'Alle zusammen'), ...liste('gruppe'), h('p', null, 'Duelle'), ...liste('duell'), knopf('Schliessen', () => dlg.close()));
    document.body.append(dlg); dlg.showModal();
  }

  // ---------- Kopfzeile während des Spiels ----------
  function kopf(R) {
    const ich = PA.app.ich();
    return h('header.kopf', null,
      ich.team != null && h('p', null, h('b', null, team(ich.team).name), ' ' + PA.punkteText(L.punkte(R, ich.team))),
      h('button.menueknopf', { type: 'button', onclick: menue }, 'Menü'));
  }
  function rundeText(R) {
    const p = L.runde(R);
    return h('p.runde', null, `Runde ${R.lage.runde + 1} von ${R.plan.length}` + (p.doppelt ? ', zählt doppelt!' : ''));
  }

  // ---------- Vor der Runde ----------
  function intro(R) {
    const ich = PA.app.ich(), p = L.runde(R), spiel = PA.spiele[p.spiel], d = L.duell(R);
    const dabei = !d || d.includes(ich.team), warten = PA.leitung.wartenAuf(R);
    const unten = h('div.fuss', null,
      dabei && (L.bereit(R, ich.id) ? h('p.ok', null, 'Du bist bereit.')
        : knopf('Ich bin bereit', () => PA.leitung.setze('bereit/' + ich.id, R.lage.runde))),
      warten.length > 0 && h('p.warten', null, 'Es fehlt noch: ' + PA.aufzaehlen(warten)),
      R.leitung === ich.id && warten.length > 0 && (!dabei || L.bereit(R, ich.id)) && knopf('Trotzdem starten', PA.leitung.rundeStarten, 'leise'));
    if (!d) {
      return h('main.intro', { stil: farbe(ich.team ?? 0) }, kopf(R),
        h('div.mitte', null, rundeText(R), h('h1', null, spiel.name), h('p.regel', null, spiel.regel), h('p.wer', null, 'Alle spielen gleichzeitig.')), unten);
    }
    const haelfte = t => h('div.haelfte', { stil: farbe(t) }, h('b', null, team(t).name), h('span', null, namen(R, t)));
    return h('main.intro.duell', null, kopf(R),
      h('div.gegner', null, haelfte(d[0]), h('span.vs', null, 'gegen'), haelfte(d[1])),
      h('div.mitte', null, rundeText(R), h('h1', null, spiel.name), h('p.regel', null, spiel.regel)),
      !dabei && wette(R, d, ich), unten);
  }

  let auswahl = {};                               // noch nicht abgeschickte Wette
  function wette(R, d, ich) {
    if (ich.team == null) return null;
    const w = L.wette(R, ich.team), punkte = L.punkte(R, ich.team);
    if (w) return h('div.wette', null, h('p.ok', null, w.einsatz ? `Ihr setzt ${PA.punkteText(w.einsatz)} auf ${team(w.auf).name}.` : 'Ihr setzt diesmal nichts.'));
    if (auswahl.runde !== R.lage.runde) auswahl = { runde: R.lage.runde, auf: null };
    const setzen = e => PA.leitung.setze('wetten/' + ich.team, { runde: R.lage.runde, auf: auswahl.auf ?? d[0], einsatz: e });
    return h('div.wette', null,
      h('p', null, 'Wer gewinnt? Sprecht euch ab, ihr habt eine Wette pro Team.'),
      h('div.reihe', null, d.map(t => h('button.knopf.wettteam', { type: 'button', 'aria-pressed': String(auswahl.auf === t), stil: farbe(t),
        onclick: () => { auswahl.auf = t; PA.app.zeichnen(true); } }, team(t).name))),
      h('div.reihe', null, PA.EINSAETZE.map(e => h('button.knopf.leise', { type: 'button',
        disabled: e > punkte || (e > 0 && auswahl.auf == null), onclick: () => setzen(e) }, e ? String(e) : 'Nichts'))));
  }

  // ---------- Countdown vor dem Spiel ----------
  function countdown(R, bisStart) {
    const ich = PA.app.ich(), p = L.runde(R), d = L.duell(R), dabei = !d || d.includes(ich.team);
    const zahl = h('p.zahl');
    const el = h('main.countdown', { stil: farbe(dabei && ich.team != null ? ich.team : d ? d[0] : 0) },
      h('p', null, PA.spiele[p.spiel].name), zahl,
      h('p', null, dabei ? 'Du spielst mit!' : `${team(d[0]).name} gegen ${team(d[1]).name}`));
    const zeige = () => { zahl.textContent = Math.max(1, Math.min(3, Math.ceil(bisStart() / 1000))); };
    zeige();
    const uhr = setInterval(zeige, 100);
    return { el, stopp: () => clearInterval(uhr) };
  }

  // ---------- Resultat ----------
  function rangliste(R, plus) {
    const max = Math.max(1, ...L.rangliste(R).map(x => x.p));
    return h('ol.rangliste', null, L.rangliste(R).map(({ t, p }) => h('li', null,
      h('div.balken', { stil: { ...farbe(t), '--b': 0.42 + 0.58 * p / max } }, h('b', null, team(t).name), h('span', null, String(p))),
      plus && plus[t] ? h('span.plus', null, (plus[t] > 0 ? '+' : '−') + Math.abs(plus[t])) : null)));
  }

  function resultat(R) {
    const ich = PA.app.ich(), r = R.resultat || {}, d = L.duell(R), texte = r.texte || {}, plus = r.plus || {}, trinkt = r.trinkt || [];
    const sieger = r.niemand ? null : d ? (r.sieger >= 0 ? r.sieger : null) : r.reihe[0];
    const reihe = d ? (sieger == null ? d : [sieger, d.find(t => t !== sieger)]) : r.reihe;
    const wetten = d ? L.aktiveTeams(R).filter(t => !d.includes(t)).map(t => ({ t, w: L.wette(R, t) })).filter(x => x.w && x.w.einsatz) : [];
    return h('main.resultat', { stil: sieger == null ? {} : farbe(sieger) }, kopf(R),
      h('div.mitte', null,
        h('p', null, PA.spiele[L.runde(R).spiel].name),
        h('h1', null, r.niemand ? 'Niemand gewinnt' : sieger == null ? 'Unentschieden' : team(sieger).name + ' gewinnt!'),
        r.info && h('p.info', null, r.info),
        reihe.some(t => texte[t]) && h('ul.werte', null, reihe.map(t => h('li', null, h('b', null, team(t).name), h('span', null, texte[t] || '')))),
        trinkt.length > 0 && h('p.trinkt' + (trinkt.includes(ich.team) ? '.du' : ''), null,
          (trinkt.includes(ich.team) ? 'Ihr seid dran: ' : PA.aufzaehlen(trinkt.map(t => team(t).name)) + ': ') + 'ein Schluck oder eine Aufgabe.'),
        wetten.length > 0 && h('p.wettinfo', null, wetten.map(({ t, w }) =>
          h('span', null, `${team(t).name} hat ${w.einsatz} auf ${team(w.auf).name} gesetzt` + (sieger == null ? ' und behält sie.' : w.auf === sieger ? ' und gewinnt.' : ' und verliert.'))))),
      h('div.tafel', null, h('h2', null, 'Rangliste'), rangliste(R, plus),
        R.leitung === ich.id ? knopf(R.lage.runde + 1 < R.plan.length ? 'Weiter' : 'Zur Siegerehrung', PA.leitung.weiter)
          : h('p.warten', null, 'Weiter geht es, sobald ' + leitungName(R) + ' tippt.')));
  }

  function ende(R) {
    const l = L.rangliste(R), beste = l.filter(x => x.p === l[0].p);
    return h('main.resultat.ende', { stil: farbe(l[0].t) }, kopf(R),
      h('div.mitte', null, h('p', null, 'Die Olympiade gewinnt'), h('h1', null, PA.aufzaehlen(beste.map(x => team(x.t).name))),
        h('p.wer', null, 'Bravo ' + PA.aufzaehlen(beste.flatMap(x => L.team(R, x.t).map(s => s.name))) + '!')),
      h('div.tafel', null, h('h2', null, 'Schlussrangliste'), rangliste(R),
        R.leitung === PA.app.id && knopf('Zurück zum Warteraum', () => PA.leitung.setze('lage', { phase: 'lobby', runde: -1 }))));
  }

  // ---------- Menü ----------
  function menue() {
    const R = PA.app.raum, leite = R.leitung === PA.app.id;
    const dlg = h('dialog.menue', { onclose: () => dlg.remove() });
    const tun = f => () => { dlg.close(); f(); };
    // Heikle Aktionen brauchen einen zweiten Tipp
    const sicher = (text, f) => { let einmal = false; return knopf(text, e => { if (einmal) return tun(f)(); einmal = true; e.currentTarget.textContent = 'Sicher? Nochmals tippen'; }, 'leise'); };
    dlg.append(
      h('p.code', null, PA.app.code), qr(PA.app.link()),
      h('p', null, leite ? 'Du leitest das Spiel.' : leitungName(R) + ' leitet das Spiel.'),
      !leite ? knopf('Leitung übernehmen', tun(() => PA.leitung.setze('leitung', PA.app.id)), 'leise') : '',
      leite && R.lage.phase !== 'ende' ? sicher('Runde überspringen', PA.leitung.weiter) : '',
      leite ? sicher('Spiel abbrechen', () => PA.leitung.setze('lage', { phase: 'lobby', runde: -1 })) : '',
      knopf('So funktioniert es', tun(anleitung), 'leise'),
      sicher('Raum verlassen', PA.app.verlassen),
      knopf('Schliessen', () => dlg.close()));
    document.body.append(dlg);
    dlg.showModal();
  }

  return { menue, start, lobby, intro, countdown, resultat, ende };
})();
