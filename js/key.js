// Your key: one cut per module. Finishing lessons cuts it deeper.
import { h, s } from './dom.js';
import { MODULES } from './course.js';
import * as P from './progress.js';

export const DEPTH = [44, 70, 34, 60, 48, 84, 40, 66, 52, 74, 36, 58];
export function moduleDone(m) { const L = m.lessons || []; return L.length ? L.filter(l => P.lessonDone(l.id)).length / L.length : 0; }

export function bigKey(onPick) {
  const step = 74, x0 = 262, W = x0 + 12 * step + 60, top = 40, base = 190;
  const svg = s('svg', { class: 'bigkey', viewBox: `0 0 ${W} 260`, role: 'group', 'aria-label': 'The twelve modules as cuts on a key' });
  const blade = s('path', { class: 'bk-blade' });
  svg.append(s('defs', {}, s('linearGradient', { id: 'steel', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 20, x2: 0, y2: 240 }, [[0, '#ffffff'], [0.35, '#eadbe0'], [0.52, '#fff'], [0.7, '#c5afb8'], [1, '#f6ecef']].map(([o, c]) => s('stop', { offset: o, 'stop-color': c })))));
  svg.append(s('path', { class: 'bk-blade', 'fill-rule': 'evenodd', d: 'M232 130a106 106 0 1 0-212 0 106 106 0 1 0 212 0zM88 130a22 22 0 1 0-44 0 22 22 0 1 0 44 0z' }), s('rect', { class: 'bk-blade', x: 212, y: 22, width: 26, height: 190, rx: 4 }), blade, s('path', { class: 'bk-groove', d: `M238 166H${W - 70}` }));
  const ghosts = [], labels = [];
  const f = 13;
  const cuts = d => {
    let p = `M236 ${top}`;
    MODULES.forEach((m, i) => { const c = x0 + i * step + step / 2, y = top + d(i), sl = Math.min(step / 2 - f, d(i) * 0.62); p += `L${c - f - sl} ${top}L${c - f} ${y}L${c + f} ${y}L${c + f + sl} ${top}`; });
    return p + `L${W - 34} ${top}L${W} ${top + 78}L${W - 30} ${base}H236Z`;
  };
  svg.append(s('path', { class: 'bk-ghost', d: cuts(i => DEPTH[i]) }));
  MODULES.forEach((m, i) => {
    const c = x0 + i * step + step / 2;
    const g = s('a', { class: 'bk-cut', href: '#learn', 'data-m': m.n, 'aria-label': `Module ${m.n}: ${m.title}, ${Math.round(moduleDone(m) * 100)} percent done`, on: { click: e => { e.preventDefault(); onPick(m, true); }, mouseenter: () => onPick(m), focus: () => onPick(m) } },
      s('rect', { x: c - step / 2, y: 0, width: step, height: 260, fill: 'transparent' }), s('text', { x: c, y: 244, 'text-anchor': 'middle' }, m.n));
    svg.append(g); labels.push(g);
  });
  const paint = () => blade.setAttribute('d', cuts(i => 7 + (DEPTH[i] - 7) * moduleDone(MODULES[i])));
  paint();
  return { svg, paint, mark: n => labels.forEach((g, i) => g.classList.toggle('is-on', i + 1 === n)) };
}

// Header-sized version.
export function miniKey() {
  const w = 5, pts = MODULES.map((m, i) => { const d = 1.5 + (DEPTH[i] / 84) * 9 * moduleDone(m), x = 23 + i * w; return `L${x + 0.8} 5L${x + 2} ${5 + d}L${x + 3.4} ${5 + d}L${x + 4.6} 5`; }).join('');
  return s('svg', { class: 'minikey', viewBox: '0 0 92 26', width: 92, height: 26, 'aria-hidden': 'true' },
    s('path', { 'fill-rule': 'evenodd', d: `M22 5${pts}L86 5L91 13L87 19H22A11 11 0 1 1 22 5zM10.500 13a3 3 0 1 0-6 0 3 3 0 0 0 6 0z` }));
}
export const totals = () => { const L = MODULES.flatMap(m => m.lessons || []); return { done: L.filter(l => P.lessonDone(l.id)).length, all: L.length }; };
