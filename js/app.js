import { h, s, clear, $, $$, icon } from './dom.js';
import { load, byId } from './course.js';
import { lab, labView } from './labs/index.js';
import { homeView } from './home.js';
import { bountyView } from './bounty.js';
import { learnView, lessonView, labsView, glossaryView, toolsView, progressView, pretty } from './pages.js';
import { totals } from './key.js';
import { openSearch } from './search.js';
import { TERMS } from './glossary.js';
import * as P from './progress.js';

const GROUPS = [['Learn', [['home', 'Home'], ['learn', 'The course']]], ['Practise', [['labs', 'Labs'], ['bounty', 'Mock bounty']]], ['Look further', [['tools', 'Tools'], ['glossary', 'Glossary'], ['progress', 'My progress']]]];
const side = $('#side'), main = $('#main'), foot = $('#foot'); let cur, at = '', token = 0, first = true;
const nav = r => { if (location.hash === '#' + r) show(); else location.hash = r; };
const search = () => { menu(false); openSearch(nav); };

// ---- the sidebar. On a small screen it is a bar, and Menu opens the rest. ----
const mark = () => s('svg', { class: 'mark', viewBox: '0 0 32 32', 'aria-hidden': 'true' }, s('path', { class: 'mk-a', d: 'M0 0h32v32H0z' }), s('path', { class: 'mk-b', d: 'M11 5h10v8H11z' }), s('path', { class: 'mk-c', d: 'M11 19h10v5l-3 4h-4l-3-4z' }), s('path', { class: 'mk-b', d: 'M0 14.750h32v2.500H0z' }));
const count = h('span', { class: 'side-n' }), nests = { learn: h('div', { class: 'nest' }), labs: h('div', { class: 'nest' }) };
const link = ([r, t]) => h('li', {}, h('a', { href: '#' + r, 'data-r': r }, t, r === 'progress' ? count : null), nests[r]);
const menuBtn = h('button', { type: 'button', class: 'side-menu', 'aria-expanded': 'false', 'aria-controls': 'side-body', on: { click: () => menu(!side.classList.contains('open')) } }, icon('menu'), h('span', {}, 'Menu'));
const themes = [['light', 'Light'], ['dark', 'Dark'], ['system', 'System']].map(([k, t]) => h('button', { type: 'button', 'data-act': 'theme-' + k, on: { click: () => { shearlineTheme.set(k); paintTheme(); } } }, t));
const paintTheme = () => themes.forEach(b => b.setAttribute('aria-pressed', b.dataset.act === 'theme-' + shearlineTheme.get()));
side.append(
  h('div', { class: 'side-bar' }, h('a', { class: 'brand', href: '#home', 'aria-label': 'Shearline home' }, mark(), 'Shearline'), h('button', { type: 'button', class: 'side-find', 'aria-label': 'Search', on: { click: search } }, icon('search')), menuBtn),
  h('div', { class: 'side-body', id: 'side-body' },
    h('button', { type: 'button', class: 'find', 'data-act': 'search', on: { click: search } }, icon('search'), h('span', {}, 'Search'), h('kbd', {}, /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K')),
    h('nav', { 'aria-label': 'Main' }, GROUPS.map(([t, L], i) => [h('p', { class: 'side-h', id: 'nav-' + i }, t), h('ul', { 'aria-labelledby': 'nav-' + i }, L.map(link))])),
    h('div', { class: 'segs', role: 'group', 'aria-label': 'Colour theme' }, themes)));
function menu(open) { side.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', open); main.inert = foot.inert = open; }
matchMedia('(min-width: 960px)').addEventListener('change', () => menu(false));

const paintCount = () => { const t = totals(); clear(count, h('span', { 'aria-hidden': 'true' }, `${t.done}/${t.all}`), h('span', { class: 'sr' }, `, ${t.done} of ${t.all} lessons done`)); };
// The page you are on is always one solid block. Lessons and labs get theirs under the section they belong to.
function paintSide() {
  const l = at.startsWith('l-') && byId.get(at.slice(2)), b = at.startsWith('lab-') && lab(at.slice(4)), sec = l || /^m-\d+$/.test(at) ? 'learn' : b ? 'labs' : at || 'home';
  $$('[data-r]', side).forEach(a => { if (a.dataset.r === sec) a.setAttribute('aria-current', l || b ? 'true' : 'page'); else a.removeAttribute('aria-current'); });
  clear(nests.learn, l ? [h('a', { class: 'nest-h', href: '#m-' + l.module.n }, `Module ${l.module.n}: ${l.module.title}`), h('ol', {}, l.module.lessons.map(x => h('li', { class: P.lessonDone(x.id) ? 'done' : '' }, h('a', { href: '#l-' + x.id, 'aria-current': x === l ? 'page' : null }, h('i', { 'aria-hidden': 'true' }), h('span', {}, x.title, P.lessonDone(x.id) ? h('span', { class: 'sr' }, ', done') : null)))))] : null);
  clear(nests.labs, b ? h('ol', {}, h('li', {}, h('a', { href: '#' + at, 'aria-current': 'page' }, h('i', { 'aria-hidden': 'true' }), h('span', {}, b.title)))) : null);
}
foot.append(h('p', {}, 'Free to use. There is no account, no tracking and no server, so your progress stays in this browser.'), h('p', {}, 'Practise only on systems you own or have written permission to test. ', h('a', { href: '#l-start-law' }, 'Read why'), '.'), h('nav', { 'aria-label': 'Footer' }, GROUPS.flatMap(([, L]) => L).filter(([r]) => r !== 'home').map(([r, t]) => h('a', { href: '#' + r }, t))));
$('#skip').addEventListener('click', () => main.focus());

// ---- routes ----
const lost = (title, text, go) => ({ root: h('div', { class: 'lost' }, h('h1', {}, title), h('p', { class: 'lede' }, text), go) });
async function view(r) {
  if (r === '' || r === 'home') return ['Shearline: learn security by taking it apart', homeView()];
  if (r === 'learn' || /^m-\d+$/.test(r)) return ['The course', learnView()];
  if (r.startsWith('l-') && byId.has(r.slice(2))) { const l = byId.get(r.slice(2)); return [l.title, lessonView(l)]; }
  if (r === 'labs') return ['Labs', labsView()];
  if (r.startsWith('lab-') && lab(r.slice(4))) return ['Lab: ' + lab(r.slice(4)).title, await labView(r.slice(4))];
  if (r === 'bounty') return ['Chai Cart mock bounty', { root: bountyView() }];
  if (r === 'tools') return ['Tools', toolsView()]; if (r === 'glossary') return ['Glossary', glossaryView()]; if (r === 'progress') return ['My progress', progressView(nav)];
  return ['Page not found', lost('This key fits nothing', 'There is no page at that address.', h('a', { class: 'btn big', href: '#learn' }, 'Go to the course'))];
}
async function show() {
  const my = ++token, r = decodeURIComponent(location.hash.slice(1)); let title, v;
  try { await load(); [title, v] = await view(r); } catch (e) { console.error(e); title = 'Shearline'; v = lost('The lessons did not load', 'Check your connection, then try again. Your progress is safe.', h('button', { type: 'button', class: 'btn big', on: { click: () => location.reload() } }, 'Try again')); }
  if (my !== token) { v.destroy?.(); return; }
  cur?.destroy?.(); cur = v; hidePop(); menu(false); clear(main, v.root); document.title = /Shearline/.test(title) ? title : `${title} | Shearline`; at = r; document.body.dataset.at = r; paintSide();
  const m = /^m-\d+$/.test(r) && document.getElementById(r); if (m) { m.scrollIntoView({ block: 'start' }); m.focus({ preventScroll: true }); } else { scrollTo({ top: history.state?.y ?? scrollMem.get('#' + r) ?? 0, behavior: 'instant' }); if (!first) main.focus({ preventScroll: true }); }
  $('[aria-current="page"]', side)?.scrollIntoView({ block: 'nearest' }); first = false;
}
addEventListener('hashchange', show);
// Remember the place on each page, so Back returns to it.
history.scrollRestoration = 'manual'; const scrollMem = new Map(); let saveT; addEventListener('scroll', () => { clearTimeout(saveT); const was = location.hash; saveT = setTimeout(() => { if (was === location.hash) { scrollMem.set(was, scrollY); history.replaceState({ y: scrollY }, ''); } }, 120); }, { passive: true });

// ---- word pop-ups ----
const pop = h('div', { id: 'pop', role: 'tooltip', hidden: true }); document.body.append(pop); let owner;
function hidePop() { pop.hidden = true; owner?.removeAttribute('aria-describedby'); owner = null; }
document.addEventListener('click', e => {
  const t = e.target.closest?.('.term'); if (!t || t === owner) { if (!e.target.closest?.('#pop')) hidePop(); return; }
  hidePop(); const k = t.dataset.term; if (!Object.hasOwn(TERMS, k)) return; clear(pop, h('b', {}, pretty(k)), h('p', {}, TERMS[k])); pop.hidden = false; owner = t; t.setAttribute('aria-describedby', 'pop');
  const b = t.getBoundingClientRect(), w = Math.min(340, innerWidth - 32); pop.style.width = w + 'px'; pop.style.left = Math.max(16, Math.min(innerWidth - w - 16, b.left + b.width / 2 - w / 2)) + 'px'; const ph = pop.offsetHeight; pop.style.top = (b.bottom + ph + 20 > innerHeight ? b.top - ph - 8 : b.bottom + 8) + scrollY + 'px';
});
addEventListener('keydown', e => {
  if (e.key === 'Escape') { hidePop(); if (side.classList.contains('open')) { menu(false); menuBtn.focus(); } }
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
  if ((e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey)) { e.preventDefault(); if (!$('dialog[open]')) search(); }
});
paintTheme(); P.onChange(() => { paintCount(); paintSide(); });
load().then(paintCount, () => {}); show();
