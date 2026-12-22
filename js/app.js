import { h, clear, $, $$, icon, reduced } from './dom.js';
import { load, byId } from './course.js';
import { lab, labView } from './labs/index.js';
import { homeView } from './home.js';
import { bountyView } from './bounty.js';
import { learnView, lessonView, labsView, glossaryView, toolsView, progressView, pretty } from './pages.js';
import { miniKey, totals } from './key.js';
import { openSearch } from './search.js';
import { TERMS } from './glossary.js';
import * as P from './progress.js';
import { reveal } from './motion.js';

const NAV = [['learn', 'Learn', 'book'], ['labs', 'Labs', 'flask'], ['bounty', 'Bounty', 'flag'], ['tools', 'Tools', 'tool'], ['glossary', 'Glossary', null]];
const main = $('#main'); let cur, token = 0, first = true;
const nav = (r, force) => { if (location.hash === '#' + r && !force) return show(); if (location.hash === '#' + r) return show(); location.hash = r; };

// ---- frame ----
function logo() { const a = h('a', { class: 'logo', href: '#home', 'aria-label': 'Shearline home' }, h('span', {}, 'Shear'), h('span', {}, 'line')); return a; }
function themeBtn() {
  const b = h('button', { type: 'button', class: 'ib', 'data-act': 'theme' }); const paint = () => { const d = document.documentElement.dataset.theme === 'dark'; b.setAttribute('aria-label', d ? 'Use the light theme' : 'Use the dark theme'); clear(b, icon(d ? 'sun' : 'moon')); };
  b.addEventListener('click', () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; const go = () => { document.documentElement.dataset.theme = t; paint(); }; if (document.startViewTransition && !reduced()) document.startViewTransition(go); else go(); try { localStorage.setItem('shearline-theme', t); } catch { /* storage blocked */ } }); paint(); return b;
}
const keySlot = h('a', { class: 'keylink', href: '#progress' });
const paintKey = () => { const t = totals(); keySlot.setAttribute('aria-label', `Your progress: ${t.done} of ${t.all} lessons`); clear(keySlot, miniKey()); };
const link = ([r, t]) => h('a', { href: '#' + r, 'data-r': r }, t);
$('#top').append(logo(), h('nav', { class: 'topnav', 'aria-label': 'Main' }, NAV.map(link)), h('div', { class: 'top-r' }, h('button', { type: 'button', class: 'searchb', 'data-act': 'search', on: { click: () => openSearch(nav) } }, icon('search'), h('span', {}, 'Search'), h('kbd', {}, '/')), themeBtn(), keySlot), h('div', { id: 'readline', 'aria-hidden': 'true' }));
$('#tabs').append(...NAV.slice(0, 4).map(([r, t, i]) => h('a', { href: '#' + r, 'data-r': r }, icon(i), t)), h('a', { href: '#progress', 'data-r': 'progress' }, icon('key'), 'Key'));
$('#foot').append(h('div', { class: 'foot-in' }, h('p', { class: 'foot-big', 'aria-hidden': 'true' }, h('span', {}, 'Shearline'), h('span', {}, 'Shearline')), h('div', { class: 'foot-cols' }, h('p', {}, 'Free to use. No account, no tracking and no server: your progress stays in this browser.'), h('p', {}, 'Practise only on systems you own or have written permission to test. ', h('a', { href: '#l-start-law' }, 'Read why'), '.'), h('nav', { 'aria-label': 'Footer' }, NAV.map(link), h('a', { href: '#progress' }, 'Your key')))));
$('#skip').addEventListener('click', () => main.focus());

// ---- routes ----
async function view(r) {
  if (r === '' || r === 'home') return ['home', 'Shearline: learn security by taking it apart', homeView(nav)];
  if (r === 'learn' || /^m-\d+$/.test(r)) return ['learn', 'The course', learnView(nav)];
  if (r.startsWith('l-') && byId.has(r.slice(2))) { const l = byId.get(r.slice(2)); return ['learn', l.title, lessonView(l)]; }
  if (r === 'labs') return ['labs', 'Labs', labsView()];
  if (r.startsWith('lab-') && lab(r.slice(4))) return ['labs', 'Lab: ' + lab(r.slice(4)).title, await labView(r.slice(4))];
  if (r === 'bounty') return ['bounty', 'Chai Cart mock bounty', { root: bountyView() }];
  if (r === 'tools') return ['tools', 'Tools', toolsView()]; if (r === 'glossary') return ['glossary', 'Glossary', glossaryView()]; if (r === 'progress') return ['progress', 'Your key', progressView(nav)];
  return ['', 'Page not found', { root: h('div', { class: 'wrap lost' }, h('h1', {}, 'This key fits nothing'), h('p', {}, 'There is no page at that address.'), h('a', { class: 'btn', href: '#learn' }, 'Go to the course')) }];
}
const stone = r => { const id = r.startsWith('l-') ? r.slice(2) : r.startsWith('lab-') ? lab(r.slice(4))?.lesson : null; return r.match(/^m-(\d+)$/)?.[1] || byId.get(id)?.module.n || { bounty: 10, labs: 11, tools: 5, glossary: 8, progress: 4 }[r] || 1; };
async function show() {
  const my = ++token, r = decodeURIComponent(location.hash.slice(1)); let sec, title, v;
  try { await load(); [sec, title, v] = await view(r); } catch (e) { console.error(e); sec = ''; title = 'Shearline'; v = { root: h('div', { class: 'wrap lost' }, h('h1', {}, 'The lessons did not load'), h('p', {}, 'Check your connection, then try again. Your progress is safe.'), h('button', { type: 'button', class: 'btn', on: { click: () => location.reload() } }, 'Try again')) }; }
  if (my !== token) { v.destroy?.(); return; }
  const swap = () => {
    cur?.destroy?.(); cur = v; hidePop(); clear(main, v.root); document.title = /Shearline/.test(title) ? title : `${title} | Shearline`;
    document.body.dataset.m = stone(r); document.body.dataset.sec = sec; document.body.dataset.at = r; document.body.dataset.full = v.full ? '1' : ''; $$('[data-r]').forEach(a => { if (a.dataset.r === sec) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const m = r.match(/^m-\d+$/) && document.getElementById(r); if (m) { m.scrollIntoView({ behavior: 'auto', block: 'start' }); m.focus({ preventScroll: true }); } else { scrollTo({ top: history.state?.y || 0, behavior: 'instant' }); if (!first) main.focus({ preventScroll: true }); }
    reveal(main); first = false; onScroll();
  };
  if (document.startViewTransition && !reduced() && !first) { const t = document.startViewTransition(swap); t.ready.catch(() => {}); t.finished.catch(() => {}); } else swap();
}
addEventListener('hashchange', show);

// ---- reading line and header ----
const line = $('#readline');
function onScroll() { const max = document.documentElement.scrollHeight - innerHeight; line.style.transform = `scaleX(${max > 40 ? Math.min(1, scrollY / max) : 0})`; document.body.classList.toggle('scrolled', scrollY > 8); const hero = $('.hero'); document.body.classList.toggle('past', !hero || hero.getBoundingClientRect().bottom < $('.hero-stick').offsetHeight - 24); }
addEventListener('scroll', onScroll, { passive: true });
// Remember the place on each page, so Back returns to it.
history.scrollRestoration = 'manual'; let saveT; addEventListener('scroll', () => { clearTimeout(saveT); const at = location.hash; saveT = setTimeout(() => { if (at === location.hash) history.replaceState({ y: scrollY }, ''); }, 160); }, { passive: true });

// ---- word pop-ups ----
const pop = h('div', { id: 'pop', role: 'tooltip', hidden: true }); document.body.append(pop); let owner;
function hidePop() { pop.hidden = true; owner?.removeAttribute('aria-describedby'); owner = null; }
document.addEventListener('click', e => {
  const t = e.target.closest?.('.term'); if (!t || t === owner) { if (!e.target.closest?.('#pop')) hidePop(); return; }
  hidePop(); const k = t.dataset.term; if (!Object.hasOwn(TERMS, k)) return; clear(pop, h('b', {}, pretty(k)), h('p', {}, TERMS[k])); pop.hidden = false; owner = t; t.setAttribute('aria-describedby', 'pop');
  const b = t.getBoundingClientRect(), w = Math.min(320, innerWidth - 32); pop.style.width = w + 'px'; pop.style.left = Math.max(16, Math.min(innerWidth - w - 16, b.left + b.width / 2 - w / 2)) + 'px'; const ph = pop.offsetHeight; pop.style.top = (b.bottom + ph + 20 > innerHeight ? b.top - ph - 10 : b.bottom + 10) + scrollY + 'px';
});
addEventListener('keydown', e => {
  if (e.key === 'Escape') hidePop(); const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
  if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey)) { e.preventDefault(); if (!$('dialog[open]')) openSearch(nav); }
});
P.onChange(paintKey);
load().then(paintKey, () => {}); show();
