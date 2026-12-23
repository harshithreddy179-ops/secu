// Pieces that more than one page uses.
import { h } from './dom.js';
import { MODULES } from './course.js';
import { LABS } from './labs/index.js';
import { pinRow } from './lock.js';
import { glyph } from './glyphs.js';
import * as P from './progress.js';

// Every page opens with its name on the left and what it is for on the right.
export const pageHead = (title, lede, ...more) => h('header', { class: 'page-head' }, h('h1', {}, title), h('div', { class: 'head-side' }, h('p', { class: 'lede' }, lede), more));
export const bandHead = (id, title, text) => h('div', { class: 'band-head' }, h('h2', { id }, title), h('p', {}, text));

export const LEVELS = [
  ['Foundations', 'For people who can program a little and have never done any security.'],
  ['Intermediate', 'How things break, how to repair them, and how to report what you find.'],
  ['Advanced', 'Attacks you will meet in real work. Each one is run on our own toy targets, with the output shown, and then repaired.'],
  ['Expert', 'The defender\'s seat and the hardest specialisms: detection and response, malware, fuzzing, exploitation research, AI security, and the landmark CVEs.'],
];
const plural = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
export const hours = mins => { const x = Math.round(mins / 60); return x < 1 ? 'under an hour' : `about ${plural(x, 'hour')}`; };
export const levelMods = name => MODULES.filter(m => m.level === name);
export const levelFacts = name => { const L = levelMods(name).flatMap(m => m.lessons); return `${plural(L.length, 'lesson')}, ${hours(L.reduce((a, l) => a + l.mins, 0))}`; };
export const lessonCount = m => { const n = m.lessons.filter(l => P.lessonDone(l.id)).length; return n ? `${n} of ${m.lessons.length} done` : plural(m.lessons.length, 'lesson'); };

export const labCard = l => { const n = P.labSteps(l.id).length; return h('a', { class: 'labcell', href: '#lab-' + l.id }, glyph(l.id), h('h3', {}, l.title), h('p', {}, l.line), h('div', { class: 'labcell-foot' }, pinRow(l.steps, i => P.labSteps(l.id).includes(i)), h('span', {}, n ? `${n} of ${l.steps} done` : `${l.steps} steps, ${l.mins} min`))); };
// Modules 13 and up are advanced, and so are their labs.
export const isAdvanced = l => MODULES.find(m => m.lessons.some(x => x.id === l.lesson))?.level === 'Advanced';
export const board = list => h('div', { class: 'labboard' }, list.map(labCard));
export const allLabs = LABS;
