import { h, clear, icon, $, $$, say } from './dom.js';
import { render } from './markdown.js';
import { MODULES, needsText, order } from './course.js';
import { LABS, lab, labDone, answerForm } from './labs/index.js';
import { bigKey, moduleDone, totals } from './key.js';
import { pinRow } from './lock.js';
import { quizView } from './quiz.js';
import { labCard } from './home.js';
import { bountyScore } from './bounty.js';
import { calculator } from './cvss.js';
import { TERMS } from './glossary.js';
import { SHEETS, PLACES } from './sheets.js';
import { toInt, toIp, net, last, mask } from './labs/subnet.js';
import * as P from './progress.js';
import { sparksAt } from './motion.js';

export function learnView(nav) {
  const key = bigKey((m, click) => { key.mark(m.n); document.body.dataset.m = m.n; if (click) nav('m-' + m.n); });
  const t = totals();
  return { root: h('div', { class: 'learn' }, h('header', { class: 'page-head field' }, h('div', { class: 'wrap' }, h('h1', {}, 'The course'), h('p', { class: 'lede' }, t.done ? `${t.done} of ${t.all} lessons done. Your key so far:` : `${t.all} lessons in ${MODULES.length} modules, from foundations to expert. Start at the top, or jump to what you need.`)), h('div', { class: 'key-scroll wrap', tabindex: 0, role: 'region', 'aria-label': 'Module key' }, key.svg)),
    h('ol', { class: 'mods wrap' }, MODULES.map(m => h('li', { id: 'm-' + m.n, 'data-m': m.n, class: 'mod', tabindex: -1 }, h('div', { class: 'mod-n', 'aria-hidden': 'true' }, m.n), h('div', { class: 'mod-t' }, h('h2', {}, m.title), h('p', {}, m.blurb), h('p', { class: 'dim' }, `${m.level}. ${needsText(m)}`), pinRow(m.lessons.length, i => P.lessonDone(m.lessons[i].id)), h('span', { class: 'mod-c' }, `${m.lessons.filter(l => P.lessonDone(l.id)).length} of ${m.lessons.length} done`)),
      h('ol', { class: 'mod-l' }, m.lessons.map(l => { const lb = LABS.filter(x => x.lesson === l.id); return h('li', { class: P.lessonDone(l.id) ? 'done' : '' }, h('a', { href: '#l-' + l.id }, h('span', { class: 'tickbox', 'aria-hidden': 'true' }, icon('check')), h('span', {}, l.title), h('small', {}, `${l.mins} min`)), lb.map(x => h('a', { class: 'lablink', href: '#lab-' + x.id }, icon('flask'), `Lab: ${x.title}`))); })))))) };
}

function embeds(root) {
  for (const n of $$('[data-embed]', root)) {
    const id = n.dataset.id;
    if (n.dataset.embed === 'lab' && lab(id)) { const l = lab(id); n.replaceWith(h('a', { class: 'labcta', href: '#lab-' + id }, h('div', {}, h('span', {}, labDone(id) ? 'Lab finished' : 'Now do it yourself'), h('b', {}, l.title), h('p', {}, l.line)), pinRow(l.steps, i => P.labSteps(id).includes(i), 'big'), icon('right'))); }
    else if (n.dataset.embed === 'labs') n.replaceWith(h('div', { class: 'labboard inline' }, LABS.map(labCard)));
  }
  for (const ul of $$('ul', root)) { const L = [...ul.children]; if (L.length && L.every(li => /^\[ \] /.test(li.textContent))) { const items = L.map(li => li.innerHTML.replace(/^\[ \] /, '')); const id = 'c' + [...(root.dataset.lesson + ul.previousElementSibling?.textContent)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36); const n = h('ul', { class: 'cklist' }, items.map((x, i) => { const sp = h('span'); sp.innerHTML = x; const k = `${id}:${i}`; return h('li', {}, h('label', {}, h('input', { type: 'checkbox', checked: P.checked(k), on: { change: e => P.setCheck(k, e.target.checked) } }), sp)); })); ul.replaceWith(n); } }
}
export function lessonView(l) {
  P.setLast(l.id); const m = l.module, prev = order[l.index - 1], next = order[l.index + 1];
  const body = h('div', { class: 'prose', 'data-lesson': l.id }); body.innerHTML = render(l.body); embeds(body);
  const heads = $$('h2', body);
  const doneBtn = h('button', { type: 'button', class: 'done-btn', 'data-act': 'done', on: { click: () => { P.setLesson(l.id, !P.lessonDone(l.id)); paint(); if (P.lessonDone(l.id)) { say('Lesson marked as done'); sparksAt(doneBtn, { at: 0.14, n: 60 }); } } } });
  const rail = h('ol', { class: 'rail-l' });
  const paint = () => { const on = P.lessonDone(l.id); doneBtn.setAttribute('aria-pressed', on); clear(doneBtn, h('span', { class: 'dp', 'aria-hidden': 'true' }, h('i'), h('i')), h('span', {}, on ? 'Done. Pin set.' : 'Mark as done')); clear(rail, m.lessons.map(x => h('li', { class: (x === l ? 'cur ' : '') + (P.lessonDone(x.id) ? 'done' : '') }, h('a', { href: '#l-' + x.id, 'aria-current': x === l ? 'page' : null }, h('i', { 'aria-hidden': 'true' }), x.title)))); };
  paint();
  return { root: h('div', { class: 'lesson' },
    h('header', { class: 'l-head' }, h('div', { class: 'l-wrap' }, h('a', { class: 'crumb', href: '#m-' + m.n }, icon('left'), `Module ${m.n}: ${m.title}`), h('h1', {}, l.title), h('p', { class: 'l-meta' }, `${l.mins} minutes`, h('span', {}, `Lesson ${m.lessons.indexOf(l) + 1} of ${m.lessons.length}`)))),
    h('div', { class: 'l-grid' }, h('nav', { class: 'rail', 'aria-label': 'Lessons in this module' }, h('p', {}, m.title), rail),
      h('article', {}, h('details', { class: 'rail-m' }, h('summary', {}, `Lessons in ${m.title}`), h('ol', {}, m.lessons.map(x => h('li', {}, h('a', { href: '#l-' + x.id, 'aria-current': x === l ? 'page' : null }, x.title))))), body, l.quiz.length ? quizView(l, () => { if (!P.lessonDone(l.id)) { P.setLesson(l.id); paint(); } }) : null,
        h('div', { class: 'l-end' }, doneBtn, next ? h('a', { class: 'next', href: '#l-' + next.id }, h('small', {}, next.module === m ? 'Next lesson' : `Next module: ${next.module.title}`), h('b', {}, next.title), icon('right')) : h('a', { class: 'next', href: '#progress' }, h('small', {}, 'That was the last lesson'), h('b', {}, 'See your key'), icon('right')), prev ? h('a', { class: 'prev', href: '#l-' + prev.id }, icon('left'), prev.title) : null)),
      heads.length > 1 ? h('nav', { class: 'toc', 'aria-label': 'On this page' }, h('p', {}, 'On this page'), h('ul', {}, heads.map(x => h('li', {}, h('button', { type: 'button', on: { click: () => { x.tabIndex = -1; x.scrollIntoView(); x.focus({ preventScroll: true }); } } }, x.textContent))))) : null)) };
}
export const labsView = () => ({ root: h('div', { class: 'labs tint' }, h('header', { class: 'page-head' }, h('div', { class: 'wrap' }, h('h1', {}, 'Labs'), h('p', { class: 'lede' }, `${LABS.length} labs, ${LABS.filter(l => labDone(l.id)).length} open so far. The later ones have three levels: guided, with hints, and blind. The attack labs end with a repair.`))), h('div', { class: 'labboard' }, LABS.map(labCard)), h('div', { class: 'wrap after' }, h('a', { class: 'labcta', href: '#bounty' }, h('div', {}, h('span', {}, 'No hints'), h('b', {}, 'Chai Cart'), h('p', {}, 'Six bugs, one report form, and a host you must leave alone.')), icon('right')))) });

export function glossaryView() {
  const list = h('dl', { class: 'gloss' }), n = h('p', { class: 'dim', role: 'status' });
  const inp = h('input', { type: 'search', placeholder: 'Find a term', 'aria-label': 'Find a term', on: { input: () => paint() } });
  const paint = () => { const q = inp.value.toLowerCase().trim(), hit = Object.entries(TERMS).sort((a, b) => a[0] < b[0] ? -1 : 1).filter(([k, v]) => !q || k.includes(q) || v.toLowerCase().includes(q)); n.textContent = `${hit.length} terms`; clear(list, hit.map(([k, v]) => h('div', { id: 'g-' + k.replace(/\W+/g, '-') }, h('dt', {}, pretty(k)), h('dd', {}, v)))); }; paint();
  return { root: h('div', { class: 'tint' }, h('header', { class: 'page-head' }, h('div', { class: 'wrap' }, h('h1', {}, 'Glossary'), h('p', { class: 'lede' }, 'Every special word in the course, in one plain sentence or two. In lessons, tap an underlined word to see it in place.'), inp)), h('div', { class: 'wrap' }, n, list)) };
}
const UP = new Set('aes api aslr cia cidr cors csp csrf ctf cve cvss cwe dns http https idor jwt mfa nat nx owasp rsa siem sql ssh ssrf suid tcp tls udp xor xss'.split(' '));
UP.add('iam'); const caps = k => { const t = k.split(' ').map(w => UP.has(w) ? w.toUpperCase() : w).join(' '); return t[0].toUpperCase() + t.slice(1); };
export const pretty = k => k === 'owasp top 10' ? 'OWASP Top 10' : ({ argon2id: 'Argon2id', kerberos: 'Kerberos', docker: 'Docker', 'active directory': 'Active Directory' })[k] || caps(k);

function coder() {
  const a = h('textarea', { rows: 3, class: 'mono', 'aria-label': 'Input', spellcheck: 'false' }), out = h('pre', { class: 'res', tabindex: 0 }, ''); a.value = 'admin:letmein';
  const u8 = t => new TextEncoder().encode(t), txt = b => new TextDecoder().decode(b), F = { 'Base64 encode': t => btoa(String.fromCharCode(...u8(t))), 'Base64 decode': t => txt(Uint8Array.from(atob(t.trim().replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))), 'URL encode': encodeURIComponent, 'URL decode': decodeURIComponent, 'Hex encode': t => [...u8(t)].map(b => b.toString(16).padStart(2, '0')).join(' '), 'Hex decode': t => { const c = t.replace(/0x|\s/g, ''); if (!/^([0-9a-f]{2})+$/i.test(c)) throw 0; return txt(Uint8Array.from(c.match(/../g), x => parseInt(x, 16))); }, 'HTML encode': t => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`) };
  return h('div', { class: 'panel' }, h('h3', {}, 'Encoder and decoder'), a, h('div', { class: 'chips' }, Object.entries(F).map(([k, f]) => h('button', { type: 'button', on: { click: () => { try { out.textContent = f(a.value); } catch { out.textContent = `That input is not valid for "${k}".`; } } } }, k))), out);
}
function subnetTool() {
  const out = h('dl', { class: 'facts' }, h('dt', {}, 'Network'), h('dd', {}, '192.168.56.0/24')); const f = v => { const m = v.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)\/(\d+)$/); if (!m || m.slice(1, 5).some(x => +x > 255) || +m[5] > 32) { clear(out, h('dt', {}, 'Problem'), h('dd', {}, 'Write it like 10.0.0.20/28')); return; } const p = +m[5], n = toInt(m.slice(1, 5).join('.')), N = net(n, p), L = last(n, p); clear(out, [['Network', `${toIp(N)}/${p}`], ['Mask', p ? mask(p) : '0.0.0.0'], ['First host', toIp(p < 31 ? N + 1 : N)], ['Last host', toIp(p < 31 ? L - 1 : L)], ['Broadcast', p < 31 ? toIp(L) : 'none'], ['Hosts', (p < 31 ? 2 ** (32 - p) - 2 : 2 ** (32 - p)).toLocaleString('en')]].map(([a, b]) => [h('dt', {}, a), h('dd', {}, b)])); };
  return h('div', { class: 'panel' }, h('h3', {}, 'Subnet calculator'), answerForm({ label: 'Address and prefix', button: 'Work it out', value: '192.168.56.20/24', act: 'subnet', onSubmit: f }), out);
}
export function toolsView() {
  const sheets = SHEETS.map(x => h('section', { class: 'sheet', id: 's-' + x.id }, h('h3', {}, x.title), x.note && h('p', {}, x.note), h('dl', {}, x.rows.map(([c, t]) => h('div', {}, h('dt', {}, h('code', {}, c), h('button', { type: 'button', class: 'copy', 'aria-label': 'Copy ' + c, on: { click: async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(c); b.textContent = 'Copied'; } catch { b.textContent = 'Select it'; } setTimeout(() => { b.textContent = 'Copy'; }, 1300); } } }, 'Copy')), h('dd', {}, t))))));
  const inp = h('input', { type: 'search', placeholder: 'Filter the cheat sheets', 'aria-label': 'Filter the cheat sheets', on: { input: () => { const q = inp.value.toLowerCase(); for (const x of sheets) { let any = false; for (const d of $$('dl > div', x)) { const ok = d.textContent.toLowerCase().includes(q); d.hidden = !ok; any ||= ok; } x.hidden = !any; } } } });
  return { root: h('div', { class: 'tools' }, h('header', { class: 'page-head' }, h('div', { class: 'wrap' }, h('h1', {}, 'Tools'), h('p', { class: 'lede' }, 'Small helpers that run on your device, cheat sheets to keep open, and good places to practise next.'))),
    h('div', { class: 'wrap' }, h('section', { class: 'util' }, coder(), subnetTool(), h('div', { class: 'panel wide' }, h('h3', {}, 'CVSS 3.1 calculator'), calculator())), h('div', { class: 'sheet-h' }, h('h2', {}, 'Cheat sheets'), inp), h('div', { class: 'sheets' }, sheets), h('h2', {}, 'Where to practise next'), h('p', {}, 'All of these are built for practice and have a free way in. What is free can change, so check each site.'), h('ul', { class: 'places' }, PLACES.map(([n, u, t]) => h('li', {}, h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, n, icon('out')), h('p', {}, t)))))) };
}
export function progressView(nav) {
  const t = totals(), key = bigKey((m, click) => { key.mark(m.n); if (click) nav('m-' + m.n); }), labs = LABS.filter(l => labDone(l.id)).length;
  const ta = h('textarea', { rows: 4, class: 'mono', 'aria-label': 'Progress text', spellcheck: 'false', 'data-act': 'io' }), msg = h('p', { class: 'dim', role: 'status' });
  const wipe = h('button', { type: 'button', class: 'btn ghost', on: { click: () => { if (wipe.dataset.sure) { P.resetAll(); nav('progress', true); } else { wipe.dataset.sure = 1; wipe.textContent = 'Press again to erase everything'; } } } }, 'Erase my progress');
  return { root: h('div', {}, h('header', { class: 'page-head field' }, h('div', { class: 'wrap' }, h('h1', {}, t.done ? 'Your key' : 'A blank key'), h('p', { class: 'lede' }, t.done === t.all ? 'Every cut is made. This key opens things.' : t.done ? 'Each lesson you finish cuts it a little deeper.' : 'Finish a lesson and the first cut appears.')), h('div', { class: 'key-scroll wrap', tabindex: 0, role: 'region', 'aria-label': 'Your key' }, key.svg)),
    h('div', { class: 'wrap prog' }, h('dl', { class: 'tally' }, [['Lessons', t.done, t.all], ['Labs open', labs, LABS.length], ['Bounty reports', Object.keys(P.bounty().reports).length, 6], ['Bounty points', bountyScore(), null]].map(([n, a, b]) => h('div', {}, h('dt', {}, n), h('dd', {}, h('b', {}, a), b != null ? h('span', {}, ` of ${b}`) : null)))),
      h('ul', { class: 'pm' }, MODULES.map(m => { const bar = h('i'); bar.style.inlineSize = moduleDone(m) * 100 + '%'; return h('li', { 'data-m': m.n }, h('a', { href: '#m-' + m.n }, m.title), h('span', { class: 'pbar', 'aria-hidden': 'true' }, bar), h('small', {}, `${m.lessons.filter(l => P.lessonDone(l.id)).length}/${m.lessons.length}`)); })),
      h('section', { class: 'io' }, h('h2', {}, 'Move to another device'), h('p', {}, P.canSave() ? 'Your progress lives only in this browser. Copy it out as text, then paste it in somewhere else.' : 'This browser is blocking storage, so progress will be lost when you close the page. Copy it out to keep it.'), ta, h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', 'data-act': 'export', on: { click: async () => { ta.value = P.exportText(); ta.select(); try { await navigator.clipboard.writeText(ta.value); msg.textContent = 'Copied. Paste it somewhere safe.'; } catch { msg.textContent = 'Select the text above and copy it.'; } } } }, 'Copy my progress'), h('button', { type: 'button', class: 'btn ghost', 'data-act': 'import', on: { click: () => { try { P.importText(ta.value); nav('progress', true); say('Progress loaded'); } catch (e) { msg.textContent = e.message; } } } }, 'Load the text above'), wipe), msg))) };
}
