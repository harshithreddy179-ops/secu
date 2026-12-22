// The hero: a working pin-tumbler lock. The viewport is the lock. Everything
// above the red line is the housing, everything below is the plug.
import { h, s, clear, clamp, reduced, say, icon } from './dom.js';
import * as sound from './sound.js';
import { sparks, JEWELS } from './motion.js';
import { tunnel } from './tunnel.js';

const NAMES = ['Linux', 'Networks', 'Web', 'Crypto', 'Systems'];
const GEM = [['#12c981', '#a6ffd9', '#05603e'], ['#2f6bff', '#b9d0ff', '#0f2c8a'], ['#ff2947', '#ffb3bc', '#8a0519'], ['#ff9a1f', '#ffe0a8', '#8f4a00'], ['#9a4dff', '#dfc6ff', '#46158f']];
const CUT = [44, 70, 30, 58, 36]; // how far each pin must rise, before scaling
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function lockHero({ copy, inside }) {
  const topSvg = s('svg', { class: 'lock-svg', 'aria-hidden': 'true' });
  const botSvg = s('svg', { class: 'lock-svg', role: 'group', 'aria-label': 'Lock pins. Use the up and down arrow keys to lift a pin to the shear line.' });
  const topHalf = h('div', { class: 'half housing' }, topSvg, h('div', { class: 'hero-copy' }, copy));
  const status = h('p', { class: 'lock-status', 'aria-live': 'polite' });
  const botHalf = h('div', { class: 'half plug' }, botSvg, status);
  const again = h('button', { type: 'button', class: 'linkish', on: { click: () => relock() } }, 'Lock it again');
  const inner = h('div', { class: 'inside-in' }, inside, again);
  const view = h('canvas', { 'aria-hidden': 'true' }), insideBox = h('div', { class: 'inside' }, view, inner), seamA = h('i', { class: 'seam' }), seamB = h('i', { class: 'seam' });
  let deep = tunnel(view, reduced());
  const stick = h('div', { class: 'hero-stick' }, insideBox, botHalf, topHalf);
  const root = h('section', { class: 'hero', 'aria-label': 'Introduction' }, stick);

  let W = 0, H = 0, k = 1, shear = 0, gap = 100, pw = 40, xs = [], A = 0, R = 0, blade = 0, tipOff = 0;
  let pins = [], keyG, pickG, raf = 0, last = 0, visible = true, openM = 0, wantOpen = false, keyM = 0, wantKey = false, pick = null, dead = false, prevOpen = 0;
  const still = reduced();
  const st = CUT.map((c, i) => ({ c, kl: 84 + i * 12, kv: 0, dl: 84 + i * 12, dv: 0, set: false, dwell: 0, arrow: 0 }));

  const pinPath = (w, len, tip) => `M${-w / 2} 0H${w / 2}V${len - tip}L${w * 0.14} ${len}H${-w * 0.14}L${-w / 2} ${len - tip}Z`;

  function lift(u) { // blade height at distance u back from the key's tip
    if (u <= 0) return 0;
    let v = R;
    xs.forEach((x, i) => { v = Math.min(v, st[i].c * k + Math.max(0, Math.abs(u - (tipOff + xs[4] - x)) - pw * 0.24) * 1.15); });
    return Math.min(v, u * 1.25);
  }

  function layout() {
    W = stick.clientWidth; H = stick.clientHeight;
    if (!W || !H) return;
    const wide = W >= 860;
    k = wide ? clamp(H / 860, 0.72, 1.25) : clamp(H / 1080, 0.56, 0.86);
    shear = Math.round(H * (wide ? 0.615 : 0.655));
    gap = wide ? clamp(W * 0.082, 70, 140) : (W - 76) / 4.1;
    pw = gap * (wide ? 0.46 : 0.5);
    const right = wide ? W - Math.max(70, (W - 1360) / 2 + 40) : W - 42;
    xs = NAMES.map((_, i) => right - (4 - i) * gap);
    A = 150 * k; R = 86 * k; tipOff = gap * 0.75; blade = tipOff + 4 * gap + gap * 0.95;
    topHalf.append(seamA); botHalf.append(seamB);
    topHalf.style.height = shear + 'px'; botHalf.style.top = shear + 'px';
    draw();
  }

  function draw() {
    const tip = shear + A, top = shear - 232 * k, dLen = 72 * k, kwTop = tip - R - 8 * k, kwBot = tip + 40 * k;
    for (const g of [topSvg, botSvg]) { g.setAttribute('viewBox', `0 0 ${W} ${H}`); g.setAttribute('width', W); g.setAttribute('height', H); clear(g); }
    const grad = (id, stops, vert) => s('linearGradient', { id, x1: 0, y1: 0, x2: vert ? 0 : 1, y2: vert ? 1 : 0 }, stops.map(([o, c]) => s('stop', { offset: o, 'stop-color': c })));
    const defs = p => s('defs', {}, grad(p + 'steel', [[0, '#fffafb'], [0.28, '#e9d9de'], [0.5, '#fff'], [0.78, '#b79fa9'], [1, '#e6d6dc']]), grad(p + 'key', [[0, '#fff'], [0.45, '#e8d9de'], [0.55, '#bda6af'], [1, '#f3e8eb']], true), GEM.map((c, i) => grad(p + 'gem' + i, [[0, c[1]], [0.3, c[0]], [0.62, c[0]], [1, c[2]]])), GEM.map((c, i) => s('radialGradient', { id: p + 'glow' + i }, s('stop', { offset: 0, 'stop-color': c[0], 'stop-opacity': 0.85 }), s('stop', { offset: 1, 'stop-color': c[0], 'stop-opacity': 0 }))));
    topSvg.append(defs('a')); botSvg.append(defs('b'));
    botSvg.style.top = -shear + 'px';
    // housing: drilled chambers with engraved labels
    xs.forEach((x, i) => {
      topSvg.append(s('rect', { x: x - pw / 2 - 3, y: top, width: pw + 6, height: shear - top, fill: 'var(--ink)' }));
      topSvg.append(s('text', { x, y: top - 14 * Math.max(k, 0.8), 'text-anchor': 'middle', class: 'pin-label' }, NAMES[i]));
    });
    // plug: chambers run down into the keyway
    xs.forEach(x => botSvg.append(s('rect', { x: x - pw / 2 - 3, y: shear, width: pw + 6, height: kwTop - shear + 2, fill: 'var(--ink)' })));
    botSvg.append(s('rect', { x: -10, y: kwTop, width: W + 20, height: kwBot - kwTop, fill: 'var(--ink)' }));

    // the key
    const pts = [];
    for (let u = 0; u <= blade; u += 3) pts.push(`${(-u).toFixed(1)} ${(tip - lift(u)).toFixed(1)}`);
    const r = 92 * k, cy = tip + 34 * k - 60 * k, bx = -blade - r * 0.92;
    keyG = s('g', { class: 'key' },
      s('path', { d: `M${pts.join('L')}L${-blade} ${tip + 34 * k}L-14 ${tip + 34 * k}L0 ${tip}Z`, fill: 'url(#bkey)' }),
      s('path', { d: `M${-blade} ${tip + 12 * k}H${-gap * 0.5}`, stroke: 'var(--ink)', 'stroke-opacity': 0.28, 'stroke-width': 5 * k, fill: 'none', 'stroke-linecap': 'round' }),
      s('path', { 'fill-rule': 'evenodd', fill: 'url(#bkey)', d: `M${bx + r} ${cy}a${r} ${r} 0 1 0 ${-2 * r} 0a${r} ${r} 0 1 0 ${2 * r} 0zM${bx - r * 0.3} ${cy}a${r * 0.2} ${r * 0.2} 0 1 0 ${-r * 0.4} 0a${r * 0.2} ${r * 0.2} 0 1 0 ${r * 0.4} 0z` }),
      s('rect', { x: -blade - 12 * k, y: cy - 58 * k, width: 20 * k, height: 122 * k, rx: 3, fill: 'url(#bsteel)' }));
    botSvg.append(keyG);

    // pins exist in both halves; each half clips the part it does not own
    pins = xs.map((x, i) => {
      const len = A - st[i].c * k, make = (svg, inter) => {
        const id = inter ? 'b' : 'a';
        const d = s('g', {}, s('rect', { x: -pw / 2, y: 0, width: pw, height: dLen, rx: 3, fill: `url(#${id}steel)` }), s('rect', { x: pw * 0.16, y: 0, width: pw * 0.2, height: dLen, fill: 'var(--ink)', 'fill-opacity': 0.13 }));
        const p = s('g', {}, s('path', { d: pinPath(pw, len, pw * 0.42), fill: `url(#${id}gem${i})` }), s('path', { d: `M${pw * 0.16} 4V${len - pw * 0.42}H${pw * 0.36}V4Z`, fill: 'var(--ink)', 'fill-opacity': 0.18 }));
        const sp = s('path', { fill: 'none', stroke: '#fff', 'stroke-width': Math.max(2, 3 * k), 'stroke-linejoin': 'round' });
        const glow = s('ellipse', { class: 'pin-glow', cx: 0, cy: shear, rx: gap * 0.95, ry: 120 * k, fill: `url(#${id}glow${i})` });
        const g = s('g', inter ? { class: 'pin', role: 'slider', tabindex: 0, 'aria-label': `${NAMES[i]} pin`, 'aria-orientation': 'vertical', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': 0, 'data-pin': i } : {},
          inter && s('rect', { class: 'pin-hit', x: -gap / 2, y: shear, width: gap, height: kwBot - shear, fill: 'transparent' }), glow, sp, d, p);
        g.setAttribute('transform', `translate(${x} 0)`);
        svg.append(g); return { g, d, p, sp };
      };
      return { a: make(topSvg), b: make(botSvg, true), len, top, dLen };
    });
    pins.forEach((p, i) => {
      p.b.g.addEventListener('keydown', e => {
        const step = { ArrowUp: 4, ArrowRight: 4, ArrowDown: -4, ArrowLeft: -4 }[e.key];
        if (!step) return; e.preventDefault();
        if (st[i].set) return;
        const goal = st[i].c, before = st[i].arrow;
        st[i].arrow = clamp(before + step, 0, 84);
        if ((before < goal && st[i].arrow >= goal) || (before > goal && st[i].arrow <= goal)) { st[i].arrow = goal; setPin(i); }
        kick();
      });
      p.b.g.addEventListener('blur', () => { st[i].arrow = 0; kick(); });
    });
    pickG = s('path', { class: 'pick', d: `M0 0l7 5v13q0 8-9 8H-900v-9H-10q3 0 3-4z`, fill: 'var(--line)' });
    botSvg.append(pickG);
    kick();
  }

  function setPin(i) {
    if (st[i].set) return;
    st[i].set = true; sound.click(0.9 + i * 0.08); for (const x of [pins[i].a, pins[i].b]) x.g.classList.add('is-set');
    spark(xs[i], 22, [GEM[i][0], GEM[i][1], '#fff']);
    const n = st.filter(x => x.set).length;
    status.textContent = n < 5 ? `${n} of 5 pins set` : 'Open';
    if (n === 5) { setTimeout(() => { if (!dead) { wantOpen = true; sound.thunk(); kick(); } }, 420); say('All five pins are at the shear line. The lock is open.'); }
  }
  let burst = false;
  function spark(x, n, colors, line = 0) { const b = stick.getBoundingClientRect(); sparks(b.left + x, b.top + shear, { n, colors, line }); }
  function relock() {
    wantOpen = false; wantKey = false; keyM = 0; if (still) openM = 0;
    st.forEach(x => { x.set = false; x.arrow = 0; x.kl = 84; x.dl = 84; });
    pins.forEach(p => { p.a.g.classList.remove('is-set'); p.b.g.classList.remove('is-set'); }); burst = false;
    status.textContent = '';
    scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); kick();
  }

  let glide = 0;
  function useKey() {
    if (still) { wantKey = true; wantOpen = true; kick(); return; }
    const from = scrollY, to = root.offsetTop + root.offsetHeight - innerHeight, t0 = performance.now(), id = ++glide;
    const stop = () => { glide++; };
    addEventListener('wheel', stop, { once: true, passive: true }); addEventListener('touchstart', stop, { once: true, passive: true });
    (function go(t) {
      if (id !== glide || dead) return;
      const q = clamp((t - t0) / 2900, 0, 1);
      scrollTo(0, from + (to - from) * (q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2));
      if (q < 1) requestAnimationFrame(go);
    })(t0);
  }

  function frame(t) {
    raf = 0; if (dead || !pins.length) return;
    const dt = Math.min(0.032, (t - last) / 1000 || 0.016); last = t;
    const span = root.offsetHeight - H, p = still || span <= 0 ? 0 : clamp((scrollY - root.offsetTop) / span, 0, 1);
    if (still) { keyM = wantKey ? 1 : 0; openM = wantOpen ? 1 : 0; }
    else openM += ((wantOpen ? 1 : 0) - openM) * Math.min(1, dt * 4.5);
    const inT = Math.max(ease(clamp(p / 0.5, 0, 1)), keyM), open = Math.max(ease(clamp((p - 0.56) / 0.44, 0, 1)), openM);
    const x0 = xs[0] - gap * 0.8, keyX = x0 + (xs[4] + tipOff - x0) * inT;
    keyG.setAttribute('transform', `translate(${keyX.toFixed(1)} 0)`);
    let busy = Math.abs((wantOpen ? 1 : 0) - openM) > 0.002;

    st.forEach((q, i) => {
      const goal = q.c, keyLift = lift(keyX - xs[i]) / k;
      let push = Math.max(keyLift, q.arrow);
      if (pick && inT < 0.02 && Math.abs(pick.x - xs[i]) < pw * 0.62) push = Math.max(push, clamp((shear + A - pick.y) / k, 0, 84));
      // key pin: carried by whatever is under it, otherwise falls on its spring
      q.kv -= 2600 * dt; q.kl += q.kv * dt;
      if (q.kl < push) { const hit = q.kv < -260 && push === 0; q.kl = push; q.kv = hit ? -q.kv * 0.34 : 0; }
      if (q.set) { q.dl += (goal - q.dl) * Math.min(1, dt * 30); q.dv = 0; }
      else { q.dv -= 3000 * dt; q.dl += q.dv * dt; if (q.dl < q.kl) { q.dl = q.kl; q.dv = Math.max(q.dv, q.kv); } }
      if (!q.set && push > 0 && keyLift === 0) {
        q.dwell = Math.abs(q.kl - goal) < 5 ? q.dwell + dt : 0;
        if (q.dwell > 0.07) setPin(i);
      }
      if (Math.abs(q.kv) > 60 || q.kl > push + 0.3 || push > 0 && !q.set || q.dl > q.kl + 0.4 && !q.set) busy = true;
      const P = pins[i], ky = shear + A - P.len - q.kl * k, dy = shear + A - P.len - q.dl * k - P.dLen;
      let zig = `M0 ${P.top}`; const n = 8, len = dy - P.top;
      for (let j = 0; j <= n; j++) zig += `L${j % 2 ? pw * 0.34 : -pw * 0.34} ${(P.top + 3 + (len - 5) * j / n).toFixed(1)}`;
      for (const half of [P.a, P.b]) {
        half.d.setAttribute('transform', `translate(0 ${dy.toFixed(1)})`); half.p.setAttribute('transform', `translate(0 ${ky.toFixed(1)})`); half.sp.setAttribute('d', zig);
      }
      const v = Math.round(q.set ? 100 : clamp(q.kl / goal, 0, 1.6) * 60);
      if (P.v !== v && (P.b.g === document.activeElement || q.set !== P.s)) { P.v = v; P.s = q.set; P.b.g.setAttribute('aria-valuenow', Math.min(100, v)); P.b.g.setAttribute('aria-valuetext', q.set ? 'Set at the shear line' : q.kl > goal + 5 ? 'Too high' : 'Below the line'); }
    });
    const showPick = pick && inT < 0.02 && open < 0.05;
    pickG.style.opacity = showPick ? 1 : 0;
    if (showPick) pickG.setAttribute('transform', `translate(${pick.x} ${Math.max(pick.y, shear + A - R)})`);

    const g = open * (Math.max(shear, H - shear) + 30);
    topHalf.style.transform = `translate3d(0,${-g}px,0)`; botHalf.style.transform = `translate3d(0,${g}px,0)`;
    inner.style.transform = still ? '' : `scale(${0.86 + 0.14 * open})`; inner.style.opacity = clamp(open * 1.6 - 0.2, 0, 1);
    if ((open > 0.6) !== (prevOpen > 0.6) || !insideBox.dataset.init) { insideBox.dataset.init = 1; insideBox.inert = open <= 0.6; topHalf.inert = botHalf.inert = open > 0.6; }
    if (prevOpen < 0.02 && open >= 0.02 && !wantOpen) sound.thunk();
    prevOpen = open; deep?.open(open);
    const nSet = st.filter(x => x.set).length, heat = Math.max(nSet / 5, inT > 0.97 ? 1 : 0) * 0.55 + Math.sin(Math.min(1, open * 3) * Math.PI) * 0.9;
    seamA.style.setProperty('--glow', heat.toFixed(3)); seamB.style.setProperty('--glow', heat.toFixed(3));
    if (open > 0.03 && !burst) { burst = true; spark(W / 2, 190, JEWELS, W); } if (open < 0.01) burst = false;
    document.documentElement.classList.toggle('lock-open', open > 0.55);
    if (busy && visible) kick();
  }
  function kick() { if (!raf && !dead) raf = requestAnimationFrame(frame); }

  // Hover with a mouse picks the lock. Touch drags a pin.
  let dragging = false;
  const move = e => { const b = botSvg.getBoundingClientRect(); pick = { x: e.clientX - b.left, y: e.clientY - b.top }; kick(); };
  botSvg.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && e.target.closest('.pin')) { dragging = true; botSvg.setPointerCapture(e.pointerId); move(e); } });
  botSvg.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || dragging) move(e); });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) botSvg.addEventListener(n, () => { dragging = false; pick = null; kick(); });

  stick.addEventListener('pointermove', e => { const b = stick.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; stick.style.setProperty('--lx', x + 'px'); stick.style.setProperty('--ly', y + 'px'); deep?.aim(x / b.width * 2 - 1, 1 - y / b.height * 2); }, { passive: true });
  const ro = new ResizeObserver(layout); ro.observe(stick);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { kick(); deep?.wake(); } else deep?.pause(); }); io.observe(root);
  addEventListener('scroll', kick, { passive: true });
  if (still) root.classList.add('still');
  const soundBtn = h('button', { type: 'button', class: 'sound', 'aria-pressed': 'false', on: { click: e => { const on = sound.toggle(); e.currentTarget.setAttribute('aria-pressed', on); clear(e.currentTarget, icon(on ? 'sound' : 'mute'), on ? 'Sound on' : 'Sound off'); } } }, icon('mute'), 'Sound off');
  botHalf.append(soundBtn);
  return { root, useKey, destroy() { dead = true; deep?.destroy(); cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener('scroll', kick); document.documentElement.classList.remove('lock-open'); } };
}

// The small lock used as a progress meter: one pin per step.
export function pinRow(total, isSet, cls = '') {
  const w = 14, n = total;
  const svg = s('svg', { class: 'pinrow ' + cls, viewBox: `0 0 ${n * w} 34`, width: n * w, height: 34, 'aria-hidden': 'true' });
  for (let i = 0; i < n; i++) {
    const on = isSet(i), L = 9 + ((i * 7) % 4) * 2;
    const g = s('g', { class: on ? 'on' : '' }, s('rect', { class: 'pr-d', x: i * w + 3, y: 5, width: 8, height: 11 }), s('path', { class: 'pr-k', d: `M${i * w + 3} 18h8v${L - 4}l-2.500 4h-3l-2.500-4z` }));
    svg.append(g);
  }
  svg.append(s('rect', { class: 'pr-l', x: 0, y: 16.4, width: n * w, height: 1.2 }));
  return svg;
}
