import { h, clear, icon, s, reduced } from './dom.js';
import { MODULES } from './course.js';
import { LABS } from './labs/index.js';
import { pinRow } from './lock.js';
import { lockHero } from './lock.js';
import { bigKey } from './key.js';
import { glyph } from './glyphs.js';
import { query } from './labs/sqlengine.js';
import { DB, loginParts, sqlLine } from './labs/sqli.js';
import * as P from './progress.js';
import { byId } from './course.js';

export const labCard = l => h('a', { class: 'labcell', 'data-m': byId.get(l.lesson).module.n, href: '#lab-' + l.id }, glyph(l.id), h('div', {}, h('h3', {}, l.title), h('p', {}, l.line)), h('div', { class: 'labcell-foot' }, pinRow(l.steps, i => P.labSteps(l.id).includes(i)), h('span', {}, P.labSteps(l.id).length ? `${P.labSteps(l.id).length} of ${l.steps}` : `${l.steps} steps, ${l.mins} min`)));

function demo() {
  let fixed = false; const line = h('div'), out = h('div', { class: 'demo-out', role: 'status' });
  const inp = h('input', { type: 'text', value: 'asha', 'aria-label': 'Name', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'data-act': 'demo', on: { input: () => paint() } });
  const sw = h('button', { type: 'button', class: 'switch', role: 'switch', 'aria-checked': 'false', 'data-act': 'demo-fix', on: { click: () => { fixed = !fixed; sw.setAttribute('aria-checked', fixed); paint(); } } }, h('i'), h('span', {}, 'Repair the code'));
  const paint = () => {
    let r; const u = inp.value;
    if (fixed) { clear(line, h('pre', { class: 'sql' }, h('span', { class: 'sq-own' }, 'SELECT id, name, role FROM users WHERE name = ? AND password = ?'), '\n', h('span', { class: 'sq-dead' }, 'values  '), h('span', { class: 'sq-data' }, JSON.stringify([u, '']))));
      r = query(DB, 'SELECT id, name, role FROM users WHERE name = ? AND password = ?', [u, '']); }
    else { clear(line, sqlLine(loginParts(u, ''))); try { r = query(DB, loginParts(u, '').map(x => x.t).join('')); } catch (e) { r = { err: e.message }; } }
    out.className = 'demo-out ' + (r.rows?.length ? 'open' : 'shut');
    clear(out, h('b', {}, r.err ? 'Database error' : r.rows.length ? `Signed in as ${r.rows[0][1]}` : 'Refused'), h('span', {}, r.err ? 'Your quote mark broke the query. That is the first clue.' : r.rows.length ? 'No password was typed. The red part of your text became code.' : fixed ? 'Your text travels apart from the query now, so it stays text.' : 'Wrong password. So far, so good.'));
  };
  const type = async t => { if (reduced()) { inp.value = t; paint(); return; } inp.value = ''; for (const c of t) { if (!inp.isConnected) return; inp.value += c; paint(); await new Promise(z => setTimeout(z, 55)); } };
  paint();
  return h('div', { class: 'demo' }, h('div', { class: 'demo-in' }, h('label', {}, h('span', {}, 'Name'), inp), h('div', { class: 'demo-btns' }, h('button', { type: 'button', class: 'btn', 'data-act': 'demo-attack', on: { click: () => type("admin' --") } }, 'Break in as admin'), sw)), h('div', { class: 'demo-res' }, h('p', { class: 'lbl' }, 'What the database is told'), line, out));
}

function pace(total) {
  const out = h('p', { class: 'pace-out' }), r = h('input', { type: 'range', min: 1, max: 12, value: 2, 'aria-label': 'Hours a week', on: { input: () => paint() } });
  const paint = () => { const w = Math.ceil(total / 60 / +r.value); clear(out, h('b', {}, w), ` week${w === 1 ? '' : 's'} at `, h('b', {}, r.value), ` hour${r.value === '1' ? '' : 's'} a week`); };
  paint(); return h('div', { class: 'pace' }, out, r, h('p', { class: 'dim' }, `Counted from the real length of this course: about ${Math.round(total / 60)} hours of lessons and labs. Practice on top of that is where most of the skill comes from.`));
}

export function homeView(nav) {
  const lessons = MODULES.flatMap(m => m.lessons), total = lessons.reduce((a, l) => a + l.mins, 0) + LABS.reduce((a, l) => a + l.mins, 0);
  const last = P.get().last, resume = last && lessons.find(l => l.id === last), start = resume || lessons[0]; let lock;
  const go = h('a', { class: 'btn big', href: '#l-' + start.id }, resume ? 'Carry on' : 'Start lesson 1', icon('right'));
  lock = lockHero({
    copy: [h('h1', {}, h('span', {}, h('i', {}, 'Take it apart.')), ' ', h('span', {}, h('i', { css: { '--d': '120ms' } }, 'Then fix it.'))), h('p', { class: 'hero-sub' }, `Learn security from zero. ${lessons.length} lessons from first steps to expert, ${LABS.length} labs that run in this page, and a mock bug bounty. Free, with no account.`), h('div', { class: 'hero-btns' }, go, h('button', { type: 'button', class: 'btn line big', 'data-act': 'use-key', on: { click: () => lock.useKey() } }, icon('key'), 'Use the key'))],
    inside: [h('h2', {}, 'It opened.'), h('p', {}, 'Every pin reached the red line, the ', h('strong', {}, 'shear line'), ', and nothing held the lock shut any more. Security is a lot like this. You find the one line that everything depends on.'), h('a', { class: 'btn big', href: '#l-' + start.id }, resume ? `Carry on: ${start.title}` : 'Start lesson 1', icon('right'))],
  });

  const pane = h('div', { class: 'key-pane', 'aria-live': 'polite' }); const key = bigKey((m, click) => { if (click) { nav('m-' + m.n); return; } pick(m); });
  const keySec = h('section', { class: 'sec field s-key', 'aria-labelledby': 'h-key' }); const pick = m => { if (keySec.dataset.m === String(m.n)) return; keySec.dataset.m = m.n; key.mark(m.n); clear(pane, h('div', {}, h('p', { class: 'kp-n' }, `Module ${m.n}`), h('h3', {}, m.title), h('p', {}, m.blurb), h('a', { class: 'btn', href: '#m-' + m.n }, 'Open the module')), h('ol', {}, m.lessons.map(l => h('li', { class: P.lessonDone(l.id) ? 'done' : '' }, h('a', { href: '#l-' + l.id }, l.title), h('span', {}, `${l.mins} min`))))); };
  pick(start.module);

  const root = h('div', { class: 'home' }, lock.root,
    h('section', { class: 'sec ink s-demo', 'data-m': 6, 'aria-labelledby': 'h-demo' }, h('div', { class: 'wrap' }, h('div', { class: 'sec-head' }, h('h2', { id: 'h-demo' }, 'Break in. See why. Repair it.'), h('p', {}, 'Every attack lab here ends with the repair. This one is live, so try it.')), demo())),
    (keySec.append(h('div', { class: 'wrap' }, h('div', { class: 'sec-head' }, h('h2', { id: 'h-key' }, 'Every module is a cut'), h('p', {}, 'The first twelve modules each cut the key. Your key starts blank, and finishing lessons cuts it deeper.')), h('div', { class: 'key-scroll', tabindex: 0, role: 'region', 'aria-label': 'Module key' }, key.svg), pane)), keySec),
    h('section', { class: 'sec s-labs', 'aria-labelledby': 'h-labs' }, h('div', { class: 'wrap' }, h('div', { class: 'sec-head' }, h('h2', { id: 'h-labs' }, `${LABS.length} things to open`), h('p', {}, 'No downloads and no virtual machine. They run on a phone, and they never touch a real system.'))), h('div', { class: 'labboard' }, LABS.map(labCard))),
    h('section', { class: 'sec ink s-bounty', 'data-m': 10, 'aria-labelledby': 'h-bounty' }, h('div', { class: 'wrap split' }, h('div', {}, h('h2', { id: 'h-bounty' }, 'Then try it with no hints'), h('p', {}, 'Chai Cart is a made-up shop with six real kinds of bug. You get a programme page, a request editor and a blank report. Test the wrong host and it costs you points, which is far cheaper than what it costs in real life.'), h('a', { class: 'btn big', href: '#bounty' }, 'Open the programme', icon('right'))),
      h('a', { class: 'ticket', href: '#bounty', 'aria-label': 'Chai Cart programme' }, h('div', { class: 'tk-top' }, h('b', {}, 'Chai Cart'), h('span', {}, 'Mock programme')), h('dl', {}, h('dt', {}, 'In scope'), h('dd', {}, 'www.chaicart.example', h('br'), 'api.chaicart.example'), h('dt', {}, 'Out of scope'), h('dd', { class: 'strike' }, 'pay.chaicart.example'), h('dt', {}, 'Rewards'), h('dd', {}, '80 to 150 points a bug')), h('div', { class: 'tk-pins' }, pinRow(6, i => i < Object.keys(P.bounty().reports).length))))),
    h('section', { class: 'sec s-honest', 'aria-labelledby': 'h-honest' }, h('div', { class: 'wrap split' }, h('div', {}, h('h2', { id: 'h-honest' }, 'What this will not do'), h('p', {}, 'A website alone will not make you a professional. This one takes you to a solid junior level: you will know how common attacks work, how to repair them, and how to write about them clearly.'), h('p', {}, 'After that you need practice on other platforms, projects of your own, and people to learn from. The last module is a 12-month plan for exactly that.'), h('p', {}, h('a', { href: '#m-12' }, 'See the plan'))), pace(total))),
  );
  return { root, destroy: () => lock.destroy(), full: true };
}
