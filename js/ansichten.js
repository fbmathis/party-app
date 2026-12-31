// ANSICHTEN: Was auf dem Handy zu sehen ist (ausser den Spielen selbst).
// Jede Funktion baut einen ganzen Bildschirm aus den aktuellen Raumdaten.

PA.ansichten = (function () {
  const { h } = PA, L = PA.lies;
  const team = t => PA.TEAMS[t];
  const farbe = t => ({ background: team(t).farbe });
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
    const beitreten = versuch(async n => {
      const code = raum.value.trim().toUpperCase(), r = await PA.app.beitreten(code, n);
      if (r && r.doppelt) bistDuDas(code, n, r.doppelt, versuch);
    });
    return h('main.start', null,
      h('div.titel', null, PA.TEAMS.map((t, i) => h('span', { stil: { background: PA.FARBEN[i] } }, ['Neu', 'jahrs-', 'Olym', 'pia', 'de'][i]))),
      h('form.start-form', { onsubmit: e => { e.preventDefault(); if (raum.value) beitreten(); } },
        h('label', { for: 'name' }, 'Dein Name'), name,
        h('label', { for: 'raum' }, 'Raum-Code'), raum,
        h('button.knopf', { type: 'submit' }, 'Beitreten'),
        fehler),
      h('div.oder', null, h('p', null, 'Noch kein Raum offen?'), knopf('Neuen Raum eröffnen', versuch(n => pinFragen({ titel: 'Deine Leitungs-PIN', text: 'Wähle vier Ziffern und merke sie dir. Fliegst du einmal raus, bekommst du damit die Leitung zurück, auch auf einem anderen Gerät.', ok: 'Raum eröffnen', wert: PA.app.pin(), tun: pin => PA.app.eroeffnen(n, pin) })), 'leise'), knopf('So funktioniert es', anleitung, 'leise')),
      PA.datenbank.art === 'test' && h('p.testhinweis', null, 'Testmodus: Die Handys sind noch nicht verbunden. Du kannst aber alleine mit Testspielern ausprobieren.'));
  }

  // Vier Ziffern eingeben. tun(pin) darf einen Fehler werfen, er wird dann angezeigt.
  function pinFragen({ titel, text, ok, wert, tun }) {
    const feld = h('input.pin', { type: 'text', inputmode: 'numeric', maxlength: 4, autocomplete: 'off', placeholder: '0000', 'aria-label': 'PIN', value: wert || '' }), fehler = h('p.pin-fehler', { role: 'alert' });
    const dlg = h('dialog.menue', { onclose: () => dlg.remove() });
    const los = async e => {
      e.preventDefault();
      if (!/^\d{4}$/.test(feld.value)) { fehler.textContent = 'Die PIN hat vier Ziffern.'; feld.focus(); return; }
      try { await tun(feld.value); dlg.close(); } catch (f) { fehler.textContent = f.message; }
    };
    dlg.append(h('form.pin-form', { onsubmit: los }, h('h2', null, titel), h('p', null, text), feld, fehler, h('button.knopf', { type: 'submit' }, ok), knopf('Abbrechen', () => dlg.close(), 'leise')));
    document.body.append(dlg); dlg.showModal();
  }
  const leitungKnopf = R => R.pin && R.leitung !== PA.app.id && knopf('Ich bin die Spielleitung', () => { document.querySelectorAll('dialog[open]').forEach(d => d.close());
    pinFragen({ titel: 'Leitung übernehmen', text: 'Gib die PIN ein, die beim Eröffnen des Raums gewählt wurde.', ok: 'Leitung übernehmen', tun: PA.app.leitungUebernehmen }); }, 'leise');
  // Jemand tritt mit einem Namen bei, den es im Raum schon gibt
  function bistDuDas(code, name, wer, versuch) {
    const dlg = h('dialog.menue', { onclose: () => dlg.remove() }), tun = als => () => { dlg.close(); versuch(() => PA.app.beitreten(code, name, als))(); };
    dlg.append(h('h2', null, `Bist du das?`), h('p', null, `${wer.name} ist schon im Raum` + (wer.online ? '.' : ' und gerade offline.')),
      knopf(`Ja, ich bin ${wer.name}`, tun(wer.id)), knopf('Nein, ich bin jemand anderes', tun('neu'), 'leise'));
    document.body.append(dlg); dlg.showModal();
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
    bilderLaden();
    const alle = L.spieler(R), ohne = alle.filter(s => s.team == null);
    const chip = s => {
      const el = h('span.chip' + (s.id === ich.id ? '.ich' : '') + (s.online ? '' : '.weg') + (leite ? '.ziehbar' : ''), null, s.name,
        leite && s.id !== ich.id && s.id !== R.chef && h('button.x', { type: 'button', 'aria-label': s.name + ' entfernen',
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
        h('div.wahl', null, h('b', null, t.name), ich.team === i && h('small', null, 'dein Team')),
        h('div.chips', null, L.team(R, i).map(chip))))),
      leite ? h('div.fuss', null,
          h('div.reihe', null, knopf('Teams auslosen', PA.leitung.teamsAuslosen, 'leise'), alle.length < 10 && knopf('+ Testspieler', PA.leitung.testspieler, 'leise')),
          h('div.reihe', null, knopf('Ein Spiel testen', spielWaehlen, 'leise'), knopf('Spiele auswählen', spieleAuswaehlen, 'leise')),
          h('div.reihe', null, [['Kurz', 1], ['Lang', 2]].map(([wort, n]) => h('button.knopf.start-knopf', { type: 'button', onclick: () => starten(n) },
            wort + ' starten', h('small', null, PA.leitung.gewaehlt(R).length * n + ' Runden')))))
        : h('p.warten', null, leitungName(R) + ' teilt die Teams ein und startet das Spiel. Name und Farbe eures Teams wählt ihr danach.'),
      !leite && leitungKnopf(R),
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
    const zeile = (a, b) => h('li', null, h('span', null, a), h('b', null, b));
    const anzahl = Object.keys(PA.spiele).length;
    dlg.append(
      h('h1', null, 'So funktioniert es'),
      abschnitt('Worum es geht', p('Ihr spielt in Zweierteams gegeneinander, jeder auf dem eigenen Handy. In jeder Runde spielen alle Teams gleichzeitig. Wer am Schluss am meisten Punkte hat, gewinnt die Olympiade.')),
      abschnitt('Der Ablauf', h('ol.schritte', null,
        h('li', null, 'Eine Person eröffnet einen Raum und ist die Spielleitung. Alle anderen scannen den QR-Code oder geben den Raum-Code ein.'),
        h('li', null, 'Die Spielleitung teilt die Teams ein oder lost sie aus. Danach wählt ihr Name und Farbe eures Teams. Beide schreiben im selben Feld, und beide müssen es bestätigen.'),
        h('li', null, `Es gibt ${anzahl} Spiele, die Spielleitung wählt aus, welche dabei sind. «Kurz» spielt jedes einmal, «Lang» jedes zweimal.`),
        h('li', null, 'Vor jeder Runde steht die Regel auf dem Handy. Tippt auf «Ich bin bereit», dann geht es los.'),
        h('li', null, 'Bei manchen Spielen habt ihr im Team verschiedene Aufgaben. Die App lost aus, wer was macht, und vor dem Start steht auf deinem Handy, was du tun musst.'),
        h('li', null, 'Kennt ihr ein Spiel noch nicht? Die Spielleitung kann vor jeder Runde «Zuerst eine Testrunde» wählen. Ihr seht, wie viele Punkte es gegeben hätte, aber sie zählen nicht. Danach spielt ihr es richtig.'),
        h('li', null, 'Nach dem Spiel seht ihr zuerst euer eigenes Resultat, dann die Rangliste. Die Spielleitung tippt auf «Weiter».'))),
      abschnitt('Punkte', p('In jedem Spiel gibt es gleich viele Punkte. Bei 5 Teams:'),
        h('ul.punkteliste', null, PA.PUNKTE[5].map((n, i) => zeile(`${i + 1}. Rang`, PA.punkteText(n)))),
        p('Spielen alle für sich, zählt der Durchschnitt von euch beiden. Sind zwei Teams gleich gut, teilen sie sich die Punkte ihrer Ränge, aufgerundet.')),
      abschnitt('Joker', p(`Jedes Team hat ${PA.JOKER} Joker für den ganzen Abend, bei weniger als ${PA.JOKER * 3} Runden entsprechend weniger. Glaubt ihr, dass euch das nächste Spiel liegt, tippt vor dem Start beide auf «Doppelt zählen». Dann zählen eure Punkte in dieser Runde doppelt. Drückt nur einer, passiert nichts, und ihr behaltet den Joker.`),
        p('Habt ihr sie vergessen, setzt die App sie automatisch, sobald nur noch so viele Runden wie Joker übrig sind.'),
        p('Die anderen sehen erst im Countdown, wer einen Joker gesetzt hat. In Testrunden gibt es keinen.')),
      abschnitt('Trinken', p('Nach jedem Spiel trinkt das letzte Team. Das erste Team bestimmt, welches Team auch noch trinken muss.'),
        p('Mit Joker geht es um mehr: Werdet ihr Erste, bestimmt ihr zwei Teams. Werdet ihr Letzte, trinkt ihr doppelt.'), p('In Testrunden trinkt niemand. Es muss kein Alkohol sein.')),
      abschnitt('Für die Spielleitung', p('Dein Handy führt durch den Abend. Ziehe im Warteraum die Namen in die Teams oder lose sie aus. Im Menü kannst du eine Runde überspringen oder das Spiel abbrechen.'),
        p('Hat etwas nicht geklappt? Während eines Spiels unterbrichst du es mit dem Pause-Knopf oben rechts (zweimal tippen). Bei der Rangliste kannst du das Spiel wiederholen, bis du auf «Weiter» tippst. Die Punkte aus dem alten Versuch zählen dann nicht.'),
        p('Fällt dein Handy aus, springt automatisch ein anderes ein. Sobald du wieder da bist, leitest wieder du. Auf einem anderen Gerät tippst du auf «Ich bin die Spielleitung» und gibst deine PIN ein.')),
      abschnitt('Alle Spiele', Object.entries(PA.spiele).map(([id, s]) => h('details', null, h('summary', null, s.name), h('div.regelblock', null, vorschau(id), regeltext(s))))),
      h('div.dialogfuss', null, zu()));
    document.body.append(dlg); dlg.showModal(); dlg.scrollTop = 0;
  }

  function starten(durchgaenge, nurSpiel) {
    if (!PA.leitung.abendStarten(durchgaenge, nurSpiel)) PA.app.melden('Es braucht mindestens zwei Teams.');
  }
  // Die Leitung bestimmt, welche Spiele drankommen
  function spieleAuswaehlen() {
    const R = PA.app.raum, laeuft = !['lobby', 'ende'].includes(R.lage.phase), dabei = new Set(PA.leitung.gewaehlt(R)), alle = Object.keys(PA.spiele);
    const dlg = h('dialog.menue.auswahl', { onclose: () => dlg.remove() });
    const zahl = h('p.auswahl-zahl'), fertig = knopf('Speichern', () => { PA.leitung.auswahlSetzen(alle.filter(k => dabei.has(k))); dlg.close(); });
    const haken = alle.map(k => ({ k, el: h('input', { type: 'checkbox', onchange: e => { e.target.checked ? dabei.add(k) : dabei.delete(k); zeige(); } }) }));
    const zeige = () => { haken.forEach(x => { x.el.checked = dabei.has(x.k); }); zahl.textContent = `${dabei.size} von ${alle.length} Spielen sind dabei`; fertig.disabled = !dabei.size; };
    dlg.append(h('h2', null, 'Spiele auswählen'), laeuft && h('p', null, 'Gilt ab der nächsten Runde.') || '', zahl,
      h('div.reihe', null, knopf('Alle', () => { alle.forEach(k => dabei.add(k)); zeige(); }, 'leise'), knopf('Keine', () => { dabei.clear(); zeige(); }, 'leise')),
      h('div.auswahl-liste', null, haken.map(x => h('label', null, x.el, h('span', null, PA.spiele[x.k].name)))),
      h('div.reihe.auswahl-fuss', null, knopf('Abbrechen', () => dlg.close(), 'leise'), fertig));
    zeige(); document.body.append(dlg); dlg.showModal(); dlg.scrollTop = 0;
  }
  // Ein einzelnes Spiel ausprobieren
  function spielWaehlen() {
    const dlg = h('dialog.menue', { onclose: () => dlg.remove() });
    dlg.append(h('h2', null, 'Welches Spiel?'), ...Object.entries(PA.spiele).map(([k, s]) => knopf(s.name, () => { dlg.close(); starten(1, k); }, 'leise')), knopf('Schliessen', () => dlg.close()));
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
    return h('p.runde', null, `Runde ${R.lage.runde + 1} von ${R.plan.length}` + (R.lage.probe ? ', Testrunde' : R.lage.wieder ? ', Wiederholung' : ''));
  }

  // ---------- Vor der Runde ----------
  // Bilder aus den Spielen, als kleine Vorschau. Antippen macht sie gross.
  const bildpfade = id => { const n = PA.spiele[id].bilder || 1; return Array.from({ length: n }, (_, i) => `bilder/${id}${n > 1 ? '-' + (i + 1) : ''}.webp?v=${PA.version}`); };
  function vorschau(id) {
    const bilder = () => bildpfade(id).map(p => h('img', { src: p, alt: 'So sieht ' + PA.spiele[id].name + ' aus', width: 390, height: 585, loading: 'lazy' }));
    return h('button.vorschau', { type: 'button', 'aria-label': 'Bild vergrössern', onclick: () => {
      const dlg = h('dialog.grossbild', { onclose: () => dlg.remove(), onclick: () => dlg.close() }, bilder());
      document.body.append(dlg); dlg.showModal();
    } }, bilder());
  }
  // Regel, dazu wenn nötig ein Beispiel und ein fetter Hinweis
  const regeltext = s => [h('p.regel', null, s.regel), s.beispiel && s.beispiel(), s.wichtig && h('p.wichtig', null, s.wichtig)];
  // Schon im Warteraum laden, damit die Bilder später sofort da sind
  let geladen = false;
  function bilderLaden() { if (!geladen) { geladen = true; Object.keys(PA.spiele).flatMap(bildpfade).forEach(p => { new Image().src = p; }); } }

  // ---------- Teamnamen und Vorstellung ----------
  // Beide Partner schreiben im selben Feld. Bestätigt ist der Name, wie er gerade dasteht:
  // Ändert ihn danach noch jemand, müssen beide nochmals auf «Passt» tippen.
  function taufe() {
    const ich = PA.app.ich(), t = ich.team, pfad = 'teamnamen/' + t;
    const feld = h('input.teamname', { type: 'text', maxlength: PA.NAME_LAENGE, autocomplete: 'off', autocapitalize: 'sentences', spellcheck: 'false', enterkeyhint: 'done', placeholder: 'Team ' + (t + 1), 'aria-label': 'Teamname',
      oninput: () => PA.leitung.setze(pfad, feld.value || null), onkeydown: e => { if (e.key === 'Enter') feld.blur(); } });
    const passt = knopf('Passt', () => {
      const R = PA.app.raum;
      if (!feld.value.trim()) { hinweis.textContent = 'Schreibt zuerst einen Namen.'; feld.focus(); return; }
      if (!L.nameFrei(R, t) || !L.farbeFrei(R, t, L.farbNr(R, t))) return;
      feld.blur(); PA.leitung.setze('passt/' + ich.id, L.passtText(R, t));
    });
    const toepfe = PA.FARBEN.map((f, i) => h('button', { type: 'button', 'aria-label': PA.FARBNAMEN[i], stil: { background: f }, onclick: () => { const R = PA.app.raum; if (L.farbeFrei(R, t, i)) PA.leitung.setze('farben/' + t, i); } }));
    const hinweis = h('p.tauf-hinweis', { role: 'status' }), leute = h('ul.tauf-leute'), warten = h('p.warten'), trotzdem = knopf('Trotzdem weiter', PA.leitung.vorstellen, 'leise');
    const el = h('main.taufe', null, h('header.kopf', null, h('button.menueknopf', { type: 'button', onclick: menue }, 'Menü')),
      h('div.mitte', null, h('h1', null, 'Wie heisst euer Team?'), feld, hinweis, h('p.farb-titel', null, 'Eure Farbe'), h('div.farbwahl', null, toepfe), leute), h('div.fuss', null, passt, warten, trotzdem));
    function neu() {
      const R = PA.app.raum, name = (R.teamnamen || {})[t] || '', nr = L.farbNr(R, t), nameFrei = L.nameFrei(R, t), frei = nameFrei && L.farbeFrei(R, t, nr), ja = L.passt(R, ich.id, t) && frei;
      el.style.background = PA.FARBEN[nr];
      toepfe.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === nr)); b.disabled = !L.farbeFrei(R, t, i); });
      if (feld.value !== name) { const am = feld.selectionStart; feld.value = name; if (document.activeElement === feld) feld.setSelectionRange(Math.min(am, name.length), Math.min(am, name.length)); }
      const partner = L.team(R, t).filter(s => s.id !== ich.id && !s.test);
      hinweis.textContent = name.trim() && !nameFrei ? 'Diesen Namen hat schon ein anderes Team.' : !frei ? 'Diese Farbe hat schon ein anderes Team.' : partner.length ? 'Ihr schreibt beide im selben Feld.' : '';
      leute.replaceChildren(...L.team(R, t).filter(s => !s.test).map(s => h('li' + (L.passt(R, s.id, t) && frei ? '.ja' : ''), null, h('b', null, s.name), h('span', null, L.passt(R, s.id, t) && frei ? 'passt' : 'noch nicht bestätigt'))));
      passt.textContent = ja ? 'Du hast bestätigt' : 'Passt'; passt.disabled = ja || (!!name.trim() && !frei);
      const fehlt = PA.leitung.namenFehlen(R);
      warten.textContent = fehlt.length ? 'Es fehlt noch: ' + PA.aufzaehlen(fehlt) : ''; trotzdem.hidden = R.leitung !== ich.id || !fehlt.length;
    }
    neu();
    return { el, neu };
  }
  function vorstellung(R) {
    return h('main.vorstellung', null, L.aktiveTeams(R).map(t => h('div.vorgestellt', { stil: farbe(t) }, h('b', null, team(t).name), h('span', null, PA.aufzaehlen(L.team(R, t).map(s => s.name))))),
      R.leitung === PA.app.id && h('div.vorstellung-fuss', null, knopf('Los geht’s', PA.leitung.ersteRunde)));
  }

  // Der Joker gilt nur, wenn beide drücken. Bis zum Start kann man ihn zurücknehmen.
  function jokerKnopf(R, ich) {
    const t = ich.team, n = t == null ? 0 : L.joker(R, t);
    if (!n || R.lage.probe) return null;
    if (R.lage.wieder) return L.jokerGilt(R, t) ? h('p.joker-fest', null, 'Ihr spielt doppelt!', h('small', null, 'Euer Joker bleibt gesetzt')) : null;
    if (L.jokerAuto(R, t)) return h('p.joker-fest', null, 'Ihr spielt doppelt!', h('small', null, 'Joker automatisch gesetzt'));
    const letzte = L.jokerFrei(R, t) === 1;       // ab der nächsten Runde setzt die App sie selbst
    const meiner = L.jokerGedrueckt(R, ich.id), andere = L.team(R, t).filter(s => s.id !== ich.id && !s.test), wollen = andere.filter(s => L.jokerGedrueckt(R, s.id)), gilt = L.jokerGilt(R, t);
    const [gross, klein] = gilt ? ['Ihr spielt doppelt!', 'Antippen: doch nicht'] : meiner ? ['Doppelt?', PA.aufzaehlen(andere.filter(s => !wollen.includes(s)).map(s => s.name)) + ' muss auch drücken']
      : wollen.length ? [wollen[0].name + ' will verdoppeln', 'Antippen: einverstanden'] : ['Doppelt zählen', letzte ? 'sonst ab nächster Runde automatisch' : n === 1 ? 'letzter Joker' : 'noch ' + n + ' Joker'];
    return h('button.knopf.leise.joker' + (gilt ? '.gilt' : wollen.length || meiner ? '.halb' : ''), { type: 'button', 'aria-pressed': String(meiner),
      onclick: () => PA.leitung.setze('jokerwahl/' + ich.id, meiner ? null : R.lage.runde) }, gross, h('small', null, klein));
  }

  // Was ist in diesem Spiel meine Aufgabe? {p} steht für den Namen des Partners.
  function rollenText(R, ich, spiel, lang) {
    const m = L.team(R, ich.team), partner = m.find(s => s.id !== ich.id), allein = m.filter(s => !s.test).length === 1;
    const [titel, text] = allein && !(partner && spiel.rolle.testspielerHilft) ? ['Du spielst beide Rollen', 'Du bist allein im Team und machst beide Aufgaben.']
      : allein || L.haupt(R, ich.team) === ich.id ? spiel.rolle.haupt : spiel.rolle.andere;
    return h('div.rolle-fest', null, h('b', null, titel), lang && h('p', null, text.replaceAll('{p}', partner ? partner.name : '')));
  }

  function intro(R) {
    const ich = PA.app.ich(), spiel = PA.spiele[L.runde(R).spiel], runde = R.lage.runde, bereit = L.bereit(R, ich.id), warten = PA.leitung.wartenAuf(R);
    return h('main.intro', { stil: farbe(ich.team ?? 0) }, kopf(R),
      h('div.mitte', null, rundeText(R), h('h1' + (Math.max(...spiel.name.split(' ').map(w => w.length)) > 14 ? '.lang' : ''), null, spiel.name), R.lage.probe && h('p.probe', null, 'Testrunde: Die Punkte zählen nicht.'), h('div.regelblock', null, vorschau(L.runde(R).spiel), regeltext(spiel))),
      h('div.fuss', null,
        spiel.rolle && ich.team != null && rollenText(R, ich, spiel, true),
        ich.team != null && (bereit ? h('p.ok', null, 'Du bist bereit.') : knopf('Ich bin bereit', () => PA.leitung.setze('bereit/' + ich.id, runde))),
        h('div.reihe', null, jokerKnopf(R, ich),
          R.leitung === ich.id && R.plan.length > 1 && knopf(R.lage.probe ? 'Doch ohne Testrunde' : 'Zuerst eine Testrunde', () => PA.leitung.probeSetzen(!R.lage.probe), 'leise')),
        warten.length > 0 && h('p.warten', null, 'Es fehlt noch: ' + PA.aufzaehlen(warten.length > 5 ? [...warten.slice(0, 4), (warten.length - 4) + ' weitere'] : warten)),
        R.leitung === ich.id && bereit && warten.length > 0 && knopf('Trotzdem starten', PA.leitung.rundeStarten, 'leise')));
  }

  // ---------- Countdown vor dem Spiel ----------
  function countdown(R, bisStart) {
    const ich = PA.app.ich(), spiel = PA.spiele[L.runde(R).spiel];
    const zahl = h('p.zahl');
    const el = h('main.countdown', { stil: farbe(ich.team ?? 0) }, h('p', null, spiel.name + (R.lage.probe ? ' (Testrunde)' : '')), zahl,
      spiel.rolle && ich.team != null && rollenText(R, ich, spiel),
      (R.lage.joker || []).length > 0 && h('p.joker-ansage', null, PA.aufzaehlen(R.lage.joker.map(t => team(t).name)) + (R.lage.joker.length > 1 ? ' spielen doppelt!' : ' spielt doppelt!')));
    const zeige = () => { zahl.textContent = Math.max(1, Math.min(3, Math.ceil(bisStart() / 1000))); };
    zeige();
    const uhr = setInterval(zeige, 100);
    return { el, stopp: () => clearInterval(uhr) };
  }

  // ---------- Unterbrechen ----------
  // Heikle Knöpfe brauchen einen zweiten Tipp
  function zweimal(text, f, art = 'leise') {
    let einmal = 0;
    const k = knopf(text, () => {
      if (einmal) { clearTimeout(einmal); f(); return; }
      k.textContent = 'Sicher? Nochmals tippen'; einmal = setTimeout(() => { einmal = 0; k.textContent = text; }, 3000);
    }, art);
    return k;
  }
  // Kleiner Knopf oben rechts, nur auf dem Handy der Leitung. Der erste Tipp macht ihn gross, erst der zweite unterbricht.
  function pauseKnopf() {
    let seit = 0, uhr;
    const halt = e => { e.preventDefault(); e.stopPropagation(); };
    const k = h('button.pauseknopf', { type: 'button', 'aria-label': 'Spiel unterbrechen', onpointerup: halt, onpointerdown: e => {
      halt(e);
      const jetzt = performance.now();
      if (seit && jetzt - seit > 250) { clearTimeout(uhr); PA.leitung.unterbrechen(); return; }
      if (seit) return;
      seit = jetzt; k.classList.add('offen');
      uhr = setTimeout(() => { seit = 0; k.classList.remove('offen'); }, 2500);
    } }, h('i'), h('span', null, 'Unterbrechen?'));
    return k;
  }
  function pause(R) {
    const leite = R.leitung === PA.app.id;
    return h('main.pause', { stil: farbe(PA.app.ich().team ?? 0) }, kopf(R),
      h('div.mitte', null, rundeText(R), h('h1', null, 'Spiel unterbrochen'), h('p.regel', null, `${PA.spiele[L.runde(R).spiel].name} zählt so nicht. ` + (leite ? 'Du kannst es neu starten, dann müssen alle nochmals bereit sein.' : leitungName(R) + ' entscheidet, wie es weitergeht.'))),
      leite && h('div.fuss', null, knopf('Neu starten', PA.leitung.wiederholen), zweimal('Runde überspringen', PA.leitung.weiter)));
  }

  // ---------- Resultat ----------
  // Zuerst kurz alle Personen, in der Farbe ihres Teams
  function namen(R) {
    const r = R.resultat, ich = PA.app.ich();
    let rang = 0;
    return h('main.namen', null, h('p', null, PA.spiele[L.runde(R).spiel].name + (r.probe ? ' (Testrunde)' : '')), h('h1', null, r.info || 'Alle Resultate'),
      h('ol.namensliste', null, r.personen.map((x, i) => {
        if (!i || r.personen[i - 1].text !== x.text) rang = i + 1;
        return h('li' + (x.name === ich.name && x.team === ich.team ? '.ich' : ''), { stil: farbe(x.team) }, h('span', null, rang + '.'), h('b', null, x.name), h('span', null, x.text));
      })));
  }
  function rangliste(R, plus) {
    const max = Math.max(1, ...L.rangliste(R).map(x => x.p));
    return h('ol.rangliste', null, L.rangliste(R).map(({ t, p }) => h('li', null,
      h('div.balken', { stil: { ...farbe(t), '--b': 0.62 + 0.38 * p / max } }, h('b', null, team(t).name), h('span', null, String(p))),
      plus && plus[t] ? h('span.plus', null, '+' + plus[t]) : null)));
  }

  // Wer trinkt? Das letzte Team, und das erste bestimmt noch ein weiteres.
  // Mit Joker: Erste bestimmen zwei Teams, Letzte trinken doppelt.
  function trinken(r, ich) {
    const letzte = r.trinkt || [], erste = r.reihe.filter(x => x.rang === 1).map(x => x.t), joker = r.joker || [], hat = t => joker.includes(t);
    if (!letzte.length) return null;
    const namen = l => PA.aufzaehlen(l.map(t => team(t).name)), zeile = (du, text) => h('p' + (du ? '.du' : ''), null, text);
    const strafe = (l, wie) => {
      if (!l.length) return null;
      const wir = l.includes(ich.team);
      if (wir && l.length === 1) return zeile(true, wie ? 'Letzte mit Joker: Ihr trinkt doppelt!' : 'Ihr seid Letzte und müsst trinken!');
      return zeile(wir, namen(l) + (l.length > 1 ? ' müssen ' : ' muss ') + wie + 'trinken' + (wir ? ', also auch ihr!' : '.'));
    };
    const frei = r.reihe.length - erste.length - letzte.length, mit = erste.filter(hat), zwei = mit.length > 0 && frei > 1, wir = erste.includes(ich.team);
    // Sind mehrere gemeinsam Erste und nur einzelne haben einen Joker, dürfen diese ein zweites Team wählen
    const wahl = erste.length === 1 ? (wir ? (zwei ? 'Dank Joker bestimmt ihr zwei Teams, die auch noch trinken!' : 'Ihr bestimmt, wer auch noch trinkt!') : namen(erste) + (zwei ? ' bestimmt dank Joker zwei Teams, die auch noch trinken.' : ' bestimmt, wer auch noch trinkt.'))
      : namen(erste) + (!zwei ? ' bestimmen, wer noch trinkt.' : mit.length === erste.length ? ' bestimmen zwei Teams, die noch trinken.' : ` bestimmen, wer noch trinkt. ${namen(mit)} ${mit.length > 1 ? 'wählen' : 'wählt'} dank Joker noch ein zweites Team.`);
    return h('div.trinken', null, strafe(letzte.filter(t => !hat(t)), ''), strafe(letzte.filter(hat), 'doppelt '),
      frei > 0 && zeile(wir, wahl));          // ohne weitere Teams gibt es nichts zu bestimmen
  }

  // Rangliste, die vom alten zum neuen Stand wächst. Die Reihenfolge ergibt sich dabei laufend
  // aus den gezeigten Punkten, die Teams überholen sich also sichtbar.
  let wachstum = { runde: null, beginn: 0 };      // merkt sich den Beginn, falls der Bildschirm neu gebaut wird
  function wachsend(R, plus) {
    const joker = R.resultat.joker || [];
    const l = L.rangliste(R), max = Math.max(1, ...l.map(x => x.p)), WARTEN = 900, DAUER = 1800;
    if (wachstum.runde !== R.lage.seit) wachstum = { runde: R.lage.seit, beginn: performance.now() };
    const { beginn } = wachstum, ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const zeilen = l.map(({ t, p }, i) => {
      const zahl = h('span', null, String(p - (plus[t] || 0))), mehr = h('span.plus', null, plus[t] || joker.includes(t) ? '+' + (plus[t] || 0) : '', joker.includes(t) && h('small', null, 'Joker')), balken = h('div.balken', { stil: farbe(t) }, h('b', null, team(t).name), zahl);
      return { i, neu: p, alt: p - (plus[t] || 0), zahl, mehr, balken, el: h('li', null, balken, mehr), y: null };
    });
    const liste = h('ol.rangliste', null, zeilen.map(z => z.el));
    function bild() {
      const zeit = ruhig ? Infinity : performance.now() - beginn, a = Math.max(0, Math.min(1, (zeit - WARTEN) / DAUER)), weich = a * a * (3 - 2 * a);
      zeilen.forEach(z => { z.jetzt = z.alt + (z.neu - z.alt) * weich; });
      const reihe = [...zeilen].sort((x, y) => y.jetzt - x.jetzt || x.i - y.i), hoehe = zeilen.length > 1 ? zeilen[1].el.offsetTop - zeilen[0].el.offsetTop : 0;
      let ruht = a === 1;
      zeilen.forEach(z => {
        const soll = reihe.indexOf(z) - z.i;
        z.y = z.y == null || ruhig ? soll : z.y + (soll - z.y) * 0.16;
        if (Math.abs(soll - z.y) > 0.01) ruht = false; else z.y = soll;
        z.el.style.transform = z.y ? `translateY(${z.y * hoehe}px)` : '';
        z.el.style.zIndex = soll < z.y ? 2 : 1;   // wer aufsteigt, fährt vorne durch
        z.balken.style.setProperty('--b', 0.62 + 0.38 * z.jetzt / max);
        z.zahl.textContent = Math.round(z.jetzt);
        z.mehr.style.opacity = zeit > WARTEN / 2 ? 1 : 0;
      });
      if (!ruht && (liste.isConnected || zeit < 200)) requestAnimationFrame(bild);
    }
    requestAnimationFrame(bild);
    return liste;
  }

  function resultat(R) {
    const ich = PA.app.ich(), r = R.resultat, beste = r.reihe.filter(x => x.rang === 1);
    return h('main.resultat', { stil: beste.length === r.reihe.length ? {} : farbe(beste[0].t) }, kopf(R),
      h('div.mitte', null,
        h('p', null, PA.spiele[L.runde(R).spiel].name + (r.probe ? ' (Testrunde)' : '')),
        h('h1', null, beste.length === r.reihe.length ? 'Unentschieden' : beste.length > 1 ? 'Gleichstand!' : team(beste[0].t).name + ' gewinnt!'),
        r.info && h('p.info', null, r.info),
        h('ul.werte', null, r.reihe.map(x => h('li', null, h('b', null, x.rang + '. ' + team(x.t).name), h('span', null, x.text))))),
      r.probe ? h('div.tafel', null, h('h2', null, 'Zählt nicht, hätte aber gegeben:'),
        h('ol.rangliste', null, r.reihe.map(x => h('li', null, h('div.balken', { stil: { ...farbe(x.t), '--b': 1 } }, h('b', null, team(x.t).name), h('span', null, '+' + ((r.plus || {})[x.t] || 0)))))),
        R.leitung === ich.id ? h('div.reihe.probe-knoepfe', null, knopf('Nochmals testen', () => PA.leitung.nochmals(true), 'leise'), knopf('Jetzt zählt es', () => PA.leitung.nochmals(false)))
          : h('p.warten', null, 'Weiter geht es, sobald ' + leitungName(R) + ' tippt.'))
      : h('div.tafel', null, trinken(r, ich), h('h2.rang-titel', null, 'Rangliste'), wachsend(R, r.plus || {}),
        R.leitung === ich.id ? h('div.reihe.probe-knoepfe', null, zweimal('Spiel wiederholen', PA.leitung.wiederholen), knopf(R.lage.runde + 1 < R.plan.length ? 'Weiter' : 'Zur Siegerehrung', PA.leitung.weiter))
          : h('p.warten', null, 'Weiter geht es, sobald ' + leitungName(R) + ' tippt.')));
  }

  // Konfetti: zwei Salven von unten, danach rieselt es noch eine Weile
  let fest = { seit: null, beginn: 0 };           // läuft weiter, falls der Bildschirm neu gebaut wird
  function konfetti(R) {
    const c = h('canvas.konfetti', { 'aria-hidden': 'true' });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return c;
    if (fest.seit !== R.lage.seit) fest = { seit: R.lage.seit, beginn: performance.now() };
    const g = c.getContext('2d'), teile = [];
    let alt = performance.now(), salven = 0, vorrat = 0;
    const neu = (x, y, vx, vy) => teile.push({ x, y, vx, vy, b: PA.zufall(7, 12), h: PA.zufall(10, 17), w: PA.zufall(0, 6), dw: PA.zufall(-7, 7), k: PA.zufall(0, 6), dk: PA.zufall(4, 10), f: PA.FARBEN[Math.floor(Math.random() * PA.FARBEN.length)] });
    function bild() {
      if (!c.isConnected && performance.now() - fest.beginn > 500) return;
      const nun = performance.now(), dt = Math.min(0.05, (nun - alt) / 1000), zeit = (nun - fest.beginn) / 1000, B = innerWidth, H = innerHeight, d = Math.min(devicePixelRatio || 1, 2);
      alt = nun;
      if (c.width !== Math.round(B * d) || c.height !== Math.round(H * d)) { c.width = Math.round(B * d); c.height = Math.round(H * d); }
      while (salven < 3 && zeit > 0.2 + salven * 0.9) { salven++; if (zeit < 4) for (let i = 0; i < 45; i++) [[0, 1], [B, -1]].forEach(([x, r]) => neu(x, H * 0.75, r * PA.zufall(0.15, 1.1) * B, -PA.zufall(0.6, 1.5) * H)); }
      if (zeit < 14) { vorrat += dt * 26; while (vorrat > 1) { vorrat--; neu(PA.zufall(0, B), -20, PA.zufall(-30, 30), PA.zufall(60, 140)); } }
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, B, H);
      for (let i = teile.length - 1; i >= 0; i--) {
        const p = teile[i];
        p.vx *= Math.exp(-1.4 * dt); p.vy += (p.vy < 0 ? H * 1.3 : 420) * dt; p.vy = Math.min(p.vy, 190); p.x += (p.vx + Math.sin(p.k) * 26) * dt; p.y += p.vy * dt; p.w += p.dw * dt; p.k += p.dk * dt;
        if (p.y > H + 30) { teile.splice(i, 1); continue; }
        g.save(); g.translate(p.x, p.y); g.rotate(p.w); g.scale(1, Math.cos(p.k)); g.fillStyle = p.f; g.fillRect(-p.b / 2, -p.h / 2, p.b, p.h); g.strokeStyle = 'rgba(27,31,75,.25)'; g.lineWidth = 1; g.strokeRect(-p.b / 2, -p.h / 2, p.b, p.h); g.restore();
      }
      if (teile.length || zeit < 14) requestAnimationFrame(bild);
    }
    requestAnimationFrame(bild);
    return c;
  }

  function ende(R) {
    const l = L.rangliste(R), beste = l.filter(x => x.p === l[0].p);
    return h('main.resultat.ende', { stil: farbe(l[0].t) }, konfetti(R), kopf(R),
      h('div.mitte', null, h('p', null, 'Die Olympiade gewinnt'), h('h1', null, PA.aufzaehlen(beste.map(x => team(x.t).name))),
        h('p.wer', null, 'Bravo ' + PA.aufzaehlen(beste.flatMap(x => L.team(R, x.t).map(s => s.name))) + '!')),
      h('div.tafel', null, h('h2', null, 'Schlussrangliste'), rangliste(R),
        R.leitung === PA.app.id && knopf('Zurück zum Warteraum', () => PA.leitung.setze('lage', { phase: 'lobby', runde: -1 }))));
  }

  // ---------- Menü ----------
  function menue() {
    const R = PA.app.raum, leite = R.leitung === PA.app.id, laeuft = ['intro', 'spiel', 'pause', 'resultat'].includes(R.lage.phase);
    const dlg = h('dialog.menue', { onclose: () => dlg.remove() });
    const tun = f => () => { dlg.close(); f(); };
    const sicher = (text, f) => zweimal(text, tun(f));
    dlg.append(
      h('p.code', null, PA.app.code), qr(PA.app.link()),
      h('p', null, (leite ? 'Du leitest das Spiel' : leitungName(R) + ' leitet das Spiel') + (R.chef && R.chef !== R.leitung && R.spieler[R.chef] ? ', bis ' + R.spieler[R.chef].name + ' zurück ist.' : '.')),
      leite && laeuft && R.plan.length > 1 ? knopf('Spiele auswählen', tun(spieleAuswaehlen), 'leise') : '',
      leite && laeuft ? sicher('Runde überspringen', PA.leitung.weiter) : '',
      leite ? sicher('Spiel abbrechen', () => PA.leitung.setze('lage', { phase: 'lobby', runde: -1 })) : '',
      leitungKnopf(R) || '',
      knopf('So funktioniert es', tun(anleitung), 'leise'),
      sicher('Raum verlassen', PA.app.verlassen),
      knopf('Schliessen', () => dlg.close()));
    document.body.append(dlg);
    dlg.showModal();
  }

  return { menue, start, lobby, taufe, vorstellung, intro, countdown, pause, pauseKnopf, namen, resultat, ende };
})();
