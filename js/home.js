import { h, clear, icon, reduced } from './dom.js';
import { MODULES } from './course.js';
import { LABS, lab } from './labs/index.js';
import { lockBench } from './lock.js';
import { LEVELS, bandHead, board, hours, levelFacts, levelMods, lessonCount } from './parts.js';
import { query } from './labs/sqlengine.js';
import { DB, loginParts, sqlLine } from './labs/sqli.js';
import * as P from './progress.js';

// A login you can break into and then repair. The query on the left is really run.
function demo() {
  let fixed = false; const line = h('div', { class: 'demo-q' }), who = h('b'), why = h('p'), out = h('div', { class: 'demo-out', role: 'status' }, who, why);
  const inp = h('input', { type: 'text', class: 'mono', value: 'asha', 'aria-label': 'Name', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'data-act': 'demo', on: { input: () => paint() } });
  const sw = h('button', { type: 'button', class: 'switch', role: 'switch', 'aria-checked': 'false', 'data-act': 'demo-fix', on: { click: () => { fixed = !fixed; sw.setAttribute('aria-checked', fixed); paint(); } } }, h('i'), h('span', {}, 'Repair the code'));
  const paint = () => {
    let r; const u = inp.value;
    if (fixed) { clear(line, h('pre', { class: 'sql', tabindex: 0, 'aria-label': 'The query the server builds' }, h('span', { class: 'sq-own' }, 'SELECT id, name, role FROM users WHERE name = ? AND password = ?'), '\n\n', h('span', { class: 'sq-dead' }, 'values  '), h('span', { class: 'sq-data' }, JSON.stringify([u, '']))));
      r = query(DB, 'SELECT id, name, role FROM users WHERE name = ? AND password = ?', [u, '']); }
    else { clear(line, sqlLine(loginParts(u, ''))); try { r = query(DB, loginParts(u, '').map(x => x.t).join('')); } catch (e) { r = { err: e.message }; } }
    const into = !!r.rows?.length; out.className = 'demo-out ' + (into ? 'open' : 'shut');
    who.textContent = r.err ? 'Database error' : into ? `Signed in as ${r.rows[0][1]}` : 'Refused';
    why.textContent = r.err ? 'Your quote mark broke the query. That is the first clue.' : into ? 'No password was typed. The orange part of your text became code.' : fixed ? 'Your text travels apart from the query now, so it stays text.' : 'Wrong password. So far, so good.';
  };
  let turn = 0; const type = async t => { const my = ++turn; if (reduced()) { inp.value = t; paint(); return; } inp.value = ''; for (const c of t) { if (!inp.isConnected || my !== turn) return; inp.value += c; paint(); await new Promise(z => setTimeout(z, 55)); } };
  paint();
  return h('div', { class: 'demo' },
    h('div', { class: 'demo-fig' }, h('p', { class: 'chip' }, 'What the database is told'), line, out),
    h('div', { class: 'demo-side' }, h('label', { class: 'fld' }, h('span', {}, 'Name'), inp), h('p', { class: 'dim' }, 'The password box is empty.'), h('button', { type: 'button', class: 'btn', 'data-act': 'demo-attack', on: { click: () => type("admin' --") } }, 'Break in as admin'), sw, h('p', {}, h('a', { href: '#l-web-sqli' }, 'How this works')))); 
}

function pace(total) {
  const n = h('dd', { class: 'big' }), out = h('output'), r = h('input', { type: 'range', min: 1, max: 12, value: 2, 'data-act': 'pace', 'aria-label': 'Time you have each week', on: { input: () => paint() } });
  const paint = () => { const w = Math.ceil(total / 60 / +r.value), u = `${r.value} hour${r.value === '1' ? '' : 's'}`; n.textContent = `${w} week${w === 1 ? '' : 's'}`; out.textContent = u; r.setAttribute('aria-valuetext', `${u} a week, ${w} weeks`); };
  paint(); return h('div', { class: 'pace' }, h('dl', { class: 'stats one' }, h('div', {}, h('dt', {}, 'To finish the course'), n)), h('label', { class: 'rng' }, h('span', {}, 'Time you have each week'), out, r), h('p', { class: 'dim' }, `Counted from the real length of this course: ${hours(total)} of lessons and labs. Most of the skill comes from the practice you do on top of that.`));
}

const FIRST = ['terminal', 'packets', 'sqli', 'crypto', 'stack', 'web-server'];
export function homeView() {
  const lessons = MODULES.flatMap(m => m.lessons), total = lessons.reduce((a, l) => a + l.mins, 0) + LABS.reduce((a, l) => a + l.mins, 0);
  const last = P.get().last, resume = last && lessons.find(l => l.id === last), start = resume || lessons[0], bench = lockBench();
  const root = h('div', { class: 'home' },
    h('header', { class: 'page-head hero' }, h('h1', {}, 'Take it apart.', h('br'), 'Then fix it.'),
      h('div', { class: 'head-side' }, h('p', { class: 'lede' }, 'A free course in security, from your first Linux command to advanced attacks and the repairs that stop them. You learn with your hands. The lock below has a real flaw. Lift its pins and find it.'),
        h('div', { class: 'row' }, h('a', { class: 'btn big', href: '#l-' + start.id }, resume ? 'Carry on' : 'Start lesson 1'), h('a', { class: 'btn line big', href: '#learn' }, 'See the course')))),
    bench.root,
    h('section', { class: 'band', 'aria-labelledby': 'h-leak' }, h('div', { class: 'band-head' }, h('h2', { id: 'h-leak' }, 'Software leaks the same way'),
      h('div', {}, h('p', {}, 'A lock that confirms one pin at a time can be beaten one pin at a time. Some websites confirm ', h('a', { href: '#l-crypto-padding' }, 'one byte of a secret message'), ' at a time. Some password checks take a little longer for each ', h('a', { href: '#l-crypto-timing' }, 'letter you get right'), '.'), h('p', {}, 'A longer secret does not help. The repair is the same as for the lock: give nothing away until the whole answer is right.')))),
    h('section', { class: 'band', 'aria-labelledby': 'h-map' }, bandHead('h-map', 'From zero to advanced', `${MODULES.length} modules and ${lessons.length} short lessons. Start at the top if you are new, or open the part you need.`),
      h('div', { class: 'map' }, LEVELS.map(([name]) => h('div', {}, h('h3', {}, name), h('p', { class: 'dim' }, levelFacts(name)), h('ol', {}, levelMods(name).map(m => h('li', {}, h('a', { href: '#m-' + m.n }, h('span', { class: 'map-n' }, m.n), h('span', {}, m.title), h('small', {}, lessonCount(m)))))))))),
    h('section', { class: 'band flush', 'aria-labelledby': 'h-demo' }, bandHead('h-demo', 'Break in. See why. Repair it.', 'Every attack lab here ends with the repair. This one is live, so try it.'), demo()),
    h('section', { class: 'band flush', 'aria-labelledby': 'h-labs' }, bandHead('h-labs', `${LABS.length} labs, nothing to install`, 'They run inside this page, on a phone or an old laptop, and they never touch a real system. Here are six of them.'), board(FIRST.map(lab)), h('p', { class: 'band-end' }, h('a', { class: 'btn line', href: '#labs' }, `See all ${LABS.length} labs`))),
    h('section', { class: 'band', 'aria-labelledby': 'h-bounty' }, h('div', { class: 'split' }, h('div', {}, h('h2', { id: 'h-bounty' }, 'Then try it with no hints'), h('p', {}, 'Chai Cart is a made-up shop with six real kinds of bug. You get a programme page, a request editor and a blank report. Test the wrong host and it costs you points, which is far cheaper than what it costs in real life.'), h('a', { class: 'btn', href: '#bounty' }, 'Open the programme')),
      h('dl', { class: 'terms' }, h('div', {}, h('dt', {}, 'In scope'), h('dd', {}, 'www.chaicart.example', h('br'), 'api.chaicart.example')), h('div', {}, h('dt', {}, 'Out of scope'), h('dd', { class: 'strike' }, 'pay.chaicart.example')), h('div', {}, h('dt', {}, 'Rewards'), h('dd', {}, '80 to 150 points a bug')), h('div', {}, h('dt', {}, 'Reported'), h('dd', {}, `${Object.keys(P.bounty().reports).length} of 6 bugs`))))),
    h('section', { class: 'band', 'aria-labelledby': 'h-honest' }, h('div', { class: 'split' }, h('div', {}, h('h2', { id: 'h-honest' }, 'What this will not do'), h('p', {}, 'A website alone will not make you a professional. This one teaches you how common and advanced attacks work, how to repair them, and how to write about them clearly.'), h('p', {}, 'After that you need practice on other platforms, projects of your own, and people to learn from. ', h('a', { href: '#m-12' }, 'Module 12 is a plan for the first twelve months'), '.')), pace(total))));
  return { root, destroy: () => bench.destroy() };
}
