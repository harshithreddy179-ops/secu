// The lock on the first page, and the small pin meters used everywhere else.
import { h, s, clear, clamp, reduced, say } from './dom.js';

// ---- a meter: one pin for each step, level with the line once the step is done ----
export function pinRow(total, isSet, cls = '') {
  const w = 14, svg = s('svg', { class: 'pinrow ' + cls, viewBox: `0 0 ${total * w} 34`, width: total * w, height: 34, 'aria-hidden': 'true' });
  for (let i = 0; i < total; i++) svg.append(s('g', { class: isSet(i) ? 'on' : '' }, s('rect', { class: 'pr-d', x: i * w + 3, y: 4, width: 8, height: 12 }), s('path', { class: 'pr-k', d: `M${i * w + 3} 18h8v${5 + ((i * 7) % 4) * 2}l-2.500 4h-3l-2.500-4z` })));
  svg.append(s('rect', { class: 'pr-l', x: 0, y: 16.4, width: total * w, height: 1.2 }));
  return svg;
}

// ---- the lock ----
// A key can be cut to one of ten heights under each pin. A pin is right when the joint
// between its two halves is on the shear line. The first three locks hold a pin that is
// right, which is the flaw a lock pick uses. The last one is repaired and does not.
const HEIGHTS = 10;
const LOCKS = [
  { id: 'door', name: 'Front door', cuts: [4, 7, 2, 6, 3], loose: 1 },
  { id: 'cheap', name: 'Cheap padlock', cuts: [5, 2, 7, 4], loose: 3 },
  { id: 'long', name: 'Longer key', cuts: [3, 7, 5, 2, 6, 4], loose: 1 },
  { id: 'fixed', name: 'Repaired lock', cuts: [5, 2, 7, 3, 6], loose: 1, quiet: true },
];
const num = n => n.toLocaleString('en');
const times = n => `${num(n)} lift${n === 1 ? '' : 's'}`;

export function lockBench() {
  let lock, loose, pins = [], lifts = 0, open = '', key = null; // how the lock is
  let W = 0, H = 0, line = 0, step = 12, xs = [], tip = 0, driver = 0, pw = 30, col = 60, roof = 12, parts = [], keyG, bandR; // how it is drawn
  let raf = 0, last = 0, dead = false; const held = new Map();

  const nSet = () => pins.filter(p => p.set).length;
  const tries = () => Math.ceil(HEIGHTS / loose); // each try covers `loose` of the ten heights
  const sealed = () => !!lock.quiet && !open;

  // ---- rules ----
  // Near the line a pin clicks, and rests there for a little extra travel. That click is what
  // a lock pick feels for. The repaired lock never clicks.
  function raise(p, raw) {
    const near = loose / 2, hold = Math.max(14 / step, loose), max = Math.min(HEIGHTS + 2, p.cut + roof); raw = clamp(raw, 0, max + hold);
    p.on = !lock.quiet && raw >= p.cut - near && raw - hold <= p.cut + near;
    p.h = lock.quiet || raw < p.cut - near ? Math.min(raw, max) : raw <= p.cut + hold ? p.cut : raw - hold;
    if (p.h > 0.1 && !p.counted) { p.counted = true; lifts++; }
    if (pins.every(q => Math.abs(q.h - q.cut) <= near + 0.01)) unlock('hand');
  }
  function letGo(i) {
    const p = pins[i]; p.held = p.counted = false; p.v = 0;
    if (p.on && !open) { p.set = true; p.h = p.cut; p.on = false; say(`Pin ${i + 1} stays up. ${nSet()} of ${pins.length} set.`); }
    paint(); kick();
  }
  function unlock(how) { open = how; for (const p of pins) { p.set = true; p.on = p.held = p.counted = false; p.h = p.cut; } held.clear(); say('The lock is open.'); paint(); }
  function choose(l) { lock = l; loose = l.loose; key = null; open = ''; lifts = 0; held.clear(); pins = l.cuts.map(cut => ({ cut, h: 0, v: 0, set: false, on: false, held: false, counted: false })); draw(); paint(); }
  function turnKey() {
    for (const p of pins) { p.set = p.on = p.held = false; p.v = 0; }
    open = ''; held.clear(); key = key ? null : { s: 0, t: 0 }; paint(); kick();
  }

  // ---- time ----
  function kick() { if (!raf && !dead) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(now) {
    raf = 0; if (dead) return; const dt = Math.min(0.04, (now - last) / 1000 || 0.016), still = reduced(); last = now; let busy = false;
    if (key && key.t < 1) { key.s = still ? 1 : Math.min(1, key.s + dt / 1.1); key.t = key.s < 0.5 ? 2 * key.s ** 2 : 1 - 2 * (1 - key.s) ** 2; busy = true; }
    pins.forEach((p, i) => {
      if (p.held || p.set) return; const floor = key ? edge(keyX() - xs[i]) / step : 0;
      if (p.h > floor) { p.v += 230 * dt; p.h = still ? floor : Math.max(floor, p.h - p.v * dt); } else { p.h = floor; p.v = 0; }
      if (p.h > floor) busy = true;
    });
    if (key && key.t >= 1 && !open) unlock('key'); else place();
    if (busy) kick();
  }

  // ---- drawing ----
  const svg = s('svg', { class: 'lk-svg', role: 'group', 'aria-label': 'The lock, cut open. Use the up and down arrow keys to lift a pin.' });
  const tag = h('span', { class: 'lk-tag', 'aria-hidden': 'true' }, 'Drag me'), state = h('span', { class: 'chip lk-state' });
  const plot = h('div', { class: 'lk-plot' }, svg, h('span', { class: 'chip lk-top' }, 'Housing. This half never moves.'), h('span', { class: 'chip lk-bot' }, 'Plug. The key turns this half.'), h('span', { class: 'chip lk-tip' }, 'Drag a circle up to the line'), state, tag);
  const keyX = () => { const from = xs[0] - col, to = xs.at(-1) + col * 0.55; return from + (to - from) * key.t; };

  // Height of the key's edge at a distance u back from its tip.
  function edge(u) {
    if (u <= 0) return 0; const end = xs.at(-1) + col * 0.55; let v = step * 9.4;
    xs.forEach((x, i) => { v = Math.min(v, pins[i].cut * step + Math.max(0, Math.abs(u - (end - x)) - pw * 0.2) * 1.2); });
    return Math.min(v, u * 1.1);
  }
  function draw() {
    W = plot.clientWidth; H = plot.clientHeight; if (!W || !H) return;
    const n = pins.length, wide = W > 640, left = wide ? 128 : 0;
    line = Math.round(H * 0.53); step = clamp(Math.min((line - 72) / 15, (H - line - 88) / 9), 6, 16);
    col = clamp((W - left - (wide ? 56 : 24)) / n, 40, 150); pw = clamp(col * 0.36, 20, 48);
    xs = pins.map((_, i) => left + (W - left - col * n) / 2 + col * (i + 0.5));
    tip = line + step * 9 + 26; driver = step * 7.6 + 8; roof = (line - 60 - driver) / step; const way = tip - step * 9.4 - 4;
    plot.style.setProperty('--line', line + 'px'); plot.classList.toggle('wide', wide); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); clear(svg);

    for (const x of xs) svg.append(s('path', { class: 'lk-bore', d: `M${x - pw / 2 - 4} ${way}V48H${x + pw / 2 + 4}V${way}` }));

    // The key: a blade with one cut under each pin, and a round bow with a hole in it.
    const len = xs.at(-1) - xs[0] + col * 1.3, r = 64, bow = -len - r * 0.8, pts = [];
    for (let u = 0; u <= len; u += 3) pts.push(`${(-u).toFixed(1)} ${(tip - edge(u)).toFixed(1)}`);
    keyG = s('g', { class: 'lk-key' }, s('path', { d: `M${pts.join('L')}L${-len} ${tip + 30}L-12 ${tip + 30}L0 ${tip}Z` }), s('path', { 'fill-rule': 'evenodd', d: `M${bow - r} ${tip - 10}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0zM${bow - 34} ${tip - 10}a13 13 0 1 0 26 0a13 13 0 1 0-26 0z` }), s('path', { class: 'lk-groove', d: `M${-len} ${tip + 14}H${-col * 0.4}` }));
    svg.append(keyG);

    parts = pins.map((p, i) => {
      const long = tip - line - p.cut * step, spring = s('path', { class: 'lk-spring' }), top = s('rect', { class: 'lk-driver', x: -pw / 2, width: pw, height: driver, rx: 2 });
      const low = s('path', { class: 'lk-low', d: `M${-pw / 2} 0H${pw / 2}V${long - pw * 0.42}L${pw * 0.13} ${long}H${-pw * 0.13}L${-pw / 2} ${long - pw * 0.42}Z` });
      const body = s('g', { class: 'lk-pin', 'data-pin': i, transform: `translate(${xs[i]} 0)` }, s('rect', { class: 'lk-col', x: -col / 2, y: 40, width: col, height: tip - 30 }), spring, top, low); svg.append(body); return { body, spring, top, low };
    });
    bandR = s('rect', { class: 'lk-band', x: 0, width: W }); svg.append(bandR, s('rect', { class: 'lk-line', x: 0, y: line - 1.5, width: W, height: 3 }));
    parts.forEach((q, i) => {
      q.grip = s('g', { class: 'lk-grip', role: 'slider', tabindex: 0, 'data-pin': i, 'aria-label': `Pin ${i + 1}`, 'aria-orientation': 'vertical', 'aria-valuemin': 0, 'aria-valuemax': HEIGHTS + 2 }, s('circle', { class: 'lk-hit', r: clamp(col / 2, 22, 28) }), s('circle', { class: 'lk-ring', r: 13 }), s('circle', { class: 'lk-dot', r: 7.5 })); svg.append(q.grip);
    });
    place();
  }
  // Put everything where it is now.
  function place() {
    if (!parts.length) return; const shut = sealed();
    keyG.style.display = key ? '' : 'none'; if (key) keyG.setAttribute('transform', `translate(${keyX().toFixed(1)} 0)`);
    pins.forEach((p, i) => {
      const q = parts[i], joint = line + (p.cut - p.h) * step, up = joint - driver, on = !shut && (p.set || p.on);
      q.top.setAttribute('y', up.toFixed(1)); q.top.setAttribute('height', driver + (shut ? 3 : 0)); q.low.setAttribute('transform', `translate(0 ${joint.toFixed(1)})`);
      let z = 'M0 48'; for (let j = 0; j <= 7; j++) z += `L${j % 2 ? pw * 0.3 : -pw * 0.3} ${(50 + (up - 53) * j / 7).toFixed(1)}`; q.spring.setAttribute('d', z + `L0 ${up.toFixed(1)}`);
      q.grip.setAttribute('transform', `translate(${xs[i]} ${(shut ? line + (5.5 - p.h) * step : joint).toFixed(1)})`); q.grip.classList.toggle('is-set', on);
      q.grip.setAttribute('aria-valuenow', Math.round(p.h)); q.grip.setAttribute('aria-valuetext', shut ? `Lifted ${Math.round(p.h)}. The lock gives nothing away.` : on ? 'On the line' : p.h < p.cut ? 'Below the line' : 'Above the line');
    });
    bandR.setAttribute('y', line - loose * step / 2); bandR.setAttribute('height', loose * step);
    const hint = !lifts && !key && !open; plot.classList.toggle('hint', hint); plot.classList.toggle('is-open', !!open); plot.classList.toggle('is-sealed', shut); state.textContent = open ? 'Open' : 'Shear line';
    if (hint) { tag.style.left = xs[0] - pw / 2 - 12 + 'px'; tag.style.top = line + (shut ? 5.5 : pins[0].cut) * step + 'px'; }
  }

  // ---- hands ----
  svg.addEventListener('pointerdown', e => {
    const g = e.target.closest('[data-pin]'); if (!g || key || open || e.button) return;
    if (e.pointerType !== 'mouse' && !e.target.closest('.lk-grip')) return; // a finger anywhere else scrolls the page
    const i = +g.dataset.pin, p = pins[i]; svg.setPointerCapture(e.pointerId);
    held.set(e.pointerId, { i, y: e.clientY, from: p.h }); p.held = true; p.set = false; plot.classList.add('is-held'); paint();
  });
  svg.addEventListener('pointermove', e => { const d = held.get(e.pointerId); if (!d) return; raise(pins[d.i], d.from + (d.y - e.clientY) / step); place(); });
  for (const t of ['pointerup', 'pointercancel']) svg.addEventListener(t, e => { const d = held.get(e.pointerId); held.delete(e.pointerId); if (!held.size) plot.classList.remove('is-held'); if (d) letGo(d.i); });
  svg.addEventListener('touchstart', e => { if (e.target.closest('.lk-grip') && !key && !open) e.preventDefault(); }, { passive: false });
  svg.addEventListener('keydown', e => {
    const g = e.target.closest('.lk-grip'), d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (!g || !d) return; e.preventDefault();
    const i = +g.dataset.pin, p = pins[i]; if (key || open || p.set) return; p.held = true; raise(p, Math.round(p.h) + d); if (p.on) letGo(i); else if (!open) paint();
  });
  svg.addEventListener('focusout', e => { const g = e.target.closest?.('.lk-grip'); if (!g) return; const i = +g.dataset.pin; if (pins[i]?.held && ![...held.values()].some(x => x.i === i)) letGo(i); });

  // ---- the panel ----
  const tPins = h('dt'), nPins = h('dd', { class: 'big' }), nKeys = h('dd'), nOne = h('dd'), nLifts = h('dd'), text = h('p', { class: 'lk-say' }), out = h('output');
  const useKey = h('button', { type: 'button', class: 'btn', 'data-act': 'use-key', on: { click: turnKey } });
  const range = h('input', { type: 'range', min: 1, max: 5, step: 1, 'data-act': 'loose', 'aria-label': 'How loose the lock is', on: { input: () => { loose = +range.value; paint(); } } });
  const seg = LOCKS.map(l => h('button', { type: 'button', 'data-act': 'lock-' + l.id, on: { click: () => choose(l) } }, l.name));
  const panel = h('div', { class: 'lk-panel' },
    h('dl', { class: 'stats' }, h('div', {}, tPins, nPins), h('div', {}, h('dt', {}, 'Keys left to try'), nKeys), h('div', {}, h('dt', {}, 'One pin at a time'), nOne), h('div', {}, h('dt', {}, 'Your lifts'), nLifts)),
    text, h('div', { class: 'row' }, useKey, h('button', { type: 'button', class: 'btn quiet', 'data-act': 'lock-reset', on: { click: () => choose(lock) } }, 'Reset')),
    h('label', { class: 'rng' }, h('span', {}, 'How loose the lock is'), out, range),
    h('div', { class: 'segs two', role: 'group', 'aria-label': 'Which lock' }, seg));

  function words() {
    const all = num(tries() ** pins.length), one = tries() * pins.length, n = nSet();
    if (open === 'key') return lock.quiet ? 'The owner still gets in. That is how you test a repair: the attack stops, and the right key keeps working.' : 'The right key lifts every pin to the line at once. Nothing crosses the line any more, so the plug can turn.';
    if (open && lock.quiet) return `You guessed the whole key at once. The chance of that was one in ${all}.`;
    if (open) return `Open, in ${times(lifts)}. Guessing whole keys could have taken ${all} tries. One pin at a time takes ${one} at most, because the lock tells you when each pin is right.`;
    if (lock.quiet) return lifts > 2 ? `Nothing stays up, so nothing adds up. After ${times(lifts)} there are still ${all} keys to try.` : 'This lock is repaired. A pin that is right feels the same as one that is wrong, and it drops when you let go. You learn nothing until the whole key is right.';
    if (n) return `It stayed up. The lock just told you part of the key, so you never have to guess that part again. ${pins.length - n} to go.`;
    if (lock.id === 'long') return `One more pin means ten times as many keys, so it looks far stronger. But picked one pin at a time, it still falls in ${one} tries at most.`;
    if (lock.id === 'cheap') return 'Fewer pins and a loose fit, so a pin that is nearly right is good enough. That is why cheap padlocks are so easy to pick.';
    return 'Every pin is cut in two. Lift each one until all the blue is above the line and all the orange is below it. When a pin is right, the lock holds it for you.';
  }
  function paint() {
    const n = nSet(); tPins.textContent = open ? 'The lock' : 'Pins set'; nPins.textContent = open ? 'Open' : `${n} of ${pins.length}`; nKeys.textContent = num(open ? 1 : tries() ** (pins.length - (lock.quiet ? 0 : n)));
    nOne.textContent = lock.quiet ? 'no use' : `${tries() * pins.length} at most`; nLifts.textContent = lifts; text.textContent = words(); useKey.textContent = key ? 'Take the key out' : 'Use the key';
    range.value = loose; range.setAttribute('aria-valuetext', `${loose} of 5`); out.textContent = `${loose} of 5`; seg.forEach((b, i) => b.setAttribute('aria-pressed', LOCKS[i] === lock)); place();
  }

  const ro = new ResizeObserver(() => { if (plot.clientWidth !== W || plot.clientHeight !== H) draw(); }); ro.observe(plot);
  choose(LOCKS[0]);
  return { root: h('div', { class: 'lk' }, plot, panel), destroy() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); } };
}
