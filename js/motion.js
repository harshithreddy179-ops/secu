// Movement shared by every page. Nothing here is needed to use the site, and
// all of it is switched off when the reader prefers reduced motion.
import { h, $$, reduced } from './dom.js';

// ---- sparks: one canvas over the page that exists only while sparks fly ----
let cv, g, parts = [], raf = 0, last = 0;
function tick(now) {
  const dt = Math.min(0.033, (now - last) / 1000 || 0.016); last = now; const k = cv.width / innerWidth;
  g.clearRect(0, 0, cv.width, cv.height); g.lineCap = 'round'; g.globalCompositeOperation = 'lighter';
  parts = parts.filter(p => (p.life -= dt) > 0);
  for (const p of parts) {
    p.vy += 1500 * dt; p.vx *= 1 - 1.4 * dt; p.vy *= 1 - 0.7 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    g.globalAlpha = Math.min(1, p.life / p.full * 1.8); g.strokeStyle = p.c; g.lineWidth = p.w * k;
    g.beginPath(); g.moveTo(p.x * k, p.y * k); g.lineTo((p.x - p.vx * 0.035) * k, (p.y - p.vy * 0.035) * k); g.stroke();
  }
  if (parts.length) raf = requestAnimationFrame(tick); else { raf = 0; cv.remove(); }
}
export const JEWELS = ['#3fe0a0', '#6d9bff', '#ff5a6e', '#ffb648', '#b98bff'];
export function sparks(x, y, { n = 26, colors = JEWELS, spread = 1, line = 0, up = 1 } = {}) {
  if (reduced() || document.hidden) return;
  cv ||= h('canvas', { class: 'sparks', 'aria-hidden': 'true' }); g ||= cv.getContext('2d');
  if (!cv.isConnected) document.body.append(cv);
  const d = Math.min(1.5, devicePixelRatio || 1); if (cv.width !== (innerWidth * d | 0) || cv.height !== (innerHeight * d | 0)) { cv.width = innerWidth * d; cv.height = innerHeight * d; }
  for (let i = 0; i < n && parts.length < 420; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5 * spread, v = 160 + Math.random() * 620, life = 0.35 + Math.random() * 0.75;
    parts.push({ x: x + (Math.random() - 0.5) * line, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * up, life, full: life, w: 1 + Math.random() * 2.2, c: colors[Math.random() * colors.length | 0] });
  }
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
}
export function sparksAt(el, opt) { const b = el.getBoundingClientRect(); sparks(b.left + (opt?.at ?? 0.5) * b.width, b.top + b.height / 2, opt); }

// ---- the whole window locks shut, then opens. For finishing something big. ----
export function unlock(word = 'Open') {
  if (reduced()) return;
  const half = c => h('div', { class: 'ul ' + c }, h('b', {}, word));
  const box = h('div', { class: 'unlock', 'aria-hidden': 'true' }, half('ul-a'), half('ul-b'), h('i')); document.body.append(box);
  setTimeout(() => sparks(innerWidth / 2, innerHeight / 2, { n: 170, line: innerWidth }), 620);
  setTimeout(() => box.remove(), 1700);
}

// ---- things open along the shear line as they come into view ----
const seen = 'IntersectionObserver' in window ? new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); } }, { rootMargin: '0px 0px -9% 0px' }) : null;
export function reveal(root) {
  if (!seen || reduced()) return;
  for (const el of $$('.sec h2, .page-head h1, .l-head h1, .b-head h1, .lab-head h1', root)) { el.classList.add('rv-line'); seen.observe(el); }
  $$('.labcell', root).forEach(el => { const i = [...el.parentNode.children].indexOf(el); el.classList.add('rv-card'); el.style.setProperty('--d', (i % 4) * 70 + 'ms'); seen.observe(el); });
}

// ---- pointer light and tilt ----
let live;
const LIT = '.labcell, .ticket, .labcta, .demo, .btn, .opt:not(:disabled), .choice, .next, .field, .l-head, .foot';
if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  const el = e.target.closest?.(LIT);
  if (live && live !== el && !live.contains(el)) { live.style.removeProperty('--rx'); live.style.removeProperty('--ry'); }
  live = el; let n = el;
  while (n) {
    const b = n.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
    n.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); n.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    if (!reduced() && n.matches('.labcell, .ticket')) { n.style.setProperty('--rx', ((0.5 - y) * 9).toFixed(2) + 'deg'); n.style.setProperty('--ry', ((x - 0.5) * 11).toFixed(2) + 'deg'); }
    n = n.parentElement?.closest(LIT);
  }
}, { passive: true });
