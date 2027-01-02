// FARBFUNK: Eine Person sieht eine Farbe und beschreibt sie, die andere stellt sie auf einer stufenlosen
// Palette ein. Nach jeder Runde sehen alle die Farbpaare aller Teams, dann werden die Rollen getauscht.
// Der Ablauf ergibt sich allein aus der Startzeit, kein Handy muss ihn steuern.
(function () {
  const { h } = PA, { haupt, allein } = PA.zuzweit;
  const RUNDEN = 4, EINSENDEN = 700, WECHSEL = 4000;   // EINSENDEN: kurz warten, bis die letzte Einstellung da ist
  const SUCHEN = PA.FARBFUNK_ZEIT * 1000, ZEIGEN = PA.FARBFUNK_LOESUNG * 1000, TAKT = WECHSEL + SUCHEN + EINSENDEN + ZEIGEN;
  const GESAMT = RUNDEN * TAKT - WECHSEL;         // vor der ersten Runde läuft schon der normale Countdown

  // ---------- Farben rechnen ----------
  const hex = rgb => '#' + rgb.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const rgbAus = f => [1, 3, 5].map(i => parseInt(f.slice(i, i + 2), 16));
  // ton 0 bis 360, satt und hell 0 bis 100
  function ausRegler([ton, satt, hell]) {
    const l = hell / 100, a = satt / 100 * Math.min(l, 1 - l), f = n => { const k = (n + ton / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
    return hex([f(0), f(8), f(4)]);
  }
  const WEISS = [0.95047, 1, 1.08883];
  // Lab: Farbraum, der dem menschlichen Auge nachempfunden ist
  function lab(f) {
    const [r, g, b] = rgbAus(f).map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    const [x, y, z] = [0.4124564 * r + 0.3575761 * g + 0.1804375 * b, 0.2126729 * r + 0.7151522 * g + 0.072175 * b, 0.0193339 * r + 0.119192 * g + 0.9503041 * b]
      .map((v, i) => { v /= WEISS[i]; return v > 216 / 24389 ? Math.cbrt(v) : (24389 / 27 * v + 16) / 116; });
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }
  // Umgekehrt. Gibt null zurück, wenn ein Bildschirm diese Farbe nicht zeigen kann.
  function ausLab(L, a, b) {
    const fy = (L + 16) / 116, [x, y, z] = [fy + a / 500, fy, fy - b / 200].map((v, i) => WEISS[i] * (v ** 3 > 216 / 24389 ? v ** 3 : (116 * v - 16) * 27 / 24389));
    const rgb = [3.2404542 * x - 1.5371385 * y - 0.4985314 * z, -0.969266 * x + 1.8760108 * y + 0.041556 * z, 0.0556434 * x - 0.2040259 * y + 1.0572252 * z];
    if (rgb.some(v => v < 0 || v > 1)) return null;
    return hex(rgb.map(v => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
  }
  // Delta E 2000: wie verschieden zwei Farben für das Auge aussehen. 0 ist gleich, etwa 2 sieht man knapp.
  function deltaE([L1, a1, b1], [L2, a2, b2]) {
    const rad = Math.PI / 180, { cos, sin, sqrt, hypot, exp } = Math;
    const c7 = ((hypot(a1, b1) + hypot(a2, b2)) / 2) ** 7, G = 0.5 * (1 - sqrt(c7 / (c7 + 25 ** 7)));
    const A1 = a1 * (1 + G), A2 = a2 * (1 + G), C1 = hypot(A1, b1), C2 = hypot(A2, b2);
    const winkel = (a, b) => a || b ? (Math.atan2(b, a) / rad + 360) % 360 : 0, h1 = winkel(A1, b1), h2 = winkel(A2, b2), grau = C1 * C2 === 0;
    let dh = grau ? 0 : h2 - h1; if (dh > 180) dh -= 360; else if (dh < -180) dh += 360;
    const dL = L2 - L1, dC = C2 - C1, dH = 2 * sqrt(C1 * C2) * sin(dh / 2 * rad), L = (L1 + L2) / 2, C = (C1 + C2) / 2;
    const H = grau ? h1 + h2 : Math.abs(h1 - h2) <= 180 ? (h1 + h2) / 2 : (h1 + h2 + (h1 + h2 < 360 ? 360 : -360)) / 2;
    const T = 1 - 0.17 * cos((H - 30) * rad) + 0.24 * cos(2 * H * rad) + 0.32 * cos((3 * H + 6) * rad) - 0.2 * cos((4 * H - 63) * rad);
    const SL = 1 + 0.015 * (L - 50) ** 2 / sqrt(20 + (L - 50) ** 2), SC = 1 + 0.045 * C, SH = 1 + 0.015 * C * T;
    const RT = -2 * sqrt(C ** 7 / (C ** 7 + 25 ** 7)) * sin(60 * exp(-(((H - 275) / 25) ** 2)) * rad);
    return sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
  }
  const abstand = (f, g) => deltaE(lab(f), lab(g));
  // Trefferquote in Prozent: gleich gibt 100, kaum sichtbar daneben etwa 95, ab Delta E 50 (z. B. Rot statt Grün) 0
  const quote = (ziel, wahl) => Math.round(Math.max(0, 100 - 2 * abstand(ziel, wahl)));

  // Zufällige Farbe: zuerst der Farbton, damit alle gleich oft vorkommen. Fast Schwarz und fast Weiss kommen nicht vor.
  function zufallsfarbe() {
    const w = PA.zufall(0, 2 * Math.PI), L = PA.zufall(28, 88), farbe = c => ausLab(L, c * Math.cos(w), c * Math.sin(w));
    let max = 0; while (farbe(max + 1)) max++;     // so kräftig kann dieser Farbton auf einem Bildschirm höchstens sein
    return farbe(max * Math.sqrt(PA.zufall(0.1, 1)));
  }
  // Jedes Team hat eigene Farben. Ähnliche kommen weder im Team nacheinander noch gleichzeitig bei zwei Teams.
  function farbenVerteilen(teams) {
    const farben = Object.fromEntries(teams.map(t => [t, []]));
    for (let k = 0; k < RUNDEN; k++) teams.forEach(t => {
      const andere = [...farben[t], ...teams.map(x => farben[x][k]).filter(Boolean)];
      let f, n = 0;
      do f = zufallsfarbe(); while (n++ < 200 && andere.some(g => abstand(f, g) < 18));
      farben[t].push(f);
    });
    return farben;
  }
  PA.farbmass = { lab, deltaE, quote, ausRegler, zufallsfarbe, farbenVerteilen };   // zum Testen

  // ---------- Stand ----------
  // Welche Runde läuft, und was passiert gerade? bis = wann dieser Abschnitt endet
  function lage(ctx) {
    const v = Math.max(0, ctx.vergangen) + WECHSEL, k = Math.min(RUNDEN - 1, Math.floor(v / TAKT)), beginn = ctx.start - WECHSEL + k * TAKT, r = v - k * TAKT;
    const [teil, ende] = r < WECHSEL ? ['wechsel', WECHSEL] : r < WECHSEL + SUCHEN ? ['suchen', WECHSEL + SUCHEN] : r < WECHSEL + SUCHEN + EINSENDEN ? ['schluss', WECHSEL + SUCHEN + EINSENDEN] : ['zeigen', TAKT];
    return { k, teil, bis: beginn + ende };
  }
  // Wer beschreibt, wer sucht? Die ausgeloste Person beginnt, danach wird jede Runde getauscht.
  function rollen(ctx, t, k) {
    const erste = haupt(ctx, t);
    if (allein(ctx, t)) return { zeigt: erste, sucht: erste };
    const ids = [erste, ...ctx.mitglieder(t).map(s => s.id).filter(id => id !== erste).sort()];
    return { zeigt: ids[k % ids.length], sucht: ids[(k + 1) % ids.length] };
  }
  const ziel = (ctx, t, k) => ctx.daten.farben[t][k];
  const antworten = (ctx, id) => (ctx.live(id) || {}).a || {};
  // Eingestellte Farbe eines Teams, null wenn niemand die Palette berührt hat
  function wahl(ctx, t, k) { const w = ctx.mitglieder(t).map(s => antworten(ctx, s.id)['r' + k]).find(Boolean); return w ? ausRegler(w) : null; }
  const prozent = (ctx, t, k) => { const w = wahl(ctx, t, k); return w ? quote(ziel(ctx, t, k), w) : 0; };
  const summe = (ctx, t, bis = RUNDEN - 1) => Array.from({ length: bis + 1 }, (_, k) => prozent(ctx, t, k)).reduce((a, b) => a + b, 0);

  PA.spiele.farbfunk = {
    name: 'Farbfunk', bilder: 2,
    rolle: { haupt: ['Du beschreibst zuerst', '{p} stellt die Farbe ein, die du siehst. Danach tauscht ihr.'],
      andere: ['Du stellst zuerst ein', '{p} beschreibt dir eine Farbe. Danach tauscht ihr.'] },
    regel: `Eine Person sieht eine Farbe und beschreibt sie, die andere stellt sie auf der Palette ein. Nach ${PA.FARBFUNK_ZEIT} Sekunden seht ihr, wie nah ihr dran seid, und tauscht die Rollen. Nach ${RUNDEN} Runden gewinnt das genauste Team. Nicht aufs andere Handy schauen!`,
    wichtig: 'Bildschirm hell, Nachtmodus aus!',
    vorbereiten: ctx => ({ farben: farbenVerteilen(ctx.teams) }),
    spielen(el, ctx) {
      const t = ctx.ich.team, ich = ctx.ich.id, flaeche = h('div.brettspiel.funk', { stil: { '--team': PA.TEAMS[t].farbe } });
      el.append(flaeche);
      let schluessel = '', limite = null, auffrischen = null, abgeben = null;
      const titel = k => h('p.durchgang', null, `Runde ${k + 1} von ${RUNDEN}`);

      // ---- Vor Runde 2 bis 4: Wer macht jetzt was?
      function wechsel(k, bis) {
        const r = rollen(ctx, t, k), zahl = h('p.riesenzahl');
        auffrischen = () => { zahl.textContent = Math.max(1, Math.min(3, Math.ceil((bis - PA.jetzt()) / 1000))); };
        const text = r.zeigt === r.sucht ? (r.zeigt === ich ? 'Du machst beides' : 'Du schaust zu') : r.zeigt === ich ? 'Jetzt beschreibst du' : r.sucht === ich ? 'Jetzt stellst du ein' : 'Du schaust zu';
        return [titel(k), h('p.riesenwort.funk-rolle', null, text), zahl];
      }

      // ---- Beschreiben und einstellen
      function suchen(k, bis) {
        const r = rollen(ctx, t, k), zeigt = r.zeigt === ich, sucht = r.sucht === ich;
        limite = PA.zeitlimite(PA.FARBFUNK_ZEIT, () => bis);
        const farbe = zeigt && h('div.funk-farbe' + (sucht ? '.klein' : ''), { stil: { background: ziel(ctx, t, k) } });
        const text = zeigt && sucht ? 'Stelle diese Farbe ein' : zeigt ? `Beschreibe ${ctx.name(r.sucht)} diese Farbe` : sucht ? `Hör ${ctx.name(r.zeigt)} gut zu!` : 'Du schaust zu';
        return [limite.el, titel(k), h('p.spieltext', null, text), farbe, ...(sucht ? palette(k) : [])];
      }
      function palette(k) {
        const alt = antworten(ctx, ich)['r' + k];
        let [ton, satt, hell] = alt || [180, 50, 50], gewaehlt = !!alt, gesendet = JSON.stringify(alt || null), zuletzt = 0;
        const probe = h('div.funk-probe'), marke = h('i'), feld = h('div.funk-palette', { role: 'application', 'aria-label': 'Farbpalette' }, marke);
        const knauf = h('i'), regler = h('div.funk-regler', { role: 'slider', 'aria-label': 'Dunkler oder heller', 'aria-valuemin': 0, 'aria-valuemax': 100 }, knauf);
        const rund = v => Math.round(v * 10) / 10, anteil = (v, a, b) => Math.max(0, Math.min(1, (v - a) / b));
        function zeige() {
          const rein = ausRegler([ton, satt, 50]), f = ausRegler([ton, satt, hell]);
          marke.hidden = !gewaehlt; marke.style.left = ton / 3.6 + '%'; marke.style.top = 100 - satt + '%'; marke.style.background = rein;
          regler.style.background = `linear-gradient(to right, #000, ${gewaehlt ? rein : '#808080'}, #fff)`; regler.setAttribute('aria-valuenow', Math.round(hell));
          knauf.style.left = `calc(26px + (100% - 52px) * ${hell / 100})`; knauf.style.background = gewaehlt ? f : '#808080';
          probe.style.background = gewaehlt ? f : ''; probe.textContent = gewaehlt ? '' : 'Tippe auf die Palette';
        }
        // Höchstens viermal pro Sekunde übertragen, und am Schluss die letzte Einstellung
        abgeben = sofort => {
          const w = [rund(ton), rund(satt), rund(hell)], s = JSON.stringify(w);
          if (!gewaehlt || s === gesendet || !sofort && performance.now() - zuletzt < 250) return;
          gesendet = s; zuletzt = performance.now();
          ctx.sende({ a: { ...antworten(ctx, ich), ['r' + k]: w }, zeit: Math.round(PA.jetzt()) });
        };
        const schieben = (wo, f) => {
          const ziehe = e => { e.preventDefault(); if (lage(ctx).teil !== 'suchen') return; f(e, wo.getBoundingClientRect()); zeige(); };
          wo.addEventListener('pointerdown', e => { wo.setPointerCapture(e.pointerId); ziehe(e); });
          wo.addEventListener('pointermove', e => { if (wo.hasPointerCapture(e.pointerId)) ziehe(e); });
        };
        schieben(feld, (e, r) => { ton = 360 * anteil(e.clientX, r.left, r.width); satt = 100 - 100 * anteil(e.clientY, r.top, r.height); gewaehlt = true; });
        schieben(regler, (e, r) => { hell = 100 * anteil(e.clientX, r.left + 26, r.width - 52); });
        zeige();
        return [probe, feld, h('div.funk-hell', null, h('div.funk-worte', null, h('span', null, 'dunkler'), h('span', null, 'heller')), regler)];
      }

      // ---- Auflösung: die Farbpaare aller Teams, das beste zuoberst
      function zeigen(k, bis) {
        limite = PA.zeitlimite(PA.FARBFUNK_LOESUNG, () => bis);
        const liste = h('div.funk-liste');
        let alt = '';
        auffrischen = () => {
          const reihe = ctx.teams.map(x => ({ t: x, f: ziel(ctx, x, k), w: wahl(ctx, x, k), p: prozent(ctx, x, k), s: summe(ctx, x, k) })).sort((a, b) => b.p - a.p), neu = JSON.stringify(reihe);
          if (neu === alt) return;
          alt = neu;
          liste.replaceChildren(...reihe.map(x => h('div.funk-team' + (x.t === t ? '.wir' : ''), { stil: { '--farbe': PA.TEAMS[x.t].farbe } },
            h('p', null, h('b', null, PA.TEAMS[x.t].name), k > 0 && h('small', null, 'Total ' + x.s), h('strong', null, x.p + ' %')),
            h('div.funk-paar', null, h('i', { stil: { background: x.f } }), x.w ? h('i', { stil: { background: x.w } }) : h('i.leer', null, 'nichts eingestellt')))));
        };
        return [limite.el, titel(k), h('div.funk-worte', null, h('span', null, 'beschrieben'), h('span', null, 'eingestellt')), liste];
      }

      function neu() {
        const { k, teil, bis } = lage(ctx), s = k + teil;
        if (s !== schluessel) {
          if (abgeben) abgeben(true);
          schluessel = s;
          if (teil !== 'schluss') {
            if (limite) limite.stopp();
            limite = auffrischen = abgeben = null;
            flaeche.replaceChildren(...{ wechsel, suchen, zeigen }[teil](k, bis).filter(Boolean));
          } else if (navigator.vibrate) navigator.vibrate(60);
        }
        if (abgeben) abgeben(teil === 'schluss');
        if (auffrischen) auffrischen();
      }
      neu();
      const uhr = setInterval(neu, 100);
      return { neu, stopp() { clearInterval(uhr); if (limite) limite.stopp(); } };
    },
    dauer: () => GESAMT,
    fertig: ctx => ctx.vergangen > GESAMT - PA.PAUSE_EIGENES * 1000,   // die letzte Auflösung ist schon das eigene Resultat
    auswerten(ctx) {
      const werte = {};
      ctx.teams.forEach(t => { const s = summe(ctx, t); werte[t] = { wert: s, text: `${s} von ${RUNDEN * 100}` }; });
      return { werte, besser: 'gross' };
    },
    testspieler(ctx, s) {
      const { k, teil, bis } = lage(ctx), a = antworten(ctx, s.id);
      if (teil !== 'suchen' || rollen(ctx, s.team, k).sucht !== s.id || a['r' + k] || bis - PA.jetzt() > 3000 && Math.random() > 0.01) return;
      // Ungefähr die richtige Farbe, zufällig verschoben
      const [r, g, b] = rgbAus(ziel(ctx, s.team, k)).map(v => v / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
      const ton = !d ? 0 : max === r ? (g - b) / d * 60 : max === g ? 120 + (b - r) / d * 60 : 240 + (r - g) / d * 60, satt = d ? d / (1 - Math.abs(2 * l - 1)) * 100 : 0;
      const grenze = v => Math.round(Math.max(0, Math.min(100, v)));
      ctx.sendeFuer(s.id, { a: { ...a, ['r' + k]: [Math.round(ton + PA.zufall(-30, 30) + 360) % 360, grenze(satt + PA.zufall(-25, 25)), grenze(l * 100 + PA.zufall(-14, 14))] }, zeit: Math.round(PA.jetzt()) });
    },
  };
})();
