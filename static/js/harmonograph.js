/*
 * Background harmonograph.
 * Two pairs of damped pendulums draw a decaying curve across the whole
 * viewport. When a curve has mostly died down, the next one is released
 * from the point's current position, so the motion never stops; finished
 * curves fade smoothly into the background.
 */
(() => {
  'use strict';

  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const TAU = Math.PI * 2;
  const PRESETS = [[2, 3], [3, 4], [1, 2], [3, 5], [4, 5], [2, 5]];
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
    presetIndex: -1,
    seed: 11,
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

  // Start a new curve. `start` is the [x, y] position it should begin at
  // (the previous curve's last point), so the point continues without a jump.
  function reset(start) {
    if (s.reduced) s.history = [];
    else if (s.pts.length > 60) s.history.push({ pts: s.pts, alpha: CURRENT_ALPHA });

    s.presetIndex = (s.presetIndex + 1) % PRESETS.length;
    s.seed += 1;
    const R = mulberry32(s.seed);
    const [a, b] = PRESETS[s.presetIndex];
    const origin = start || [(R() * 2 - 1) * 0.8, (R() * 2 - 1) * 0.8];
    const ax = Math.asin(Math.max(-0.95, Math.min(0.95, origin[0])));
    const ay = Math.asin(Math.max(-0.95, Math.min(0.95, origin[1])));
    const pick = (base) => (R() < 0.5 ? base : Math.PI - base);

    s.h = {
      f1: a, f2: b + (R() - 0.5) * 0.03,
      f3: b, f4: a + (R() - 0.5) * 0.03,
      p1: pick(ax), p2: pick(ax), p3: pick(ay), p4: pick(ay),
      d: 0.014 + R() * 0.008,
    };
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
