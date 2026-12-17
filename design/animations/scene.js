/* Planches « appli vivante » : la série en format vidéo.
   Décor en couches (parallaxe), caméra, personnages qui parlent, sous-titres karaoké,
   moment « À toi » avec « J'ai entendu… ». Réutilisable : une scène = un décor + une distribution + des répliques. */
(() => {
  'use strict';
  const { CAST } = NS;

  /* ---------- Les scènes (répliques tirées de content/series/s1) ---------- */
  NS.SCENES = {
    cafe: {
      ep: 'Épisode 2 · Le café',
      day: 'Jour 2',
      decor: 'cafe',
      cast: { toi: { x: 80, y: 86, s: 1.95, yaw: 0.45 }, sam: { x: 540, y: 128, s: 1.75, yaw: -0.45 } },
      lines: [
        { who: 'sam', en: 'Good morning! Can I help you?', fr: 'Bonjour ! Je peux vous aider ?', gesture: 'wave' },
        { who: 'toi', en: "Good morning. Yes, I'd like a coffee, please.", fr: 'Bonjour. Oui, je voudrais un café, s\'il vous plaît.',
          practice: { heard: "Good morning. Yes, I'd like a coffee, police.",
            react: { who: 'sam', en: 'Police? Ha! I think you mean please.', fr: 'La police ? Ha ! Tu veux dire « please », je crois.' },
            ok: { who: 'sam', en: 'Perfect! You sound like a local.', fr: 'Parfait ! On dirait quelqu\'un d\'ici.' } } },
        { who: 'sam', en: 'Of course. Small or large?', fr: 'Bien sûr. Petit ou grand ?', gesture: 'shrug' },
        { who: 'toi', en: 'Hmm… let me see. Large, please.', fr: 'Hmm… voyons. Un grand, s\'il vous plaît.', mood: 'think' },
        { who: 'sam', en: 'Anything else?', fr: 'Autre chose ?' },
        { who: 'toi', en: 'Not yet… How much is it?', fr: 'Pas encore… C\'est combien ?' },
        { who: 'sam', en: 'Three fifty. Here you go.', fr: 'Trois cinquante. Tenez.', mood: 'proud' },
      ],
    },
    rue: {
      ep: 'Épisode 6 · Le sac perdu',
      day: 'Jour 6',
      decor: 'rue',
      cast: { toi: { x: 80, y: 86, s: 1.95, yaw: 0.45 }, jade: { x: 520, y: 100, s: 1.85, yaw: -0.45 } },
      lines: [
        { who: 'toi', en: 'Oh no, my bag! My passport is in it!', fr: 'Oh non, mon sac ! Mon passeport est dedans !', mood: 'oops' },
        { who: 'jade', en: 'Okay, calm down. What happened?', fr: 'Bon, calme-toi. Qu\'est-ce qui s\'est passé ?' },
        { who: 'toi', en: "I don't know! It was here. I need your help.", fr: 'Je ne sais pas ! Il était là. J\'ai besoin de ton aide.', gesture: 'shrug' },
        { who: 'jade', en: "Don't worry, we'll find it. Hurry up, come with me.", fr: 'T\'inquiète, on va le retrouver. Vite, viens avec moi.', gesture: 'wave' },
        { who: 'toi', en: 'Wait! Look at that. A man with a blue bag!', fr: 'Attends ! Regarde ça. Un homme avec un sac bleu !',
          practice: { heard: 'Wait! Look at the cat. A man with a blue bag!',
            react: { who: 'jade', en: 'A cat? Where? Oh, you mean that!', fr: 'Un chat ? Où ça ? Ah, tu veux dire « that » !' },
            ok: { who: 'jade', en: 'Yes! I see him too. Come on!', fr: 'Oui ! Je le vois aussi. Viens !' } } },
        { who: 'jade', en: 'Are you sure?', fr: 'C\'est sûr ?', mood: 'oops' },
      ],
    },
  };

  /* ---------- Décors, 960 x 540, en trois couches ---------- */
  const PAL = {
    cafe: {
      flat: { wall: '#f6e3cc', wall2: '#f6e3cc', wain: '#c98d5e', frame: '#6a4a35', sky: '#cde9f5', city: '#9fc4d6', board: '#22302a', chalk: '#eef4ea', counter: '#a0683f', ctop: '#c08353', mach: '#2a2a2a', glow: 'rgba(255,226,160,0)', ink: '#111', tint: 0 },
      soft: { wall: '#f1dcc4', wall2: '#dcbf9f', wain: '#b98257', frame: '#6a4a35', sky: '#d8eef7', city: '#a8c8d8', board: '#1f2a24', chalk: '#e8f0e6', counter: '#8b5a3a', ctop: '#b07a50', mach: '#2b2b2b', glow: 'rgba(255,226,160,.45)', ink: 'none', tint: 0 },
      cine: { wall: '#4a362a', wall2: '#1b130e', wain: '#2c1c12', frame: '#20150e', sky: '#1c2a44', city: '#2c3d5e', board: '#0f1411', chalk: '#c9d4c6', counter: '#4b2f1e', ctop: '#6e4729', mach: '#151515', glow: 'rgba(255,196,110,.55)', ink: 'none', tint: 0.12 },
    },
    rue: {
      flat: { sky: '#34427a', sky2: '#34427a', bld: '#222a4c', bld2: '#2c3560', win: '#ffd97a', ground: '#1c2036', lamp: '#151515', cone: 'rgba(255,230,150,.16)', moon: '#f4f0dc', ink: '#111', tint: 0.08 },
      soft: { sky: '#2b3762', sky2: '#56679e', bld: '#212846', bld2: '#2d365c', win: '#ffd97a', ground: '#1b1f33', lamp: '#151515', cone: 'rgba(255,230,150,.22)', moon: '#f6f2de', ink: 'none', tint: 0.14 },
      cine: { sky: '#070a16', sky2: '#18203c', bld: '#0c1020', bld2: '#131a30', win: '#ffcf66', ground: '#0a0c16', lamp: '#0b0b0b', cone: 'rgba(255,214,130,.3)', moon: '#e9e3c8', ink: 'none', tint: 0.22 },
    },
  };

  function decor(name, style, id) {
    const P = PAL[name][style];
    const O = style === 'flat' ? `stroke="${P.ink}" stroke-width="3"` : '';
    if (name === 'cafe') {
      const cups = [0, 1, 2, 3].map((i) => `<path d="M${640 + i * 46} 262h26v14q0 10-13 10t-13-10z" fill="${['#ccff00', '#fff', '#e98f6b', '#fff'][i]}" ${O}/>`).join('');
      const bg = `
        <defs>
          <linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.wall}"/><stop offset="1" stop-color="${P.wall2}"/></linearGradient>
          <radialGradient id="${id}g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${P.glow}"/><stop offset="1" stop-color="rgba(255,220,150,0)"/></radialGradient>
          <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.sky}"/><stop offset="1" stop-color="${P.city}"/></linearGradient>
        </defs>
        <rect x="-200" y="-100" width="1360" height="740" fill="url(#${id}w)"/>
        <rect x="-200" y="400" width="1360" height="240" fill="${P.wain}"/>
        <rect x="-200" y="396" width="1360" height="8" fill="#000" opacity=".12"/>
        <g transform="translate(40 70)">
          <rect width="250" height="230" rx="12" fill="${P.frame}" ${O}/>
          <rect x="12" y="12" width="226" height="206" rx="6" fill="url(#${id}s)"/>
          <g class="drift"><ellipse cx="70" cy="56" rx="34" ry="12" fill="#fff" opacity=".7"/><ellipse cx="170" cy="40" rx="24" ry="9" fill="#fff" opacity=".55"/></g>
          <path d="M12 218v-70h30v-30h34v50h26v-80h40v90h28v-40h36v80z" fill="${P.city}" opacity=".9"/>
          <path d="M125 12v206M12 115h226" stroke="${P.frame}" stroke-width="8"/>
        </g>
        <g transform="translate(610 36)">
          <rect width="300" height="160" rx="10" fill="${P.board}" ${O}/>
          <g font-family="Space Grotesk, sans-serif" font-weight="700" fill="${P.chalk}">
            <text x="24" y="46" font-size="24">COFFEE</text><text x="276" y="46" font-size="24" text-anchor="end">2.50</text>
            <text x="24" y="86" font-size="24">LATTE</text><text x="276" y="86" font-size="24" text-anchor="end">3.50</text>
            <text x="24" y="126" font-size="24">TEA</text><text x="276" y="126" font-size="24" text-anchor="end">2.00</text>
          </g>
          <path d="M24 58h70" stroke="#ccff00" stroke-width="3" stroke-linecap="round"/>
        </g>
        <rect x="610" y="286" width="230" height="10" rx="3" fill="${P.frame}"/>${cups}
        <rect x="-200" y="372" width="1360" height="14" fill="${P.frame}" opacity=".5"/>
        <g transform="translate(860 282) scale(.8)"><rect width="110" height="122" rx="12" fill="${P.mach}" ${O}/><rect x="14" y="16" width="82" height="34" rx="6" fill="#444"/><circle cx="34" cy="33" r="6" fill="#ccff00"/><rect x="40" y="62" width="30" height="16" rx="3" fill="#888"/></g>
        <g class="swing" style="transform-origin:420px 0"><path d="M420 0v84" stroke="#222" stroke-width="3"/><path d="M392 112q0-28 28-28t28 28z" fill="#1e1e1e" ${O}/><ellipse cx="420" cy="120" rx="120" ry="80" fill="url(#${id}g)"/><circle cx="420" cy="114" r="8" fill="#ffe7a8"/></g>`;
      const fg = `
        <rect x="430" y="470" width="620" height="120" fill="${P.counter}" ${O}/>
        <rect x="420" y="458" width="640" height="18" rx="5" fill="${P.ctop}" ${O}/>
        <g transform="translate(560 420)"><path d="M0 0h40v24q0 16-20 16t-20-16z" fill="#fff" ${O}/><path d="M40 6h8q8 0 8 8t-8 8h-8" fill="none" stroke="#fff" stroke-width="5"/>
          <path class="steam" d="M12-6q-6-10 0-20t0-20" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>
          <path class="steam" style="animation-delay:1.2s" d="M26-6q-6-10 0-20t0-20" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/></g>`;
      return { bg, fg, tint: P.tint, tintC: '#1a0e06' };
    }
    // rue de nuit
    let wins = '';
    const blds = [[-120, 150, 170], [60, 210, 120], [190, 120, 150], [700, 170, 150], [840, 100, 200], [990, 200, 140]];
    blds.forEach(([x, y, w], b) => {
      for (let r = 0; r < 6; r++) for (let c = 0; c < Math.floor(w / 40); c++) {
        if ((r * 7 + c * 3 + b) % 4 === 0) continue;
        const fl = (r + c + b) % 9 === 0 ? 'class="flick"' : '';
        wins += `<rect ${fl} x="${x + 14 + c * 40}" y="${y + 20 + r * 44}" width="18" height="24" rx="2" fill="${P.win}" opacity="${0.5 + ((r + c) % 3) * 0.2}"/>`;
      }
    });
    const bg = `
      <defs>
        <linearGradient id="${id}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.sky}"/><stop offset="1" stop-color="${P.sky2}"/></linearGradient>
        <radialGradient id="${id}c" cx=".5" cy="0" r="1"><stop offset="0" stop-color="${P.cone}"/><stop offset="1" stop-color="rgba(255,230,150,0)"/></radialGradient>
      </defs>
      <rect x="-200" y="-100" width="1360" height="740" fill="url(#${id}k)"/>
      <circle cx="560" cy="90" r="34" fill="${P.moon}"/><circle cx="574" cy="82" r="30" fill="url(#${id}k)" opacity=".0"/>
      ${blds.map(([x, y, w], i) => `<rect x="${x}" y="${y}" width="${w}" height="${600 - y}" fill="${i % 2 ? P.bld2 : P.bld}" ${O}/>`).join('')}
      ${wins}
      <rect x="-200" y="440" width="1360" height="200" fill="${P.ground}"/>
      <path d="M-200 446h1360" stroke="#fff" stroke-opacity=".06" stroke-width="4"/>
      <g><rect x="476" y="150" width="8" height="300" fill="${P.lamp}"/><path d="M462 150h36l-6-22h-24z" fill="${P.lamp}"/><circle cx="480" cy="156" r="7" fill="#fff4c8"/>
        <path d="M480 156L300 560H660z" fill="url(#${id}c)"/></g>`;
    const fg = `<path d="M-60 600v-60q40-40 90-10q40-30 80 10v60z" fill="#0d1020" opacity=".9"/><path d="M820 600v-50q50-40 110-6q40-14 70 10v46z" fill="#0d1020" opacity=".9"/>`;
    return { bg, fg, tint: P.tint, tintC: '#0a1030' };
  }

  /* ---------- La scène : couches, caméra, personnages ---------- */
  let sid = 0;
  class Stage {
    constructor(host, sceneKey, dir) {
      this.host = host;
      this.key = sceneKey;
      this.dir = dir;
      this.cam = { fx: 480, fy: 270, z: 1 };
      this.shot = { fx: 480, fy: 270, z: 1 };
      this.build();
    }
    build() {
      const S = NS.SCENES[this.key];
      const style = NS.styleOf(this.dir);
      const id = 's' + ++sid;
      const d = decor(S.decor, style, id);
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 960 540');
      svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
      svg.setAttribute('aria-hidden', 'true');
      svg.innerHTML = `<g data-l="bg">${d.bg}</g><g data-l="ch"></g><g data-l="tint"><rect x="-200" y="-100" width="1360" height="740" fill="${d.tintC}" opacity="${d.tint}"/></g><g data-l="fg">${d.fg}</g>`;
      this.svg = svg;
      this.layers = { bg: svg.querySelector('[data-l=bg]'), ch: svg.querySelector('[data-l=ch]'), tint: svg.querySelector('[data-l=tint]'), fg: svg.querySelector('[data-l=fg]') };
      this.actors = {};
      const order = Object.keys(S.cast).sort((a, b) => S.cast[a].s - S.cast[b].s); // le plus loin d'abord
      for (const k of order) {
        const c = S.cast[k];
        const ch = new NS.Char(k, style);
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        ch.el.setAttribute('x', c.x);
        ch.el.setAttribute('y', c.y);
        ch.el.setAttribute('width', 200 * c.s);
        ch.el.setAttribute('height', 240 * c.s);
        g.appendChild(ch.el);
        this.layers.ch.appendChild(g);
        ch.look = { yaw: c.yaw, x: Math.sign(c.yaw) * 0.55, y: 0 };
        this.actors[k] = { ch, g, c, lean: 0, leanT: 0, cx: c.x + 100 * c.s, hy: c.y + 102 * c.s };
      }
      this.host.replaceChildren(svg);
    }
    frame(k) {
      const a = this.actors[k];
      return a ? { fx: a.cx, fy: a.hy + 16, z: 1.42 } : { fx: 480, fy: 270, z: 1 };
    }
    setShot(s) { this.shot = s; if (this.dir === 'A') this.cam = { ...s }; }
    update(t, dt) {
      const k = this.dir === 'C' ? 1 - Math.exp(-dt * 1.6) : 1 - Math.exp(-dt * 2.6);
      if (this.dir === 'A') this.cam = { ...this.shot };
      else for (const p of ['fx', 'fy', 'z']) this.cam[p] += (this.shot[p] - this.cam[p]) * k;
      const drift = this.dir === 'A' || NS.reduced ? 0 : Math.sin(t * 0.25) * 10;
      const L = (f) => {
        const s = 1 + (this.cam.z - 1) * f;
        const fx = 480 + (this.cam.fx + drift - 480) * f, fy = 270 + (this.cam.fy - 270) * f;
        return `translate(480 270) scale(${s.toFixed(4)}) translate(${(-fx).toFixed(2)} ${(-fy).toFixed(2)})`;
      };
      const par = this.dir === 'A' ? 1 : 0.4;
      this.layers.bg.setAttribute('transform', L(par));
      this.layers.ch.setAttribute('transform', L(1));
      this.layers.tint.setAttribute('transform', L(1));
      this.layers.fg.setAttribute('transform', L(this.dir === 'A' ? 1 : 1.35));
      for (const key in this.actors) {
        const a = this.actors[key];
        a.lean += (a.leanT - a.lean) * (1 - Math.exp(-dt * 6));
        const s = 1 + a.lean * 0.045;
        const by = a.c.y + 240 * a.c.s;
        a.g.setAttribute('transform', `translate(${a.cx} ${by}) scale(${s.toFixed(4)}) translate(${-a.cx} ${-by - a.lean * 6})`);
        a.ch.update(t, dt);
      }
    }
  }
  NS.Stage = Stage;

  /* ---------- Le lecteur ---------- */
  const SPEEDS = [0.75, 1, 1.25];
  const CC = [
    { k: 'en', label: 'EN' },
    { k: 'both', label: 'EN + FR' },
    { k: 'off', label: 'Aucun' },
  ];
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const norm = (w) => w.toLowerCase().replace(/[^a-z']/g, '');

  class Player {
    constructor(root, opts = {}) {
      this.root = root;
      this.o = { scene: 'cafe', mini: false, captions: true, transcript: null, autoplay: true, ...opts };
      this.speed = 1;
      this.cc = 0;
      this.playing = false;
      this.visible = true;
      this.done = new Set();
      this.dom();
      this.load(this.o.scene);
      NS.onPrefs((p) => { if (!this.o.dir && this.dir && p.dir !== this.dir) this.load(this.sceneKey, this.idx); });
      NS.whenVisible(root, (v) => { this.visible = v; });
      NS.tick((t, dt) => this.loop(t, dt));
      if (this.o.autoplay) this.play();
    }
    dom() {
      const r = this.root;
      r.classList.add('pl');
      if (this.o.mini) r.classList.add('mini');
      r.innerHTML = `
        <div class="vid">
          <div class="stage"></div>
          <div class="lbox" aria-hidden="true"><i></i><i></i></div>
          <div class="vign" aria-hidden="true"></div>
          <div class="capt" aria-live="off"><span class="who"></span><p class="en" lang="en"></p><p class="fr"></p></div>
        </div>
        ${this.o.mini ? '' : `
        <div class="bar" role="group" aria-label="Répliques"></div>
        <div class="ctl">
          <button class="ic" data-a="play" aria-label="Pause">${NS.icon('pause')}</button>
          <button class="ic" data-a="again" aria-label="Répéter cette réplique" title="Répéter cette réplique">${NS.icon('replay')}</button>
          <span class="pos"></span>
          <span class="sp"></span>
          <button class="pill" data-a="speed" aria-label="Vitesse">1×</button>
          <button class="pill" data-a="cc" aria-label="Sous-titres">${NS.icon('cc')}<span>EN</span></button>
          <button class="ic" data-a="voice" data-toggle-voice aria-label="Voix du navigateur" title="Voix du navigateur">${NS.icon('vol')}</button>
          <button class="ic" data-a="fs" aria-label="Plein écran">${NS.icon('max')}</button>
        </div>`}
        <div class="task" role="status"></div>`;
      this.el = {
        stage: r.querySelector('.stage'), capt: r.querySelector('.capt'), who: r.querySelector('.who'), en: r.querySelector('.en'), fr: r.querySelector('.fr'),
        task: r.querySelector('.task'), bar: r.querySelector('.bar'), pos: r.querySelector('.pos'), playB: r.querySelector('[data-a=play]'),
      };
      r.addEventListener('click', (e) => {
        const b = e.target.closest('[data-a],[data-seg],[data-t]');
        if (!b) return;
        if (b.dataset.seg) return this.jump(Number(b.dataset.seg));
        if (b.dataset.t) return this.taskAction(b.dataset.t);
        const a = b.dataset.a;
        NS.play('tap');
        if (a === 'play') this.playing ? this.pause() : this.play();
        if (a === 'again') this.jump(this.mode === 'line' ? this.idx : Math.max(0, this.idx));
        if (a === 'speed') { this.speed = SPEEDS[(SPEEDS.indexOf(this.speed) + 1) % SPEEDS.length]; b.textContent = String(this.speed).replace('.', ',') + '×'; }
        if (a === 'cc') { this.cc = (this.cc + 1) % CC.length; b.querySelector('span').textContent = CC[this.cc].label; this.paintCaption(true); }
        if (a === 'fs') this.fullscreen(b);
      });
      if (this.o.transcript) this.o.transcript.addEventListener('click', (e) => { const li = e.target.closest('[data-line]'); if (li) this.jump(Number(li.dataset.line)); });
    }
    load(key, at = 0) {
      this.sceneKey = key;
      this.dir = this.o.dir || NS.prefs.dir;
      this.root.dataset.dir = this.dir;
      this.S = NS.SCENES[key];
      this.stage = new Stage(this.el.stage, key, this.dir);
      this.lines = this.S.lines.map((l) => ({ ...l, tl: NS.timeLine(l.en) }));
      if (this.el.bar) {
        this.el.bar.innerHTML = this.lines.map((l, i) => `<button data-seg="${i}" style="flex:${l.tl.total.toFixed(2)}" aria-label="Réplique ${i + 1}" class="${l.practice ? 'pr' : ''}"><i></i></button>`).join('');
      }
      if (this.o.transcript) {
        this.o.transcript.innerHTML = this.lines.map((l, i) => `<li><button data-line="${i}"><b>${CAST[l.who].name}</b><span lang="en">${esc(l.en.replace('[prénom]', 'Awa'))}</span><small>${esc(l.fr)}</small>${l.practice ? '<em>À toi</em>' : ''}</button></li>`).join('');
      }
      this.jump(at, true);
    }
    /* --- lecture --- */
    play() { this.playing = true; if (this.el.playB) { this.el.playB.innerHTML = NS.icon('pause'); this.el.playB.setAttribute('aria-label', 'Pause'); } if (this.cur && this.cur.t > 0 && this.mode === 'line') this.cur.t = -0.1, this.voice(this.cur); }
    pause() { this.playing = false; NS.hush(); if (this.el.playB) { this.el.playB.innerHTML = NS.icon('play'); this.el.playB.setAttribute('aria-label', 'Lecture'); } }
    jump(i, silent) {
      NS.hush();
      this.setTask('');
      this.idx = i;
      this.mode = 'line';
      this.wait = null;
      this.startLine(this.lines[i], () => this.after(i));
      if (!silent) this.play();
    }
    startLine(line, onEnd) {
      const cur = (this.cur = { line, t: -0.25, onEnd, tl: line.tl || NS.timeLine(line.en) });
      const st = this.stage;
      for (const k in st.actors) {
        const a = st.actors[k];
        a.ch.hush();
        a.leanT = k === line.who ? 1 : 0;
        if (k === line.who) {
          a.ch.setState(line.gesture || line.mood || 'idle');
          a.ch.say(cur.tl, () => cur.t);
          a.ch.look = { yaw: a.c.yaw, x: Math.sign(a.c.yaw) * 0.55, y: 0 };
        } else {
          a.ch.setState('listen');
        }
      }
      if (!(line.who in st.actors)) st.setShot({ fx: 480, fy: 270, z: 1 });
      else {
        this.shotN = (this.shotN || 0) + 1;
        st.setShot(this.shotN % 3 === 0 ? { fx: 480, fy: 260, z: 1.12 } : st.frame(line.who));
      }
      this.paintCaption(true);
      this.voice(this.cur);
    }
    voice(cur) {
      cur.speech = false;
      const c = CAST[cur.line.who];
      const offs = [];
      let p = 0;
      cur.tl.words.forEach((w) => { offs.push(cur.line.en.indexOf(w.w, p)); p = offs[offs.length - 1] + w.w.length; });
      const ok = this.playing && NS.speak(cur.line.en, {
        pitch: c.voice.pitch, rate: this.speed,
        onboundary: (ci) => { let k = 0; offs.forEach((o, i) => { if (ci >= o) k = i; }); if (this.cur === cur) cur.t = cur.tl.words[k].t0; },
        onend: () => { cur.speechEnd = true; },
      });
      cur.speech = !!ok;
    }
    after(i) {
      const l = this.lines[i];
      if (l.practice && !this.done.has(i) && !this.o.mini) return this.task(i, 'prompt');
      this.gap(() => {
        if (i + 1 < this.lines.length) { this.idx = i + 1; this.startLine(this.lines[i + 1], () => this.after(i + 1)); }
        else this.end();
      });
    }
    gap(fn, d = 0.5) { this.cur = null; this.wait = { t: d, fn }; }
    end() {
      if (this.o.mini) { this.gap(() => this.jump(0, true), 1.2); return; }
      this.mode = 'end';
      this.stage.setShot({ fx: 480, fy: 270, z: 1 });
      for (const k in this.stage.actors) this.stage.actors[k].ch.setState(k === 'toi' ? 'happy' : 'wave');
      this.setTask(`<div class="card"><p class="k">Fin de la scène</p><p class="big">Tu as dit ${this.done.size} réplique${this.done.size > 1 ? 's' : ''} à voix haute.</p><div class="row"><button class="btn primary" data-t="restart">${NS.icon('replay')}Revoir</button></div></div>`);
      NS.play('end');
    }
    /* --- le moment « À toi » --- */
    task(i, step) {
      this.mode = 'task';
      this.tidx = i;
      this.tstep = step;
      const l = this.lines[i];
      const P = l.practice;
      const toi = this.stage.actors.toi;
      const other = Object.keys(this.stage.actors).find((k) => k !== 'toi');
      const oa = this.stage.actors[other];
      const words = (s, target) => {
        const ok = new Set(target.split(/\s+/).map(norm));
        return s.split(/\s+/).map((w) => (ok.has(norm(w)) ? esc(w) : `<mark class="bad">${esc(w)}</mark>`)).join(' ');
      };
      const target = l.en.split(/\s+/).map((w) => { const want = new Set(P.heard.split(/\s+/).map(norm)); return want.has(norm(w)) ? esc(w) : `<mark class="good">${esc(w)}</mark>`; }).join(' ');
      this.cur = null;
      this.paintCaption(true, null);
      for (const k in this.stage.actors) this.stage.actors[k].ch.hush();
      toi.ch.ext = null;
      if (step === 'prompt' || step === 'retry') {
        this.stage.setShot(this.stage.frame('toi'));
        toi.leanT = 1;
        toi.ch.setState('listen');
        toi.ch.look = { yaw: 0.12, x: 0, y: 0.1 };
        oa.ch.setState('listen');
        oa.leanT = 0;
        this.paintCaption(true, null);
        this.setTask(`<div class="card">
          <p class="k">${step === 'retry' ? 'Encore une fois' : 'À toi'}</p>
          <p class="big" lang="en">${step === 'retry' ? target : esc(l.en)}</p>
          <div class="row"><button class="mic" data-t="rec" aria-label="Parler">${NS.icon('mic')}</button><button class="btn" data-t="skip">Passer</button></div></div>`);
        if (step === 'prompt') NS.play('pop');
      }
      if (step === 'rec' || step === 'rec2') {
        NS.play('mic');
        const tl = NS.timeLine(l.en);
        const t0 = performance.now();
        toi.ch.ext = () => NS.mouthAt(tl, (performance.now() - t0) / 1000);
        toi.ch.setState('idle');
        oa.ch.setState('listen');
        this.setTask(`<div class="card"><p class="k">Je t'écoute…</p><div class="wave" aria-hidden="true">${'<i></i>'.repeat(18)}</div><div class="row"><button class="btn" data-t="stop">J'ai fini</button></div></div>`);
        this.wait = { t: Math.min(3, tl.total + 0.3), fn: () => this.task(i, step === 'rec' ? 'heard' : 'ok') };
      }
      if (step === 'heard') {
        toi.ch.ext = null;
        toi.ch.setState('oops');
        toi.ch.look = { yaw: 0.45, x: 0.55, y: 0 };
        this.setTask(`<div class="card"><p class="k">J'ai entendu</p><p class="big" lang="en">${words(P.heard, l.en)}</p></div>`);
        NS.play('wrong');
        oa.ch.setState('laugh');
        this.stage.setShot(this.stage.frame(other));
        NS.play('laugh');
        this.wait = { t: 1.1, fn: () => this.startLine({ ...P.react, mood: 'happy' }, () => this.task(i, 'retry')) };
      }
      if (step === 'ok') {
        this.done.add(i);
        toi.ch.ext = null;
        toi.ch.setState('happy');
        NS.play('right');
        setTimeout(() => NS.play('ding'), 260);
        const seg = this.el.bar && this.el.bar.children[i];
        if (seg) seg.classList.add('won');
        this.setTask(`<div class="card ok"><p class="k">${NS.icon('check')} Tous les mots compris</p><p class="big" lang="en">${esc(l.en)}</p></div>`);
        this.stage.setShot({ fx: 480, fy: 260, z: 1.12 });
        this.wait = { t: 0.9, fn: () => { this.setTask(''); this.startLine({ ...P.ok, mood: 'cheer' }, () => { this.mode = 'line'; this.after(i); }); } };
      }
    }
    taskAction(a) {
      NS.play('tap');
      const i = this.tidx;
      if (a === 'rec') this.task(i, this.tstep === 'retry' ? 'rec2' : 'rec');
      if (a === 'stop' && this.wait) this.wait.t = 0;
      if (a === 'skip') { this.setTask(''); this.mode = 'line'; this.done.add(-1 - i); this.after(i); }
      if (a === 'restart') { this.done.clear(); this.el.bar && [...this.el.bar.children].forEach((s) => s.classList.remove('won')); this.jump(0); }
    }
    setTask(html) {
      this.el.task.innerHTML = html;
      this.root.classList.toggle('tasking', !!html);
    }
    fullscreen(b) {
      const host = this.root.closest('[data-fs-host]') || this.root;
      const on = !host.classList.contains('fs');
      host.classList.toggle('fs', on);
      b.innerHTML = NS.icon(on ? 'min' : 'max');
      b.setAttribute('aria-label', on ? 'Quitter le plein écran' : 'Plein écran');
    }
    /* --- sous-titres --- */
    paintCaption(rebuild, line = this.cur && this.cur.line) {
      const e = this.el;
      const mode = this.o.captions ? CC[this.cc].k : 'off';
      e.capt.hidden = !line || mode === 'off';
      if (!line) { this.capLine = null; return; }
      if (rebuild || this.capLine !== line) {
        this.capLine = line;
        this.capWord = -2;
        e.who.textContent = CAST[line.who].name;
        e.en.innerHTML = line.en.replace('[prénom]', 'Awa').split(/\s+/).map((w) => `<span>${esc(w)}</span>`).join(' ');
        e.fr.textContent = line.fr || '';
        e.fr.hidden = mode !== 'both';
      }
    }
    loop(t, dt) {
      if (!this.visible) return;
      if (this.playing) {
        if (this.wait) { this.wait.t -= dt; if (this.wait.t <= 0) { const f = this.wait.fn; this.wait = null; f(); } }
        const c = this.cur;
        if (c) {
          c.t += dt * this.speed;
          const over = c.t >= c.tl.total && (!c.speech || c.speechEnd || c.t > c.tl.total + 2.5);
          if (over) { this.stage.actors[c.line.who] && this.stage.actors[c.line.who].ch.hush(); this.cur = null; c.onEnd(); }
        }
      }
      // gestes qui retombent après 1,4 s
      for (const k in this.stage.actors) {
        const ch = this.stage.actors[k].ch;
        if ((ch.state === 'wave' || ch.state === 'shrug') && ch.stateT > 1.4 && this.mode !== 'end') ch.setState('idle');
      }
      this.stage.update(t, dt);
      // karaoké
      const c = this.cur;
      if (c && this.capLine === c.line) {
        const wi = NS.wordAt(c.tl, c.t);
        if (wi !== this.capWord) {
          this.capWord = wi;
          [...this.el.en.children].forEach((s, i) => { s.className = i < wi ? 'said' : i === wi ? 'now' : ''; });
        }
      }
      // barre de progression
      if (this.el.bar && this.lines) {
        const segs = this.el.bar.children;
        for (let i = 0; i < segs.length; i++) {
          let f = i < this.idx ? 1 : 0;
          if (i === this.idx) f = this.mode !== 'line' || !c ? 1 : NS.clamp(c.t / c.tl.total, 0, 1);
          segs[i].firstChild.style.transform = `scaleX(${f.toFixed(3)})`;
        }
        if (this.el.pos) this.el.pos.textContent = `${this.idx + 1} / ${this.lines.length}`;
      }
      if (this.o.transcript) {
        const lis = this.o.transcript.children;
        for (let i = 0; i < lis.length; i++) lis[i].classList.toggle('on', i === this.idx);
      }
    }
  }
  NS.Player = Player;
})();
