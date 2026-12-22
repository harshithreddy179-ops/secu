// Your key: one cut for each of the first twelve modules. Finishing lessons cuts it deeper.
import { s } from './dom.js';
import { MODULES, CORE } from './course.js';
import * as P from './progress.js';

const DEPTH = [44, 70, 34, 60, 48, 84, 40, 66, 52, 74, 36, 58];
export function moduleDone(m) { const L = m.lessons || []; return L.length ? L.filter(l => P.lessonDone(l.id)).length / L.length : 0; }
export const totals = () => { const L = MODULES.flatMap(m => m.lessons || []); return { done: L.filter(l => P.lessonDone(l.id)).length, all: L.length }; };

export function bigKey() {
  const step = 74, x0 = 262, W = x0 + 12 * step + 60, top = 40, base = 190, f = 13;
  const cuts = d => {
    let p = `M236 ${top}`;
    CORE.forEach((m, i) => { const c = x0 + i * step + step / 2, y = top + d(i), sl = Math.min(step / 2 - f, d(i) * 0.62); p += `L${c - f - sl} ${top}L${c - f} ${y}L${c + f} ${y}L${c + f + sl} ${top}`; });
    return p + `L${W - 34} ${top}L${W} ${top + 78}L${W - 30} ${base}H236Z`;
  };
  return s('svg', { class: 'bigkey', viewBox: `0 0 ${W} 260`, role: 'group', 'aria-label': 'The first twelve modules as cuts on a key' },
    s('path', { class: 'bk-blade', 'fill-rule': 'evenodd', d: 'M232 130a106 106 0 1 0-212 0 106 106 0 1 0 212 0zM88 130a22 22 0 1 0-44 0 22 22 0 1 0 44 0z' }), s('rect', { class: 'bk-blade', x: 212, y: 22, width: 26, height: 190 }),
    s('path', { class: 'bk-blade', d: cuts(i => 7 + (DEPTH[i] - 7) * moduleDone(CORE[i])) }), s('path', { class: 'bk-groove', d: `M238 166H${W - 70}` }), s('path', { class: 'bk-ghost', d: cuts(i => DEPTH[i]) }),
    CORE.map((m, i) => { const c = x0 + i * step + step / 2; return s('a', { class: 'bk-cut', href: '#m-' + m.n, 'aria-label': `Module ${m.n}: ${m.title}, ${Math.round(moduleDone(m) * 100)} percent done` }, s('rect', { x: c - step / 2 + 2, y: 2, width: step - 4, height: 256 }), s('text', { x: c, y: 238, 'text-anchor': 'middle' }, m.n)); }));
}
