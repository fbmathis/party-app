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
      h('div.oder', null, h('p', null, 'Noch kein Raum offen?'), knopf('Neuen Raum eröffnen', versuch(n => PA.app.eroeffnen(n)), 'leise')),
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
    const chip = s => h('span.chip' + (s.id === ich.id ? '.ich' : '') + (s.online ? '' : '.weg'), null, s.name,
      leite && s.id !== ich.id && h('button.x', { type: 'button', 'aria-label': s.name + ' entfernen',
        onclick: e => { e.stopPropagation(); PA.leitung.setze('spieler/' + s.id, null); } }, '×'));
    return h('main.lobby', null,
      h('div.raumkopf', null,
        h('div', null, h('p', null, 'Raum'), h('p.code', null, PA.app.code), h('button.knopf.klein', { type: 'button', onclick: teilen }, 'Link teilen')),
        qr(PA.app.link())),
      h('div.teams', null, PA.TEAMS.map((t, i) => h('div.teamzeile' + (ich.team === i ? '.meins' : ''), { stil: farbe(i) },
        h('button.wahl', { type: 'button', 'aria-pressed': String(ich.team === i), onclick: () => PA.leitung.setze('spieler/' + ich.id + '/team', i) },
          h('b', null, t.name), h('small', null, ich.team === i ? 'dein Team' : 'beitreten')),
        h('div.chips', null, L.team(R, i).map(chip))))),
      ohne.length > 0 && h('div.ohne', null, h('p', null, 'Noch ohne Team'), h('div.chips', null, ohne.map(chip))),
      leite ? h('div.fuss', null,
          h('div.reihe', null, knopf('Teams auslosen', PA.leitung.teamsAuslosen, 'leise'), alle.length < 10 && knopf('+ Testspieler', PA.leitung.testspieler, 'leise')),
          h('div.reihe', null, knopf('Spiel testen', spielWaehlen, 'leise'), knopf('Ganzen Abend starten', () => starten())))
        : h('p.warten', null, 'Wähle dein Team. ' + leitungName(R) + ' startet das Spiel.'));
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
      sicher('Raum verlassen', PA.app.verlassen),
      knopf('Schliessen', () => dlg.close()));
    document.body.append(dlg);
    dlg.showModal();
  }

  return { menue, start, lobby, intro, countdown, resultat, ende };
})();
