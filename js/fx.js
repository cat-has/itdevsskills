/* DevSkills 200 micro-interactions: confetti, number pops, text swaps, card tilt.
   No dependencies. Everything is skipped when the user prefers reduced motion. */
(() => {
  'use strict';
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => RM.matches;

  function restart(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    el.addEventListener('animationend', () => el.classList.remove(cls), { once: true });
  }

  // Number pop: scale + fade when the value changes (never on the first paint).
  function setNum(el, v) {
    const s = String(v), first = !el.dataset.fx;
    el.dataset.fx = '1';
    if (el.textContent === s) return;
    el.textContent = s;
    if (!first && !still()) restart(el, 'fx-pop');
  }

  // Smooth text swap for sentences.
  function setText(el, t) {
    const first = !el.dataset.fx;
    el.dataset.fx = '1';
    if (el.textContent === t) return;
    el.textContent = t;
    if (!first && !still()) restart(el, 'fx-swap');
  }

  // One-shot class animation (glow, shine).
  function play(el, cls) { if (el && !still()) restart(el, cls); }

  // ---------- Confetti (small canvas particle system) ----------
  const COLORS = ['#4f46e5', '#16a34a', '#f59e0b', '#ec4899', '#0ea5e9', '#a855f7'];
  let cv = null, ctx = null, parts = [], raf = 0, last = 0, W = 0, H = 0;

  function stop() {
    cancelAnimationFrame(raf); raf = 0; parts = [];
    if (cv) { cv.remove(); cv = null; ctx = null; }
  }

  function frame(t) {
    const dt = Math.min((t - last) / 16.67, 2);
    last = t;
    ctx.clearRect(0, 0, W, H);
    let alive = 0;
    for (const p of parts) {
      p.life += dt * 16.67;
      if (p.life >= p.ttl) continue;
      alive++;
      p.vy += 0.26 * dt;
      p.vx *= Math.pow(0.985, dt);
      p.vy *= Math.pow(0.992, dt);
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      const k = p.life / p.ttl;
      ctx.globalAlpha = k > 0.65 ? 1 - (k - 0.65) / 0.35 : 1;
      ctx.fillStyle = p.color;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.size / 2.2, 0, 6.283); ctx.fill(); }
      else { ctx.scale(1, Math.cos(p.life * 0.012 + p.ph)); ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66); }
      ctx.restore();
    }
    if (alive && !document.hidden) raf = requestAnimationFrame(frame); else stop();
  }

  // opts: x, y (px, origin), count, spread (radians), power
  function confetti(opts = {}) {
    if (still()) return;
    const count = Math.min(opts.count || 80, 220);
    if (!cv) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = innerWidth; H = innerHeight;
      cv = document.createElement('canvas');
      cv.className = 'fx-confetti';
      cv.setAttribute('aria-hidden', 'true');
      cv.width = W * dpr; cv.height = H * dpr;
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      document.body.appendChild(cv);
      ctx = cv.getContext('2d');
      ctx.scale(dpr, dpr);
    }
    const x = opts.x == null ? W / 2 : opts.x;
    const y = opts.y == null ? H * 0.4 : opts.y;
    const spread = opts.spread || 1.5, power = opts.power || 1;
    for (let i = 0; i < count && parts.length < 420; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * spread;
      const sp = (5 + Math.random() * 9) * power;
      parts.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        size: 6 + Math.random() * 6, rot: Math.random() * 6.283, vr: (Math.random() - 0.5) * 0.3,
        ph: Math.random() * 6.283, round: Math.random() < 0.28,
        color: COLORS[(Math.random() * COLORS.length) | 0],
        life: 0, ttl: 1200 + Math.random() * 900
      });
    }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

  // ---------- Subtle 3D tilt (mouse/pen only, grid layout only) ----------
  function tilt(container, max) {
    max = max || 3.5;
    const fine = matchMedia('(hover: hover) and (pointer: fine)');
    let card = null, px = 0, py = 0, pending = 0;
    function reset() {
      if (!card) return;
      card.classList.remove('tilting');
      card.style.removeProperty('--rx'); card.style.removeProperty('--ry');
      card = null;
    }
    function apply() {
      pending = 0;
      if (!card) return;
      const r = card.getBoundingClientRect();
      const x = (px - r.left) / r.width - 0.5, y = (py - r.top) / r.height - 0.5;
      card.style.setProperty('--ry', (x * max * 2).toFixed(2) + 'deg');
      card.style.setProperty('--rx', (-y * max * 2).toFixed(2) + 'deg');
      card.classList.add('tilting');
    }
    container.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || still() || !fine.matches || container.classList.contains('list')) { reset(); return; }
      const c = e.target.closest('.skill');
      if (!c) { reset(); return; }
      if (card && card !== c) reset();
      card = c; px = e.clientX; py = e.clientY;
      if (!pending) pending = requestAnimationFrame(apply);
    });
    container.addEventListener('pointerleave', reset);
    container.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') reset(); });
  }

  window.FX = { setNum, setText, play, confetti, tilt, reduced: still };
})();
