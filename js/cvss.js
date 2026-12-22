// CVSS 3.1 base score, following the FIRST specification.
import { h, clear } from './dom.js';
export const METRICS = [
  ['AV', 'Attack vector', 'Where must the attacker be?', [['N', 'Network'], ['A', 'Adjacent'], ['L', 'Local'], ['P', 'Physical']]],
  ['AC', 'Attack complexity', 'Does it work every time?', [['L', 'Low'], ['H', 'High']]],
  ['PR', 'Privileges required', 'What account do they need first?', [['N', 'None'], ['L', 'Low'], ['H', 'High']]],
  ['UI', 'User interaction', 'Must a victim do something?', [['N', 'None'], ['R', 'Required']]],
  ['S', 'Scope', 'Does the damage cross into another system?', [['U', 'Unchanged'], ['C', 'Changed']]],
  ['C', 'Confidentiality', 'How much can be read?', [['N', 'None'], ['L', 'Low'], ['H', 'High']]],
  ['I', 'Integrity', 'How much can be changed?', [['N', 'None'], ['L', 'Low'], ['H', 'High']]],
  ['A', 'Availability', 'How much can be broken?', [['N', 'None'], ['L', 'Low'], ['H', 'High']]],
];
const W = { AV: { N: .85, A: .62, L: .55, P: .2 }, AC: { L: .77, H: .44 }, PR: { U: { N: .85, L: .62, H: .27 }, C: { N: .85, L: .68, H: .5 } }, UI: { N: .85, R: .62 }, X: { H: .56, L: .22, N: 0 } };
const roundup = x => { const i = Math.round(x * 100000); return i % 10000 === 0 ? i / 100000 : (Math.floor(i / 10000) + 1) / 10; };
export function score(v) {
  const iss = 1 - (1 - W.X[v.C]) * (1 - W.X[v.I]) * (1 - W.X[v.A]), ch = v.S === 'C';
  const imp = ch ? 7.52 * (iss - .029) - 3.25 * (iss - .02) ** 15 : 6.42 * iss; const ex = 8.22 * W.AV[v.AV] * W.AC[v.AC] * W.PR[v.S][v.PR] * W.UI[v.UI];
  return imp <= 0 ? 0 : roundup(Math.min((ch ? 1.08 : 1) * (imp + ex), 10));
}
export const rating = s => s === 0 ? 'None' : s < 4 ? 'Low' : s < 7 ? 'Medium' : s < 9 ? 'High' : 'Critical';
export const vector = v => 'CVSS:3.1/' + METRICS.map(([k]) => `${k}:${v[k]}`).join('/');
export const parse = t => Object.fromEntries(t.replace('CVSS:3.1/', '').split('/').map(x => x.split(':')));
export function calculator(onChange, start = 'AV:N/AC:L/PR:L/UI:N/S:U/C:L/I:N/A:N') {
  const v = parse(start), out = h('output', { class: 'cv-out' }), vec = h('code', { class: 'cv-vec' });
  const paint = () => { const s = score(v); clear(out, h('b', {}, s.toFixed(1)), h('span', {}, rating(s))); out.dataset.r = rating(s); vec.textContent = vector(v); onChange?.(s, vector(v)); };
  const uid = Math.random().toString(36).slice(2, 7);
  const root = h('div', { class: 'cvss' }, METRICS.map(([k, name, q, opts]) => h('fieldset', {}, h('legend', {}, name, h('small', {}, q)), h('div', { class: 'seg' }, opts.map(([o, t]) => h('label', {}, h('input', { type: 'radio', name: `${uid}-${k}`, value: o, checked: v[k] === o, 'data-act': `cv-${k}-${o}`, on: { change: () => { v[k] = o; paint(); } } }), h('span', {}, t)))))), h('div', { class: 'cv-res' }, out, vec));
  paint(); return root;
}
