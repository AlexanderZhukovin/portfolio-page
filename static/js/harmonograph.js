/*
 * Background harmonograph.
 * Two pairs of damped pendulums draw a decaying curve across the whole
 * viewport. When a curve has mostly died down, the next figure (picked at
 * random) is released from the point's current position, so the motion
 * never stops; finished curves fade smoothly into the background.
 */
(() => {
  'use strict';

  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const TAU = Math.PI * 2;
  // [kind, a, b]: the shape family and its two pendulum frequencies.
  //   cross: both axes mix frequencies a and b (a Lissajous turned 45°)
  //   liss:  x swings at a, y at b (the classic two-pendulum figure)
  //   rose:  two circular motions turning opposite ways, giving a+b petals
  //   loop:  two circular motions turning the same way, giving b-a rings
  // Frequencies stay at or below 5 so the point's speed stays similar.
  const FIGURES = [
    ['cross', 1, 2], ['cross', 2, 3], ['cross', 3, 4], ['cross', 3, 5],
    ['cross', 4, 5], ['cross', 2, 5], ['cross', 1, 4],
    ['liss', 1, 2], ['liss', 2, 3], ['liss', 3, 4],
    ['rose', 1, 2], ['rose', 1, 3], ['rose', 1, 4],
    ['rose', 2, 3], ['rose', 2, 5], ['rose', 3, 5],
    ['loop', 1, 4], ['loop', 1, 5], ['loop', 2, 5],
  ];
  const STEP = 0.02;        // parameter step per sampled point
  const SPEED = 7;          // parameter units per second
  const END_AMPLITUDE = 0.15; // start the next curve once the swing decays to this
  const MAX_DURATION = 130; // upper bound on a curve's parameter length
  const SCALE = 0.42;       // curve radius as a share of the smaller viewport side
  const FADE_RATE = 2.5;    // how fast finished curves ease to their faded alpha
  const RAMP_TIME = 1.5;    // seconds for a new curve to ease up to full speed

  const CURRENT_ALPHA = 0.28;
  const HISTORY_ALPHA = [0.07, 0.035]; // newest finished curve, then the one before

  // Colours come from the theme's CSS variables and update on theme change.
  let ink = '22, 22, 26';
  let accent = '#2B3FD6';
  function readColors() {
    const css = getComputedStyle(document.documentElement);
    ink = css.getPropertyValue('--ink-rgb').trim() || ink;
    accent = css.getPropertyValue('--accent').trim() || accent;
  }
  readColors();

  const motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  const s = {
    reduced: !!(motionQuery && motionQuery.matches),
    bag: [],       // figures not yet shown in this round, in random order
    figure: null,
    seed: (Math.random() * 4294967296) >>> 0, // new on every page load
    h: null,
    T: MAX_DURATION,
    t: 0,
    age: 0,
    pts: [],
    history: [],   // [{ pts, alpha }]
    raf: 0,
    last: 0,
  };

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function harm(t) {
    const h = s.h;
    const e = Math.exp(-h.d * t);
    return [
      0.5 * (Math.sin(h.f1 * t + h.p1) + Math.sin(h.f2 * t + h.p2)) * e,
      0.5 * (Math.sin(h.f3 * t + h.p3) + Math.sin(h.f4 * t + h.p4)) * e,
    ];
  }

  // Random order: every figure is shown once before any repeats, and a new
  // round never starts with the figure that just ended the previous one.
  function nextFigure(R) {
    if (!s.bag.length) {
      s.bag = FIGURES.slice();
      for (let i = s.bag.length - 1; i > 0; i--) {
        const j = Math.floor(R() * (i + 1));
        [s.bag[i], s.bag[j]] = [s.bag[j], s.bag[i]];
      }
      if (s.bag[s.bag.length - 1] === s.figure) s.bag.unshift(s.bag.pop());
    }
    return s.bag.pop();
  }

  // Pendulum settings for a figure whose curve starts exactly at `origin`.
  function makeFigure([kind, a, b], [ox, oy], R) {
    const sign = () => (R() < 0.5 ? 1 : -1);
    const drift = () => (R() - 0.5) * 0.03; // slight detuning makes the figure evolve
    const d = 0.014 + R() * 0.008;

    if (kind === 'rose' || kind === 'loop') {
      // Two circles of radius 0.5; at t = 0 their sum is the origin.
      const fa = sign() * a;
      const fb = Math.sign(fa) * (kind === 'rose' ? -b : b) + drift();
      const phi = Math.atan2(oy, ox);
      const spread = sign() * Math.acos(Math.min(1, Math.hypot(ox, oy)));
      const q1 = phi + spread;
      const q2 = phi - spread;
      return {
        f1: fa, f2: fb, f3: fa, f4: fb,
        p1: q1 + Math.PI / 2, p2: q2 + Math.PI / 2, p3: q1, p4: q2, d,
      };
    }

    // sin(p) must equal the start coordinate. Both p and PI - p work;
    // the choice sets which way that pendulum swings first.
    const ax = Math.asin(Math.max(-0.95, Math.min(0.95, ox)));
    const ay = Math.asin(Math.max(-0.95, Math.min(0.95, oy)));
    const phase = (base, dir) => (dir > 0 ? base : Math.PI - base);

    if (kind === 'liss') {
      const px = phase(ax, sign());
      const py = phase(ay, sign());
      const fy = b + drift();
      return { f1: a, f2: a, f3: fy, f4: fy, p1: px, p2: px, p3: py, p4: py, d };
    }

    // cross: some swing directions make x = ±y, which collapses the figure
    // into a thin diagonal line, so the last direction is chosen to avoid that.
    const d1 = sign();
    const d2 = sign();
    const d3 = sign();
    return {
      f1: a, f2: b + drift(), f3: b, f4: a + drift(),
      p1: phase(ax, d1), p2: phase(ax, d2), p3: phase(ay, d3), p4: phase(ay, -d1 * d2 * d3), d,
    };
  }

  // Start a new curve. `start` is the [x, y] position it should begin at
  // (the previous curve's last point), so the point continues without a jump.
  function reset(start) {
    if (s.reduced) s.history = [];
    else if (s.pts.length > 60) s.history.push({ pts: s.pts, alpha: CURRENT_ALPHA });

    s.seed += 1;
    const R = mulberry32(s.seed);
    s.figure = nextFigure(R);
    const origin = start || [(R() * 2 - 1) * 0.8, (R() * 2 - 1) * 0.8];
    s.h = makeFigure(s.figure, origin, R);
    // End the curve once it has decayed enough that the point would crawl.
    s.T = Math.min(MAX_DURATION, Math.log(1 / END_AMPLITUDE) / s.h.d);
    s.pts = [harm(0)];
    s.t = STEP;
    s.age = 0;

    if (s.reduced) {
      while (s.t < s.T) { s.pts.push(harm(s.t)); s.t += STEP; }
    }
  }

  function advance(dt) {
    if (dt <= 0 || s.reduced) return;

    // Ease in from the slow end of the previous curve to full speed.
    s.age += dt;
    const x = Math.min(1, s.age / RAMP_TIME);
    const ramp = END_AMPLITUDE + (1 - END_AMPLITUDE) * x * x * (3 - 2 * x);
    const target = Math.min(s.T, s.t + dt * SPEED * ramp);
    while (s.t < target) { s.pts.push(harm(s.t)); s.t += STEP; }
    if (s.t >= s.T) reset(s.pts[s.pts.length - 1]);

    // Ease finished curves toward their faded alpha; the oldest fades out completely.
    const k = 1 - Math.exp(-dt * FADE_RATE);
    const n = s.history.length;
    s.history.forEach((item, i) => {
      const goal = HISTORY_ALPHA[n - 1 - i] ?? 0;
      item.alpha += (goal - item.alpha) * k;
    });
    s.history = s.history.filter((item, i) => (HISTORY_ALPHA[n - 1 - i] ?? 0) > 0 || item.alpha > 0.003);
  }

  function strokePath(pts, cx, cy, sc) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const X = cx + pts[i][0] * sc;
      const Y = cy + pts[i][1] * sc;
      if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
    }
    ctx.stroke();
  }

  function draw(dt) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.round(w * dpr);
    const H = Math.round(h * dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    advance(dt);

    const cx = w / 2;
    const cy = h / 2;
    const sc = SCALE * Math.min(w, h);

    // Kept faint so the text in front stays readable.
    ctx.lineWidth = 0.8;
    s.history.forEach((item) => {
      ctx.strokeStyle = 'rgba(' + ink + ',' + item.alpha.toFixed(4) + ')';
      strokePath(item.pts, cx, cy, sc);
    });
    ctx.strokeStyle = 'rgba(' + ink + ',' + CURRENT_ALPHA + ')';
    strokePath(s.pts, cx, cy, sc);

    const last = s.pts[s.pts.length - 1];
    if (last) {
      const X = cx + last[0] * sc;
      const Y = cy + last[1] * sc;
      ctx.strokeStyle = 'rgba(' + ink + ',0.12)';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(X, Y); ctx.stroke();
      ctx.fillStyle = 'rgba(' + ink + ',0.35)';
      ctx.beginPath(); ctx.arc(cx, cy, 2, 0, TAU); ctx.fill();
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.6;
      ctx.beginPath(); ctx.arc(X, Y, 3.5, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function loop(ts) {
    const dt = s.last ? Math.min((ts - s.last) / 1000, 0.05) : 0;
    s.last = ts;
    draw(dt);
    s.raf = requestAnimationFrame(loop);
  }

  function start() {
    if (s.raf || s.reduced || document.hidden) return;
    s.last = 0;
    s.raf = requestAnimationFrame(loop);
  }

  function stop() {
    if (s.raf) cancelAnimationFrame(s.raf);
    s.raf = 0;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop(); else start();
  });
  window.addEventListener('resize', () => { if (!s.raf) draw(0); });
  document.addEventListener('themechange', () => {
    readColors();
    if (!s.raf) draw(0);
  });
  if (motionQuery && motionQuery.addEventListener) {
    motionQuery.addEventListener('change', (e) => {
      s.reduced = e.matches;
      stop();
      reset();
      draw(0);
      start();
    });
  }

  reset();
  draw(0);
  start();
})();
