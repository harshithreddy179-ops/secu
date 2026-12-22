import { h, clear, $, icon } from './dom.js';
import { MODULES } from './course.js';
import { LABS } from './labs/index.js';
import { TERMS } from './glossary.js';
import { pretty } from './pages.js';

let idx;
function index() {
  idx ||= [
    ...MODULES.flatMap(m => m.lessons.map(l => ({ t: l.title, k: 'Lesson', sub: m.title, go: 'l-' + l.id, x: l.body.toLowerCase() }))),
    ...LABS.map(l => ({ t: l.title, k: 'Lab', sub: l.line, go: 'lab-' + l.id, x: '' })),
    ...MODULES.map(m => ({ t: m.title, k: 'Module', sub: m.blurb, go: 'm-' + m.n, x: '' })),
    ...Object.entries(TERMS).map(([k, v]) => ({ t: pretty(k), k: 'Term', sub: v, go: 'glossary', term: k, x: '' })),
    { t: 'Chai Cart', k: 'Bounty', sub: 'The mock bug bounty', go: 'bounty', x: '' }, { t: 'Cheat sheets', k: 'Tools', sub: 'Linux, Nmap, Wireshark, curl and more', go: 'tools', x: '' }, { t: 'CVSS calculator', k: 'Tools', sub: 'Work out a severity', go: 'tools', x: '' }, { t: 'Your progress', k: 'Page', sub: 'Your key, export and import', go: 'progress', x: '' },
  ]; return idx;
}
export function find(q) {
  q = q.toLowerCase().trim(); if (!q) return index().filter(i => ['Module', 'Bounty'].includes(i.k));
  const words = q.split(/\s+/);
  return index().map(i => { const t = i.t.toLowerCase(), sub = i.sub.toLowerCase(); let s = 0; for (const w of words) { const v = t === w ? 60 : t.startsWith(w) ? 40 : new RegExp('\\b' + w.replace(/\W/g, '\\$&')).test(t) ? 30 : t.includes(w) ? 18 : sub.includes(w) ? 8 : i.x.includes(w) ? 3 + Math.min(4, i.x.split(w).length - 1) : 0; if (!v) return [0, i]; s += v; } return [s + (i.k === 'Lesson' ? 3 : i.k === 'Lab' ? 2 : 0), i]; }).filter(x => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 14).map(x => x[1]);
}
let dlg;
export function openSearch(nav) {
  if (!dlg) {
    const list = h('ul', { role: 'listbox', id: 'sr-list', 'aria-label': 'Results' }); let at = 0, hits = [];
    const inp = h('input', { type: 'search', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'sr-list', 'aria-label': 'Search the course', placeholder: 'Search lessons, labs and words', autocomplete: 'off', spellcheck: 'false' });
    const mark = () => { [...list.children].forEach((li, i) => { li.setAttribute('aria-selected', i === at); if (i === at) { li.scrollIntoView({ block: 'nearest' }); inp.setAttribute('aria-activedescendant', li.id); } }); };
    const paint = () => { hits = find(inp.value); at = 0; clear(list, hits.length ? hits.map((x, i) => h('li', { role: 'option', id: 'sr-' + i, on: { click: () => pick(i), pointermove: () => { if (at !== i) { at = i; mark(); } } } }, h('small', {}, x.k), h('b', {}, x.t), h('span', {}, x.sub))) : h('li', { class: 'none' }, 'Nothing matches. Try one shorter word.')); mark(); };
    const pick = i => { const x = hits[i]; if (!x) return; dlg.close(); dlg.nav(x.go); if (x.term) setTimeout(() => { const n = $('#g-' + x.term.replace(/\W+/g, '-')); n?.scrollIntoView({ block: 'center' }); n?.classList.add('hit'); }, 450); };
    inp.addEventListener('input', paint);
    inp.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { at = Math.min(hits.length - 1, at + 1); mark(); e.preventDefault(); } else if (e.key === 'ArrowUp') { at = Math.max(0, at - 1); mark(); e.preventDefault(); } else if (e.key === 'Enter') { e.preventDefault(); pick(at); } });
    dlg = h('dialog', { class: 'search', 'aria-label': 'Search' }, h('div', { class: 'sr-in' }, icon('search'), inp, h('button', { type: 'button', on: { click: () => dlg.close() } }, 'Close')), list);
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); dlg.paint = () => { inp.value = ''; paint(); inp.focus(); }; document.body.append(dlg);
  }
  dlg.nav = nav; dlg.showModal(); dlg.paint();
}
