// Kleine Werkzeuge, die überall gebraucht werden.

PA.spiele = {};                                   // hier melden sich die Spiele an

// Baut ein HTML-Element. Texte werden immer als reiner Text eingesetzt.
PA.h = function (tag, attr, ...kinder) {
  const [name, ...klassen] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (klassen.length) el.className = klassen.join(' ');
  for (const [k, v] of Object.entries(attr || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'stil') for (const [s, w] of Object.entries(v)) el.style.setProperty(s, w);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kinder.flat(3).filter(x => x != null && x !== false));
  return el;
};

PA.zufall = (min, max) => min + Math.random() * (max - min);
PA.mischen = function (liste) {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
};
PA.schnitt = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
PA.sekunden = ms => (ms / 1000).toFixed(2).replace('.', ',') + ' s';
PA.punkteText = n => n === 1 ? '1 Punkt' : n + ' Punkte';
PA.aufzaehlen = l => l.length < 2 ? (l[0] || '') : l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1];

// Zeitpunkt eines Tippens, so genau wie das Handy ihn kennt
PA.tippzeit = function (e) {
  const jetzt = performance.now();
  return Math.abs(jetzt - e.timeStamp) < 500 ? e.timeStamp : jetzt;
};

// Sichtbare Zeitlimite: Zahl und Balken. ende() liefert den Zeitpunkt, an dem Schluss ist.
PA.zeitlimite = function (sekunden, ende) {
  const balken = PA.h('i'), zahl = PA.h('b');
  const el = PA.h('div.zeitlimite', { role: 'timer' }, PA.h('span', null, balken), zahl);
  const zeige = () => {
    const e = ende(), rest = e == null ? 0 : Math.max(0, Math.min(sekunden * 1000, e - PA.jetzt()));
    balken.style.transform = `scaleX(${rest / sekunden / 1000})`;
    zahl.textContent = Math.ceil(rest / 1000);
    el.classList.toggle('knapp', rest < Math.min(4000, sekunden * 400));
  };
  zeige();
  const uhr = setInterval(zeige, 100);
  return { el, stopp: () => clearInterval(uhr) };
};

// Teamname: im Warteraum die Nummer, danach der selbst gewählte Name
PA.TEAMS.forEach((t, i) => Object.defineProperty(t, 'name', { get() {
  const R = PA.app && PA.app.raum, n = R && R.lage && R.lage.phase !== 'lobby' && (R.teamnamen || {})[i];
  return (n && n.trim()) || 'Team ' + (i + 1);
} }));

// Alles, was sich aus den Raumdaten ablesen lässt
PA.lies = {
  spieler: R => Object.entries(R.spieler || {}).map(([id, s]) => ({ id, ...s }))
    .sort((a, b) => (a.seit - b.seit) || (a.id < b.id ? -1 : 1)),
  team: (R, t) => PA.lies.spieler(R).filter(s => s.team === t),
  aktiveTeams: R => PA.TEAMS.map((_, i) => i).filter(t => PA.lies.team(R, t).length),
  punkte: (R, t) => (R.punkte || {})[t] || 0,
  runde: R => (R.plan || [])[R.lage.runde],
  // Was ein Spieler in dieser Runde bisher geschickt hat
  live: (R, id) => { const l = (R.live || {})[id]; return l && l.runde === R.lage.runde ? l : null; },
  bereit: (R, id) => (R.bereit || {})[id] === R.lage.runde,
  // Bei Spielen für eine Person pro Team: Wen hat das Team bestimmt?
  wahl: (R, t) => {
    const m = PA.lies.team(R, t), w = (R.wahl || {})[t];
    if (m.length === 1) return m[0].id;
    const { spiel } = PA.lies.runde(R);
    if (PA.spiele[spiel].auslosen && m.length) {  // die App lost aus, beim zweiten Mal am Abend wird getauscht
      const ids = m.map(s => s.id).sort(), mal = R.plan.slice(0, R.lage.runde).filter(p => p.spiel === spiel).length;
      return ids[([...ids.join('') + spiel].reduce((a, c) => a + c.charCodeAt(0), R.zufall || 0) + mal) % ids.length];
    }
    return w && w.runde === R.lage.runde && m.some(s => s.id === w.id) ? w.id : null;
  },
  // Joker: Wie viele hat ein Team noch, wer hat ihn für diese Runde gedrückt, und gilt er?
  // Er gilt erst, wenn alle echten Mitglieder des Teams gedrückt haben.
  joker: (R, t) => (R.joker || {})[t] || 0,
  jokerGedrueckt: (R, id) => (R.jokerwahl || {})[id] === R.lage.runde,
  // Reichen die restlichen Runden gerade noch für alle Joker, werden sie automatisch gesetzt
  jokerFrei: (R, t) => R.plan.length - R.lage.runde - PA.lies.joker(R, t),   // so viele Runden kann das Team noch warten
  jokerAuto: (R, t) => !R.lage.probe && PA.lies.joker(R, t) > 0 && PA.lies.jokerFrei(R, t) <= 0,
  jokerGilt: (R, t) => {
    if (PA.lies.jokerAuto(R, t)) return true;
    const m = PA.lies.team(R, t).filter(s => !s.test);
    return !R.lage.probe && PA.lies.joker(R, t) > 0 && m.length > 0 && m.every(s => PA.lies.jokerGedrueckt(R, s.id));
  },
  // Teamname: Ist er gültig, und haben ihn alle echten Mitglieder bestätigt?
  nameFrei: (R, t) => {
    const n = i => ((R.teamnamen || {})[i] || '').trim().toLowerCase(), aktiv = PA.lies.aktiveTeams(R);
    return aktiv.every(i => i === t || (n(i) || 'team ' + (i + 1)) !== n(t));
  },
  passt: (R, id, t) => { const n = (R.teamnamen || {})[t]; return !!(n && n.trim()) && (R.passt || {})[id] === n; },
  rangliste: R => PA.lies.aktiveTeams(R).map(t => ({ t, p: PA.lies.punkte(R, t) })).sort((a, b) => b.p - a.p),
};
