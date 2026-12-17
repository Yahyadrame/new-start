/* Planches « appli vivante » : noyau partagé.
   - réglages (thème, direction, son), sons synthétisés, voix du navigateur
   - personnage SVG qui parle (bouche à deux nombres : ouverture, arrondi), cligne, réagit
   - une seule boucle d'images pour toute la page, arrêtée hors écran
   Aucune bibliothèque, aucune image, aucun fichier son. */
(() => {
  'use strict';
  const NS = (window.NS = {});
  const SVGNS = 'http://www.w3.org/2000/svg';
  let uid = 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  NS.clamp = clamp;

  /* ---------- Réglages partagés entre les planches ---------- */
  const store = {
    get(k, d) { try { return localStorage.getItem(k) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* stockage refusé : on garde en mémoire */ } },
  };
  const qs = new URLSearchParams(location.search);
  NS.prefs = {
    theme: qs.get('theme') || store.get('nsAnim.theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
    dir: qs.get('dir') || store.get('nsAnim.dir', 'B'),
    muted: store.get('nsAnim.muted', '0') === '1',
    voice: store.get('nsAnim.voice', '0') === '1',
  };
  NS.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const subs = [];
  NS.onPrefs = (f) => { subs.push(f); f(NS.prefs); };
  function apply() {
    const r = document.documentElement;
    r.dataset.theme = NS.prefs.theme;
    r.dataset.dir = NS.prefs.dir;
    document.querySelectorAll('[data-set-theme]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setTheme === NS.prefs.theme)));
    document.querySelectorAll('[data-set-dir]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setDir === NS.prefs.dir)));
    document.querySelectorAll('[data-toggle-mute]').forEach((b) => { b.setAttribute('aria-pressed', String(!NS.prefs.muted)); b.textContent = NS.prefs.muted ? 'Sons coupés' : 'Sons'; });
    document.querySelectorAll('[data-toggle-voice]').forEach((b) => b.setAttribute('aria-pressed', String(NS.prefs.voice)));
    subs.forEach((f) => f(NS.prefs));
  }
  NS.setPref = (k, v) => {
    NS.prefs[k] = v;
    store.set('nsAnim.' + k, typeof v === 'boolean' ? (v ? '1' : '0') : v);
    apply();
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-set-theme],[data-set-dir],[data-toggle-mute],[data-toggle-voice]');
    if (!b) return;
    if (b.dataset.setTheme) NS.setPref('theme', b.dataset.setTheme);
    else if (b.dataset.setDir) NS.setPref('dir', b.dataset.setDir);
    else if (b.hasAttribute('data-toggle-mute')) NS.setPref('muted', !NS.prefs.muted);
    else { NS.setPref('voice', !NS.prefs.voice); if (!NS.prefs.voice) NS.hush(); }
  });
  document.addEventListener('DOMContentLoaded', apply);
  apply();

  /* ---------- Sons : synthétisés, aucun fichier ---------- */
  let ac = null;
  function tone(f, t0, dur, o = {}) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(o.gain ?? 0.14, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }
  NS.play = (name) => {
    if (NS.prefs.muted) return;
    try { ac = ac || new AudioContext(); if (ac.state === 'suspended') ac.resume(); } catch { return; }
    const t = ac.currentTime + 0.01;
    const T = { type: 'triangle' };
    switch (name) {
      case 'tap': tone(660, t, 0.05, { ...T, gain: 0.06 }); break;
      case 'right': tone(784, t, 0.12, T); tone(1175, t + 0.08, 0.24, T); break;
      case 'wrong': tone(392, t, 0.2, { gain: 0.1, to: 311 }); break;
      case 'streak': [659, 784, 988, 1319].forEach((f, i) => tone(f, t + i * 0.07, 0.16, { ...T, gain: 0.1 })); break;
      case 'ding': tone(1568, t, 0.3, { gain: 0.08 }); tone(2093, t + 0.05, 0.35, { gain: 0.05 }); break;
      case 'end': [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.11, 0.3, { ...T, gain: 0.1 })); tone(1047, t + 0.46, 0.6, { gain: 0.07 }); break;
      case 'pop': tone(520, t, 0.09, { gain: 0.08, to: 980 }); break;
      case 'mic': tone(880, t, 0.06, { gain: 0.07 }); tone(1320, t + 0.07, 0.08, { gain: 0.07 }); break;
      case 'laugh': [0, 1, 2, 3].forEach((i) => tone(560 - i * 40, t + i * 0.1, 0.07, { ...T, gain: 0.05 })); break;
      case 'flip': tone(300, t, 0.12, { gain: 0.05, to: 600 }); break;
      case 'coin': tone(988, t, 0.07, { ...T, gain: 0.07 }); tone(1319, t + 0.06, 0.18, { ...T, gain: 0.07 }); break;
    }
  };

  /* ---------- Voix du navigateur (facultative) ---------- */
  NS.hush = () => { try { speechSynthesis.cancel(); } catch { /* pas de synthèse */ } };
  NS.speak = (text, { pitch = 1, rate = 1, onboundary, onend } = {}) => {
    if (!NS.prefs.voice || NS.prefs.muted || !('speechSynthesis' in window)) return false;
    const u = new SpeechSynthesisUtterance(text.replace(/\[prénom\]/g, 'Awa'));
    u.lang = 'en-US';
    const v = speechSynthesis.getVoices().filter((x) => x.lang && x.lang.startsWith('en'));
    if (v.length) u.voice = v.find((x) => /US|United States/.test(x.name + x.lang)) || v[0];
    u.pitch = pitch;
    u.rate = rate;
    if (onboundary) u.onboundary = (e) => e.name !== 'sentence' && onboundary(e.charIndex);
    if (onend) u.onend = onend;
    speechSynthesis.speak(u);
    return true;
  };

  /* ---------- Synchronisation des lèvres ----------
     Table lettre vers [ouverture, arrondi]. Dans l'appli, ces valeurs viendront des phonèmes
     calculés une fois à la fabrication des voix (méthode de la vidéo d'exemple). */
  const VIS = { a: [0.9, 0.12], e: [0.6, 0.08], i: [0.42, 0], y: [0.38, 0], o: [0.78, 0.82], u: [0.46, 0.95], w: [0.22, 0.95],
    m: [0, 0.1], b: [0, 0.1], p: [0, 0.1], f: [0.12, 0], v: [0.12, 0], t: [0.26, 0.05], d: [0.3, 0.05], n: [0.24, 0.05],
    l: [0.34, 0.05], s: [0.18, 0], z: [0.18, 0], r: [0.3, 0.55], h: [0.46, 0.1], k: [0.34, 0.15], g: [0.34, 0.15],
    c: [0.3, 0.15], j: [0.3, 0.6], q: [0.3, 0.7], x: [0.3, 0.15] };
  NS.timeLine = (text) => {
    const out = [];
    let t = 0;
    for (const w of text.split(/\s+/).filter(Boolean)) {
      const n = w.replace(/[^a-z']/gi, '').length || 1;
      const d = 0.15 + 0.056 * n;
      out.push({ w, t0: t, t1: t + d });
      t += d + (/[.,!?…]$/.test(w) ? 0.26 : 0.045);
    }
    return { words: out, total: t + 0.1 };
  };
  NS.mouthAt = (tl, t) => {
    for (const x of tl.words) {
      if (t >= x.t0 && t < x.t1) {
        const L = x.w.replace(/[^a-z]/gi, '').toLowerCase() || 'a';
        const i = Math.min(L.length - 1, Math.floor(((t - x.t0) / (x.t1 - x.t0)) * L.length));
        if (L[i] === 't' && L[i + 1] === 'h') return [0.2, 0];
        if (L[i] === 'o' && L[i + 1] === 'o') return [0.4, 1];
        return VIS[L[i]] || [0.3, 0.2];
      }
    }
    return [0, 0];
  };
  NS.wordAt = (tl, t) => {
    let k = -1;
    tl.words.forEach((x, i) => { if (t >= x.t0 - 0.02) k = i; });
    return k;
  };

  /* ---------- Une seule boucle d'images ---------- */
  const tickers = new Set();
  let last = 0;
  let running = false;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const t = now / 1000;
    tickers.forEach((f) => f(t, dt));
    if (tickers.size) requestAnimationFrame(frame); else running = false;
  }
  NS.tick = (f) => {
    tickers.add(f);
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    return () => tickers.delete(f);
  };
  /** N'anime un élément que lorsqu'il est visible à l'écran. */
  NS.whenVisible = (el, cb) => {
    if (!('IntersectionObserver' in window)) return cb(true);
    new IntersectionObserver((es) => es.forEach((e) => cb(e.isIntersecting)), { rootMargin: '80px' }).observe(el);
  };

  /* ---------- Les personnages ---------- */
  NS.CAST = {
    toi: { name: 'Toi', skin: '#8d5b3e', skinL: '#b98260', skinD: '#5a3622', hair: '#22150e', hairL: '#4a2e1e', style: 'curly', top: 'hoodie', topC: '#141414', topL: '#2e2e2e', acc: 'phones', iris: '#4a2a17', lip: '#6e3a2a', voice: { pitch: 1, rate: 1 } },
    sam: { name: 'Sam', skin: '#e2b08a', skinL: '#f6cfac', skinD: '#b07b56', hair: '#5a321c', hairL: '#8a5434', style: 'quiff', top: 'apron', topC: '#ecebe6', topL: '#ffffff', apron: '#2f4a3b', iris: '#3f6b4c', lip: '#b8655a', voice: { pitch: 0.8, rate: 1 } },
    jade: { name: 'Jade', skin: '#f0c4a0', skinL: '#ffdcc2', skinD: '#c48f6a', hair: '#3a261c', hairL: '#6a4634', style: 'bun', top: 'sweater', topC: '#86b293', topL: '#a8cfb4', iris: '#3b2618', lip: '#c4706a', voice: { pitch: 1.25, rate: 1 } },
  };

  function hairSvg(c, F, O) {
    if (c.style === 'curly') {
      let s = '', hl = '';
      for (let a = 192; a <= 348; a += 13) {
        const r = (a * Math.PI) / 180;
        const x = 100 + 50 * Math.cos(r), y = 86 + 50 * Math.sin(r);
        s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="14"/>`;
        hl += `<path d="M${(x - 6).toFixed(1)} ${(y - 5).toFixed(1)}q6-6 12 0"/>`;
      }
      for (let a = 200; a <= 340; a += 20) {
        const r = (a * Math.PI) / 180;
        s += `<circle cx="${(100 + 36 * Math.cos(r)).toFixed(1)}" cy="${(52 + 22 * Math.sin(r)).toFixed(1)}" r="13"/>`;
      }
      return { back: '', front: `<g fill="${F('hair')}" ${O}><ellipse cx="100" cy="60" rx="50" ry="26"/>${s}</g><g fill="none" stroke="${c.hairL}" stroke-width="2.2" stroke-linecap="round" opacity=".7">${hl}</g>` };
    }
    if (c.style === 'bun') {
      return {
        back: `<g fill="${F('hair')}" ${O}><path d="M50 96q-8 48 10 62l14-6-4-50z"/><path d="M150 96q8 48-10 62l-14-6 4-50z"/></g>`,
        front: `<g fill="${F('hair')}" ${O}><circle cx="100" cy="30" r="19"/><path d="M48 104q-6-62 52-64q58 2 52 64q-8-26-30-34q-20 16-62 14q-8 6-12 20z"/></g><path d="M84 30q16-8 32 0" fill="none" stroke="${c.hairL}" stroke-width="3" opacity=".7"/>`,
      };
    }
    return {
      back: '',
      front: `<g fill="${F('hair')}" ${O}><path d="M50 98q-6-58 50-60q56 2 50 56q-4-20-22-28q-26 10-60 2q-12 8-18 30z"/><path d="M70 50q24-30 62-8q-20-4-30 10z"/></g>`,
    };
  }

  function topSvg(c, F, O) {
    const body = `<path d="M18 244c2-44 34-66 82-66s80 22 82 66z" fill="${F('top')}" ${O}/>`;
    if (c.top === 'hoodie') {
      return body + `<path d="M64 186q36 30 72 0" fill="none" stroke="#000" stroke-width="5" opacity=".35"/><path d="M90 198l-3 30M110 198l3 30" stroke="#ccff00" stroke-width="4" stroke-linecap="round"/><circle cx="87" cy="230" r="3.5" fill="#ccff00"/><circle cx="113" cy="230" r="3.5" fill="#ccff00"/><rect x="128" y="210" width="20" height="17" rx="5" fill="none" stroke="#ccff00" stroke-width="2.5"/><path d="M134 222v-8l8 8v-8" fill="none" stroke="#ccff00" stroke-width="2" stroke-linejoin="round"/>`;
    }
    if (c.top === 'apron') {
      return body + `<path d="M84 180l16 16 16-16" fill="none" stroke="#c9c6bd" stroke-width="3"/><path d="M66 244v-40q0-10 10-12h48q10 2 10 12v40z" fill="${c.apron}" ${O}/><path d="M72 192l-8-12M128 192l8-12" stroke="${c.apron}" stroke-width="5" stroke-linecap="round"/><rect x="88" y="214" width="24" height="16" rx="3" fill="none" stroke="#ffffff" stroke-opacity=".35" stroke-width="2"/>`;
    }
    return body + `<path d="M70 184q30 20 60 0" fill="none" stroke="${c.topL}" stroke-width="9" stroke-linecap="round"/><path d="M40 244v-26M160 244v-26" stroke="#000" stroke-opacity=".12" stroke-width="4"/>`;
  }

  /** Personnage : SVG 200 x 240, buste face caméra avec rotation de tête simulée. */
  class Char {
    constructor(key, style = 'soft') {
      this.key = key;
      this.c = NS.CAST[key];
      this.style = style;
      this.p = { open: 0, round: 0, smile: 0.25, browY: 0, browT: 0, browD: 0, lids: 1, wide: 1, laugh: 0, yaw: 0, tilt: 0, bob: 0, gx: 0, gy: 0, shrug: 0, hand: 0, wave: 0, blush: 0.35 };
      this.state = 'idle';
      this.stateT = 0;
      this.look = { x: 0, y: 0, yaw: 0 };
      this.blinkAt = 1 + Math.random() * 3;
      this.speech = null;
      this.ext = null; // bouche pilotée de l'extérieur (élève qui parle)
      this.build();
    }
    build() {
      const c = this.c;
      const id = 'k' + ++uid;
      const flat = this.style === 'flat';
      const F = (k) => (flat ? c[k === 'top' ? 'topC' : k] : `url(#${id}-${k})`);
      const O = flat ? 'stroke="#111" stroke-width="3" stroke-linejoin="round"' : '';
      const hair = hairSvg(c, F, O);
      const eye = (x, s) => `
        <g data-eye="${s}" transform="translate(${x} 104)">
          <g data-sclera>
            <ellipse rx="10.5" ry="12" fill="${flat ? '#fff' : `url(#${id}-sclera)`}" ${flat ? 'stroke="#111" stroke-width="2"' : ''}/>
            <g data-iris><circle r="7.8" fill="${c.iris}"/><circle r="3.9" fill="#0b0705"/><circle cx="2.6" cy="-3" r="2.2" fill="#fff"/><circle cx="-2.6" cy="2.8" r="1" fill="#fff" opacity=".7"/></g>
            <rect data-lid x="-13" y="-14" width="26" height="0" fill="${F('skin')}"/>
            <path d="M-11 -3q0-11 11-11t11 11" fill="none" stroke="#1a0f0a" stroke-width="${flat ? 3 : 2.4}" stroke-linecap="round"/>
          </g>
          <path data-laugh d="M-9 2q9-10 18 0" fill="none" stroke="#1a0f0a" stroke-width="3.2" stroke-linecap="round" opacity="0"/>
        </g>`;
      const brow = (x, s) => `<path data-brow="${s}" d="M${x - 12} 0q12-7 24 -1" transform="translate(0 86)" fill="none" stroke="${c.hair}" stroke-width="5" stroke-linecap="round"/>`;
      const svg = document.createElementNS(SVGNS, 'svg');
      svg.setAttribute('viewBox', '0 0 200 240');
      svg.setAttribute('aria-hidden', 'true');
      svg.style.overflow = 'hidden';
      svg.innerHTML = `
        <defs>
          <radialGradient id="${id}-skin" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="${c.skinL}"/><stop offset=".55" stop-color="${c.skin}"/><stop offset="1" stop-color="${c.skinD}"/></radialGradient>
          <radialGradient id="${id}-hair" cx=".4" cy=".25" r=".8"><stop offset="0" stop-color="${c.hairL}"/><stop offset="1" stop-color="${c.hair}"/></radialGradient>
          <linearGradient id="${id}-top" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${c.topL}"/><stop offset="1" stop-color="${c.topC}"/></linearGradient>
          <radialGradient id="${id}-sclera" cx=".45" cy=".35" r=".7"><stop offset=".6" stop-color="#fff"/><stop offset="1" stop-color="#e6dcd4"/></radialGradient>
          <clipPath id="${id}-m"><path data-mclip/></clipPath>
          <clipPath id="${id}-rim"><rect x="124" y="64" width="90" height="120"/></clipPath>
        </defs>
        <g data-body>
          <path d="M86 146h28v40q-14 8-28 0z" fill="${c.skinD}" ${O}/>
          ${topSvg(c, F, O)}
        </g>
        <g data-hand transform="translate(0 120)"><g transform="translate(164 240) scale(1.3) translate(-164 -240)">
          <rect x="150" y="206" width="28" height="70" rx="12" fill="${F('top')}" ${O}/>
          <g fill="${F('skin')}" ${O}>
            <rect x="148" y="160" width="9" height="26" rx="4.5"/><rect x="157" y="154" width="9" height="30" rx="4.5"/><rect x="166" y="156" width="9" height="28" rx="4.5"/><rect x="175" y="162" width="8" height="24" rx="4"/>
            <rect x="148" y="176" width="34" height="34" rx="13"/><rect x="138" y="182" width="16" height="9" rx="4.5" transform="rotate(-30 146 186)"/>
          </g>
        </g></g>
        <g data-head>
          <g data-hairback>${hair.back}</g>
          <g data-ear="l"><ellipse cx="50" cy="108" rx="9" ry="13" fill="${F('skin')}" ${O}/><path d="M51 101q-5 7 0 14" fill="none" stroke="${c.skinD}" stroke-width="2.5"/></g>
          <g data-ear="r"><ellipse cx="150" cy="108" rx="9" ry="13" fill="${F('skin')}" ${O}/><path d="M149 101q5 7 0 14" fill="none" stroke="${c.skinD}" stroke-width="2.5"/></g>
          <ellipse cx="100" cy="102" rx="50" ry="56" fill="${F('skin')}" ${O}/>
          ${flat ? '' : `<ellipse cx="100" cy="150" rx="30" ry="6" fill="${c.skinD}" opacity=".25"/>`}
          <g data-face>
            <g data-blush><ellipse cx="74" cy="128" rx="9" ry="5.5" fill="#ff7b6b"/><ellipse cx="126" cy="128" rx="9" ry="5.5" fill="#ff7b6b"/></g>
            ${eye(80, 'l')}${eye(120, 'r')}
            ${brow(80, 'l')}${brow(120, 'r')}
            <path d="M98 112q-3 10 2 13q4 1 7-2" fill="none" stroke="${c.skinD}" stroke-width="3" stroke-linecap="round"/>
            ${flat ? '' : '<ellipse cx="98" cy="115" rx="2.2" ry="4" fill="#fff" opacity=".28"/>'}
            <g data-mouth transform="translate(100 139)">
              <path data-mfill fill="#3a0f12"/>
              <g clip-path="url(#${id}-m)"><rect data-teeth x="-30" width="60" fill="#fff"/><ellipse data-tongue rx="10" ry="6" fill="#e2727c"/></g>
              <path data-mline fill="none" stroke="${flat ? '#111' : c.lip}" stroke-width="${flat ? 2.6 : 1.8}" stroke-linejoin="round"/>
            </g>
          </g>
          <g data-hairfront>${hair.front}</g>
          ${c.acc === 'phones' ? `<g data-phones><path d="M46 100q0-70 54-70t54 70" fill="none" stroke="#1c1c1c" stroke-width="9" stroke-linecap="round"/><path d="M46 100q0-70 54-70t54 70" fill="none" stroke="#ccff00" stroke-width="2.5" stroke-dasharray="40 200" stroke-dashoffset="-70" stroke-linecap="round"/></g>
            <g data-cup="l"><rect x="34" y="88" width="22" height="38" rx="10" fill="#1c1c1c" ${O}/><rect x="38" y="94" width="5" height="26" rx="2.5" fill="#ccff00"/></g>
            <g data-cup="r"><rect x="144" y="88" width="22" height="38" rx="10" fill="#1c1c1c" ${O}/><rect x="157" y="94" width="5" height="26" rx="2.5" fill="#ccff00"/></g>` : ''}
          <ellipse data-rim cx="100" cy="102" rx="49" ry="55" fill="none" stroke="#ffd59a" stroke-width="2.5" clip-path="url(#${id}-rim)" opacity="${this.style === 'cine' ? 0.6 : 0}"/>
        </g>`;
      this.el = svg;
      const q = (s) => svg.querySelector(s);
      this.r = {
        head: q('[data-head]'), body: q('[data-body]'), face: q('[data-face]'), hand: q('[data-hand]'),
        hb: q('[data-hairback]'), hf: q('[data-hairfront]'), earL: q('[data-ear=l]'), earR: q('[data-ear=r]'),
        phones: q('[data-phones]'), cupL: q('[data-cup=l]'), cupR: q('[data-cup=r]'), blush: q('[data-blush]'),
        eyes: [q('[data-eye=l]'), q('[data-eye=r]')], brows: [q('[data-brow=l]'), q('[data-brow=r]')],
        mfill: q('[data-mfill]'), mclip: q('[data-mclip]'), mline: q('[data-mline]'), teeth: q('[data-teeth]'), tongue: q('[data-tongue]'),
      };
      this.r.eyeParts = this.r.eyes.map((e) => ({ g: e, sclera: e.querySelector('[data-sclera]'), iris: e.querySelector('[data-iris]'), lid: e.querySelector('[data-lid]'), laugh: e.querySelector('[data-laugh]'), x: Number(e.getAttribute('transform').match(/\d+/)[0]) }));
      this.render(0);
    }
    setState(s) { if (s !== this.state) { this.state = s; this.stateT = 0; } }
    /** Parler : `tl` vient de NS.timeLine, `clock` rend le temps écoulé dans la réplique. */
    say(tl, clock) { this.speech = { tl, clock }; }
    hush() { this.speech = null; }
    targets(t) {
      const s = this.state;
      const T = { open: 0, round: 0, smile: 0.25, browY: 0, browT: 0, browD: 0, lids: 1, wide: 1, laugh: 0, yaw: this.look.yaw, tilt: 0, bob: 0, gx: this.look.x, gy: this.look.y, shrug: 0, hand: 0, wave: 0, blush: 0.3 };
      const st = this.stateT;
      if (s === 'listen') { T.smile = 0.4; T.tilt = 4 * Math.sign(this.look.yaw || 1); T.bob = Math.max(0, Math.sin(st * 2.4)) * -1.6; }
      if (s === 'happy') { T.smile = 1; T.open = 0.32; T.browY = -4; T.lids = 0.85; T.blush = 0.7; T.bob = -Math.abs(Math.sin(st * 7)) * 5 * Math.exp(-st * 1.5); }
      if (s === 'cheer') { T.smile = 1; T.open = 0.5; T.browY = -5; T.hand = 1; T.wave = Math.sin(st * 9) * 10; T.blush = 0.7; T.bob = -Math.abs(Math.sin(st * 6)) * 6; }
      if (s === 'laugh') { T.smile = 1; T.open = 0.5 + 0.2 * Math.sin(st * 20); T.laugh = 1; T.browY = -4; T.bob = Math.sin(st * 20) * 1.4; T.shrug = 2 + Math.sin(st * 20) * 1.5; T.tilt = -5; T.blush = 0.8; }
      if (s === 'oops') { T.smile = -0.15; T.open = 0.42; T.round = 0.85; T.browY = -7; T.browT = 4; T.wide = 1.14; T.lids = 1.05; T.shrug = 3; }
      if (s === 'think') { T.smile = 0.05; T.browD = -5; T.gx = 0.6; T.gy = -0.7; T.tilt = -3; }
      if (s === 'wave') { T.smile = 0.9; T.hand = 1; T.wave = Math.sin(st * 8) * 16; T.browY = -3; T.blush = 0.6; }
      if (s === 'sleepy') { T.smile = 0.45; T.lids = 0.45; T.tilt = -6; T.bob = Math.sin(st * 1.3) * 1.5; }
      if (s === 'shrug') { T.shrug = 7 * Math.exp(-st * 1.2); T.browY = -5; T.browT = 3; T.smile = 0.3; T.tilt = 5; }
      if (s === 'proud') { T.smile = 0.85; T.browY = -2; T.lids = 0.8; T.tilt = 3; T.blush = 0.55; }
      // parole
      let speaking = false;
      if (this.speech) {
        const ct = this.speech.clock();
        if (ct >= 0 && ct <= this.speech.tl.total + 0.05) {
          const [o, r] = NS.mouthAt(this.speech.tl, ct);
          T.open = Math.max(T.open * 0.4, o);
          T.round = r;
          speaking = o > 0.02;
          T.tilt += Math.sin(t * 2.1) * 2.2;
          T.bob += Math.sin(t * 4.7) * 0.9;
          const wi = NS.wordAt(this.speech.tl, ct);
          const w = this.speech.tl.words[wi];
          if (w && (w.w.length > 6 || /[!?]$/.test(w.w))) T.browY -= 3;
          T.smile = Math.min(T.smile, 0.35);
        }
      }
      if (this.ext) { const [o, r] = this.ext(); T.open = o; T.round = r; T.smile = 0.2; }
      // micro-mouvements de repos
      T.tilt += Math.sin(t * 0.7 + this.key.length) * 1.2;
      T.gx += Math.sin(t * 0.43 + this.key.length) * 0.12;
      return { T, speaking };
    }
    update(t, dt) {
      this.stateT += dt;
      const { T } = this.targets(t);
      const k = 1 - Math.exp(-dt * 16);
      const kslow = 1 - Math.exp(-dt * 7);
      for (const key in T) {
        const fast = key === 'open' || key === 'round';
        this.p[key] = lerp(this.p[key], T[key], fast ? 1 - Math.exp(-dt * 28) : key === 'hand' || key === 'yaw' ? kslow : k);
      }
      // clignement
      this.blinkAt -= dt;
      let blink = 0;
      if (this.blinkAt < 0) { blink = clamp(1 - Math.abs(this.blinkAt + 0.07) / 0.07, 0, 1); if (this.blinkAt < -0.14) this.blinkAt = 2.2 + Math.random() * 3.5; }
      this.render(t, blink);
    }
    render(t, blink = 0) {
      const p = this.p, r = this.r;
      const breath = Math.sin(t * 1.9) * 0.008;
      r.body.setAttribute('transform', `translate(0 ${(-p.shrug).toFixed(2)}) translate(100 244) scale(1 ${(1 + breath).toFixed(4)}) translate(-100 -244)`);
      r.head.setAttribute('transform', `translate(0 ${(p.bob - p.shrug * 0.6).toFixed(2)}) rotate(${p.tilt.toFixed(2)} 100 160)`);
      const fx = p.yaw * 10;
      r.face.setAttribute('transform', `translate(${fx.toFixed(2)} ${(p.gy * 1.2).toFixed(2)})`);
      r.hf.setAttribute('transform', `translate(${(p.yaw * 3.5).toFixed(2)} 0)`);
      r.hb.setAttribute('transform', `translate(${(-p.yaw * 3).toFixed(2)} 0)`);
      const eL = p.yaw > 0 ? p.yaw * 3 : p.yaw * 9, eR = p.yaw > 0 ? p.yaw * 9 : p.yaw * 3;
      r.earL.setAttribute('transform', `translate(${eL.toFixed(2)} 0)`);
      r.earR.setAttribute('transform', `translate(${eR.toFixed(2)} 0)`);
      if (r.cupL) { r.cupL.setAttribute('transform', `translate(${eL.toFixed(2)} 0)`); r.cupR.setAttribute('transform', `translate(${eR.toFixed(2)} 0)`); r.phones.setAttribute('transform', `translate(${(p.yaw * 2).toFixed(2)} 0)`); }
      r.blush.setAttribute('opacity', p.blush.toFixed(2));
      const lid = clamp(1 - Math.max(blink, 1 - p.lids), 0, 1);
      r.eyeParts.forEach((e, i) => {
        const side = i ? 1 : -1;
        e.g.setAttribute('transform', `translate(${e.x} 104) scale(${p.wide.toFixed(3)})`);
        e.iris.setAttribute('transform', `translate(${(p.gx * 3.4).toFixed(2)} ${(p.gy * 2.6).toFixed(2)})`);
        e.lid.setAttribute('height', ((1 - lid) * 27).toFixed(2));
        e.sclera.setAttribute('opacity', (1 - p.laugh).toFixed(2));
        e.laugh.setAttribute('opacity', p.laugh.toFixed(2));
        const by = p.browY + (i ? 0 : p.browD);
        r.brows[i].setAttribute('transform', `translate(0 ${(86 + by).toFixed(2)}) rotate(${(p.browT * -side).toFixed(2)} ${e.x} 0)`);
      });
      // bouche : ouverture et arrondi
      const o = clamp(p.open, 0, 1), rd = clamp(p.round, 0, 1), sm = p.smile;
      const w = 15 * (1 - 0.4 * rd) + 4 * Math.max(0, sm);
      const h = 1.4 + o * 17 * (1 - 0.12 * rd);
      const lift = sm * 4;
      const yu = -h * 0.42 - lift * 0.3;
      const yl = h * 1.12 + Math.max(0, sm) * 5 * (1 - o * 0.5) - lift * 0.2;
      const d = `M${(-w).toFixed(2)} ${(-lift).toFixed(2)}Q0 ${yu.toFixed(2)} ${w.toFixed(2)} ${(-lift).toFixed(2)}Q0 ${yl.toFixed(2)} ${(-w).toFixed(2)} ${(-lift).toFixed(2)}Z`;
      r.mfill.setAttribute('d', d);
      r.mclip.setAttribute('d', d);
      r.mline.setAttribute('d', d);
      r.teeth.setAttribute('y', (yu - 3).toFixed(2));
      r.teeth.setAttribute('height', Math.max(0, 3 + h * 0.42 * (1 - rd)).toFixed(2));
      r.tongue.setAttribute('cy', (yl * 0.62).toFixed(2));
      r.tongue.setAttribute('rx', (w * 0.55).toFixed(2));
      r.hand.setAttribute('transform', `translate(0 ${((1 - p.hand) * 120).toFixed(2)}) rotate(${p.wave.toFixed(2)} 164 240)`);
    }
  }
  NS.Char = Char;
  NS.styleOf = (dir) => (dir === 'A' ? 'flat' : dir === 'C' ? 'cine' : 'soft');

  /* ---------- Icônes (tracés Lucide) ---------- */
  const IC = {
    play: '<path d="M6 3l14 9-14 9z"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
    replay: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    max: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
    min: '<path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3"/>',
    mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/>',
    vol: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/>',
    cc: '<rect width="18" height="14" x="3" y="5" rx="2"/><path d="M7 15h4M15 15h2M7 11h2M13 11h4"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    snow: '<path d="M2 12h20M12 2v20M20 16l-4-4 4-4M4 8l4 4-4 4M16 4l-4 4-4-4M8 20l4-4 4 4"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    chev: '<path d="m9 18 6-6-6-6"/>',
    back: '<path d="m15 18-6-6 6-6"/>',
    star: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
    skip: '<path d="m5 4 10 8-10 8zM19 5v14"/>',
  };
  NS.icon = (n, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${IC[n]}</svg>`;
})();
