// APP: Raum eröffnen, beitreten, und bei jeder Änderung den richtigen Bildschirm zeigen.

PA.app = (function () {
  const wurzel = document.getElementById('app');
  const L = PA.lies;
  const param = new URLSearchParams(location.search);
  // Im Testmodus (oder mit ?tab in der Adresse) ist jeder Tab eine eigene Person
  const speicher = PA.datenbank.art === 'test' || param.has('tab') ? sessionStorage : localStorage;
  const merken = (k, w) => { try { w == null ? speicher.removeItem(k) : speicher.setItem(k, w); } catch { /* privater Modus */ } };
  const gemerkt = k => { try { return speicher.getItem(k); } catch { return null; } };
  const neueId = () => Math.random().toString(36).slice(2, 10);

  const app = {
    raum: null, code: null, zieht: false, id: gemerkt('pa-id') || neueId(),
    neueId,
    pfad: p => 'raeume/' + app.code + (p ? '/' + p : ''),
    ich: () => ({ id: app.id, ...((app.raum && app.raum.spieler || {})[app.id]) }),
    meinName: () => gemerkt('pa-name') || '',
    link: () => location.origin + location.pathname + '?raum=' + app.code,
    kleinstesTeam(R) {
      const groesse = PA.TEAMS.map((_, i) => L.team(R, i).length);
      const einzeln = groesse.findIndex(n => n === 1);   // zuerst angefangene Teams füllen
      return einzeln >= 0 ? einzeln : groesse.indexOf(Math.min(...groesse));
    },
    melden(text) {
      const m = PA.h('p.meldung', { role: 'status' }, text);
      document.body.append(m); setTimeout(() => m.remove(), 3500);
    },
    eroeffnen, beitreten, verlassen, zeichnen, leitungUebernehmen,
    pin: () => gemerkt('pa-pin') || '',
  };
  merken('pa-id', app.id);

  // Jede geöffnete Seite hat eine eigene Sitzung. Spielt dieselbe Person auf einer anderen Seite
  // weiter, merkt die alte das daran und meldet sich ab.
  const sitzung = neueId();
  let netz = false, abmelden = null, schluessel = null, laufend = null, verbunden = false;

  // Die PIN steht nur verschlüsselt im Raum, damit sie niemand zufällig sieht
  function pinCode(code, pin) { let z = 2166136261; for (let n = 0; n < 50; n++) for (const c of code + '|' + pin) z = Math.imul(z ^ c.charCodeAt(0), 16777619); return (z >>> 0).toString(36); }
  async function eroeffnen(name, pin) {
    // Buchstaben ohne Verwechslungsgefahr
    const code = Array.from({ length: 4 }, () => 'ABCDEFGHKLMNPRSTUWXYZ'[Math.floor(Math.random() * 21)]).join('');
    app.code = code;
    await mitZeitlimit(PA.datenbank.setze('raeume/' + code, {
      leitung: app.id, chef: app.id, pin: pinCode(code, pin), lage: { phase: 'lobby', runde: -1 }, erstellt: PA.jetzt(),
      spieler: { [app.id]: { name, online: true, seit: PA.jetzt(), geraet: sitzung } },
    }));
    merken('pa-pin', pin);
    betreten(code, name);
  }
  // als: die Person, deren Platz ich übernehme, 'neu': ich bin sicher jemand anderes.
  // Gibt es den Namen schon, kommt {doppelt} zurück, und die Startseite fragt nach.
  async function beitreten(code, name, als) {
    if (!/^[A-Z]{4}$/.test(code)) throw new Error('Der Raum-Code hat vier Buchstaben.');
    const R = await mitZeitlimit(PA.datenbank.hole('raeume/' + code));
    if (!R || !R.lage) throw new Error('Diesen Raum gibt es nicht. Prüfe den Code.');
    if (als && als !== 'neu') ichBin(als);
    const gleich = !(R.spieler || {})[app.id] && !als && L.spieler(R).find(s => !s.test && s.name.toLowerCase() === name.toLowerCase());
    if (gleich) return { doppelt: gleich };
    app.code = code;
    const w = { ['spieler/' + app.id + '/name']: name, ['spieler/' + app.id + '/online']: true, ['spieler/' + app.id + '/geraet']: sitzung };
    if (!(R.spieler || {})[app.id]) {
      w['spieler/' + app.id + '/seit'] = PA.jetzt();
      if (R.lage.phase !== 'lobby') {            // Nachzügler kommen direkt in ein Team, das mitspielt
        const t = L.aktiveTeams(R).sort((a, b) => L.team(R, a).length - L.team(R, b).length)[0];
        if (t != null) w['spieler/' + app.id + '/team'] = t;
      }
    }
    await mitZeitlimit(PA.datenbank.aendere('raeume/' + code, w));
    betreten(code, name);
  }
  function ichBin(id) { app.id = id; merken('pa-id', id); }
  // Mit der PIN bekommt man die Leitung zurück, und wenn es ihn noch gibt, auch den alten Platz
  async function leitungUebernehmen(pin) {
    const R = app.raum, code = app.code, alt = R.chef;
    if (R.pin !== pinCode(code, pin)) throw new Error('Diese PIN stimmt nicht.');
    merken('pa-pin', pin);
    if (alt !== app.id && (R.spieler || {})[alt]) {
      const name = R.spieler[alt].name, ich = app.pfad('spieler/' + app.id);
      if (abmelden) abmelden();
      abmelden = null;
      PA.datenbank.abbruchVergessen(ich + '/online');
      await PA.datenbank.setze(ich, null);
      ichBin(alt); schluessel = null;
      await beitreten(code, name);
    }
    await PA.datenbank.aendere(app.pfad(), { leitung: app.id, chef: app.id });
  }
  function mitZeitlimit(p) {
    return Promise.race([p, new Promise((_, nein) => setTimeout(() => nein(new Error('Keine Verbindung. Prüfe dein Internet und versuche es nochmals.')), 10000))])
      .catch(e => { throw /permission/i.test(e.message) ? new Error('Die Datenbank verweigert den Zugriff. Prüfe die Regeln in Firebase.') : e; });
  }

  function betreten(code, name) {
    merken('pa-raum', code); merken('pa-name', name);
    history.replaceState(null, '', '?raum=' + code + (param.has('tab') ? '&tab' : ''));
    if (abmelden) abmelden();
    abmelden = PA.datenbank.hoere('raeume/' + code, R => { app.raum = R; pruefen(); });
    PA.datenbank.uhrStellen('raeume/' + code + '/uhr/' + app.id).catch(() => {});
    anwesend();
    wachHalten();
  }
  function anwesend() {
    if (!app.code) return;
    const p = app.pfad('spieler/' + app.id + '/online');
    PA.datenbank.beiAbbruch(p, false);
    // Nur melden, wenn es mich noch gibt (sonst entsteht ein namenloser Spieler)
    PA.datenbank.hole(app.pfad('spieler/' + app.id + '/name')).then(n => { if (n) PA.datenbank.setze(p, true); }).catch(() => {});
  }
  function verlassen() {
    const p = app.pfad('spieler/' + app.id);
    PA.datenbank.abbruchVergessen(p + '/online');
    PA.datenbank.setze(p, null);
  }
  function pruefen() {
    const R = app.raum, ich = R && (R.spieler || {})[app.id];
    if (ich && ich.geraet && ich.geraet !== sitzung) {      // ich spiele inzwischen auf einer anderen Seite
      PA.datenbank.abbruchVergessen(app.pfad('spieler/' + app.id + '/online'));
      if (abmelden) abmelden();
      abmelden = null; app.raum = null; app.code = null;
      zeichnen(true); app.melden('Du spielst auf einer anderen Seite oder einem anderen Gerät weiter.'); return;
    }
    // Der Server hält mich für weg, weil eine alte Verbindung abgelaufen ist: sofort wieder anmelden
    if (ich && !ich.online && netz) anwesend();
    if (!R || !R.lage || !ich) {      // Raum weg oder entfernt worden
      if (abmelden) abmelden();
      abmelden = null; app.raum = null; app.code = null; merken('pa-raum', null);
      history.replaceState(null, '', location.pathname + (param.has('tab') ? '?tab' : ''));
      zeichnen(true); return;
    }
    zeichnen();
  }

  // Zeigt den passenden Bildschirm. Laufende Spiele werden nur aufgefrischt, nie neu gebaut.
  function zeichnen(erzwingen) {
    const R = app.raum;
    if (!R) { zeigeNeu('start', () => PA.ansichten.start(param.get('raum')), erzwingen); return; }
    const { phase, runde, start } = R.lage;
    if (phase !== 'lobby' && !L.planOk(R)) return;   // die Leitung räumt das gleich auf
    // Beim Eintippen des Teamnamens nur auffrischen, sonst ginge die Tastatur zu
    if (phase === 'taufe') {
      const k = 'taufe|' + R.lage.seit + '|' + app.ich().team;
      if (k === schluessel) { laufend.neu(); return; }
      aufraeumen(); schluessel = k;
      laufend = PA.ansichten.taufe();
      wurzel.replaceChildren(laufend.el); scrollTo(0, 0);
      return;
    }
    if (phase === 'spiel') {
      const teil = PA.jetzt() < start ? 'countdown' : 'spiel';
      const k = [phase, runde, start, teil].join('|');
      if (k === schluessel) { if (laufend && laufend.neu) laufend.neu(); return; }
      aufraeumen(); schluessel = k;
      document.querySelectorAll('dialog[open]').forEach(d => d.close());   // niemand soll den Start verpassen
      if (teil === 'countdown') {
        laufend = PA.ansichten.countdown(R, () => start - PA.jetzt());
        wurzel.replaceChildren(laufend.el);
        if (R.leitung === app.id) laufend.el.append(PA.ansichten.pauseKnopf());
        return;
      }
      const ich = app.ich(), spiel = PA.spiele[L.runde(R).spiel], ctx = PA.leitung.kontext(ich);
      const flaeche = PA.h('main.spiel');
      wurzel.replaceChildren(flaeche);
      laufend = ich.team != null ? spiel.spielen(flaeche, ctx) : null;
      // Die Leitung kann jedes Spiel unterbrechen
      if (R.leitung === app.id) { flaeche.classList.add('mit-pause'); flaeche.append(PA.ansichten.pauseKnopf()); }
      if (!laufend) flaeche.append(PA.h('p.spieltext', null, 'Die anderen spielen gerade. In der nächsten Runde bist du wieder dabei.'));
      return;
    }
    // Übrige Bildschirme nur neu bauen, wenn sich dafür etwas geändert hat
    const { live, uhr, ...rest } = R;
    const sicht = phase === 'resultat' && namenliste(R) ? 'namen' : phase;
    zeigeNeu(sicht + JSON.stringify(rest), () => PA.ansichten[sicht](R), erzwingen);
  }
  // Nach Spielen, bei denen alle für sich spielen, zuerst kurz alle Namen zeigen
  const namenliste = R => !!(R.resultat && R.resultat.personen) && PA.jetzt() < R.lage.seit + PA.PAUSE_NAMEN * 1000;
  function zeigeNeu(k, bauen, erzwingen) {
    if (k === schluessel && !erzwingen) return;
    // Solange ein Finger auf dem Bildschirm ist, nicht umbauen, sonst geht der Tipp verloren
    if (!erzwingen && (app.zieht || performance.now() - gedrueckt < 1000)) { nachholen = true; return; }
    nachholen = false;
    const gleich = schluessel && k.slice(0, 5) === schluessel.slice(0, 5), y = scrollY;
    aufraeumen(); schluessel = k;
    wurzel.replaceChildren(bauen());
    scrollTo(0, gleich ? y : 0);
  }
  let gedrueckt = -Infinity, nachholen = false;
  document.addEventListener('pointerdown', () => { gedrueckt = performance.now(); }, true);
  ['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, () =>
    setTimeout(() => { gedrueckt = -Infinity; if (app.raum) zeichnen(); }, 30), true));
  function aufraeumen() { if (laufend && laufend.stopp) laufend.stopp(); laufend = null; }

  // Bildschirm soll während des Spiels nicht ausgehen
  let sperre = null;
  async function wachHalten() {
    try { if (app.code && navigator.wakeLock && !sperre) { sperre = await navigator.wakeLock.request('screen'); sperre.onrelease = () => { sperre = null; }; } } catch { /* nicht unterstützt */ }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !app.code) return;
    wachHalten(); anwesend();
    PA.datenbank.uhrStellen(app.pfad('uhr/' + app.id)).catch(() => {});
  });
  document.addEventListener('pointerdown', wachHalten);
  // Beim Verlassen der Seite die Verbindung gleich schliessen, sonst gilt man später plötzlich als weg
  addEventListener('pagehide', () => PA.datenbank.ruhen());
  addEventListener('pageshow', e => { if (e.persisted) PA.datenbank.wecken(); });

  const banner = PA.h('p.offline', { role: 'status', hidden: true }, 'Keine Verbindung, ich versuche es weiter …');
  document.body.append(banner);
  PA.datenbank.verbunden(ja => {
    netz = ja;
    banner.hidden = ja || !verbunden;
    if (ja) { if (verbunden === false) verbunden = true; anwesend(); }
  });

  // Wechsel vom Countdown ins Spiel, Leitungstakt und Ersatz für eine verschwundene Leitung
  let ohneLeitung = 0;
  setInterval(() => {
    const R = app.raum;
    if (!R || !R.lage) return;
    if (R.lage.phase === 'spiel') { if (schluessel && schluessel.endsWith('countdown') && PA.jetzt() >= R.lage.start) zeichnen(); }
    if (R.lage.phase === 'resultat' && schluessel && schluessel.startsWith('namen') && !namenliste(R)) zeichnen();
    if (nachholen) zeichnen();                    // falls das Loslassen des Fingers verloren ging
    PA.leitung.takt();
  }, 50);
  setInterval(() => {
    const R = app.raum;
    if (!R) return;
    if (netz && R.spieler && R.spieler[app.id] && !R.spieler[app.id].online) { anwesend(); return; }
    // Wer den Raum eröffnet hat, bekommt die Leitung zurück, sobald er wieder da ist
    if (R.chef === app.id && R.leitung !== app.id && app.ich().online) { ohneLeitung = 0; PA.leitung.setze('leitung', app.id); return; }
    const chef = (R.spieler || {})[R.leitung];
    if (chef && chef.online) { ohneLeitung = 0; return; }
    const erster = L.spieler(R).find(s => s.online && !s.test);
    if (++ohneLeitung >= 6 && erster && erster.id === app.id) PA.leitung.setze('leitung', app.id);
  }, 1000);

  // Nach dem Neuladen direkt zurück in den Raum
  queueMicrotask(async () => {
    const code = param.get('raum') || gemerkt('pa-raum'), name = gemerkt('pa-name');
    if (code && name && gemerkt('pa-raum') === code) { try { if (!((await beitreten(code, name)) || {}).doppelt) return; } catch { /* Startseite zeigen */ } }
    zeichnen();
  });
  return app;
})();
