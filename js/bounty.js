import { h, clear, icon, say } from './dom.js';
import { requestEditor } from './labs/http.js';
import { newShop, TEMPLATES, BUGS, RUBRIC, grade } from './chaicart.js';
import { calculator, rating } from './cvss.js';
import * as P from './progress.js';

const FINE = 50;
export const bountyScore = () => { const b = P.bounty(); return Object.values(b.reports).reduce((a, x) => a + x, 0) - b.penalties; };
const field = (name, label, hint, rows) => h('label', { class: 'fld' }, h('span', {}, label), h('small', {}, hint), rows ? h('textarea', { name, rows, 'data-act': 'rep-' + name }) : h('input', { name, 'data-act': 'rep-' + name, autocomplete: 'off' }));

export function bountyView() {
  const send = newShop(), score_ = h('div', { class: 'bscore' }), evidence = [], note = h('div', { class: 'ev-note', role: 'status' });
  const paint = () => { const b = P.bounty(); clear(score_, h('b', {}, bountyScore()), h('span', {}, 'points'), h('p', {}, `${Object.keys(b.reports).length} of 6 bugs reported`), b.penalties ? h('p', { class: 'no' }, `${b.penalties} lost for testing out of scope`) : null); };
  const sel = h('select', { name: 'ev', 'data-act': 'rep-ev' }, h('option', { value: '' }, 'Choose a request from your history'));
  const ed = requestEditor({ templates: TEMPLATES, send, onExchange: x => {
    const tag = `#${x.n} ${x.req.method} ${x.req.host.split('.')[0]}${x.req.path} (${x.res.status})`; const hit = Object.keys(BUGS).find(k => BUGS[k].seen(x));
    evidence.push({ n: x.n, hit }); sel.append(h('option', { value: x.n }, tag)); clear(note);
    if (x.res.out) { P.penalise(FINE); paint(); clear(note, h('div', { class: 'miss' }, h('p', {}, h('strong', {}, `Out of scope. ${FINE} points gone. `), 'The programme page lists pay.chaicart.example as off limits, because it belongs to another company. Chai Cart cannot give you permission to test it. In real life this can end your place in a programme, and it may be a crime.'))); say('Out of scope'); }
    else if (hit) { const fresh = !P.bounty().found[hit]; P.setFound(hit); if (fresh) clear(note, h('div', { class: 'win' }, h('p', {}, h('strong', {}, 'That answer is worth a second look. '), `Request #${x.n} shows something this shop should not allow. Work out what it is, then write it up below.`))); }
  } });
  const cv = { s: 0, v: '' }; const result = h('div', { class: 'graded', 'aria-live': 'polite' });
  const form = h('form', { class: 'report', on: { submit: e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(form)), ev = evidence.find(x => x.n === +d.ev);
    if (!ev) { clear(result, h('p', { class: 'miss' }, 'Attach the request that proves it. A report with no evidence is closed.')); return; }
    if (!ev.hit) { clear(result, h('p', { class: 'miss' }, 'We repeated that request and saw normal behaviour. Closed as "not applicable". Send the request that shows the problem itself.')); return; }
    const g = grade(ev.hit, { ...d, rating: rating(cv.s) }), b = BUGS[ev.hit], m = b.model, was = P.bounty().reports[ev.hit] || 0; P.setReport(ev.hit, g.pts); paint();
    clear(result, h('h3', {}, `${g.pct} out of 100: ${b.name}`), h('p', {}, was ? `Your best score for this bug is now ${Math.max(was, g.pts)} points.` : `Accepted. You earned ${g.pts} of ${b.pts} points.`),
      h('ul', { class: 'rub' }, RUBRIC.map(([k, n, , w]) => h('li', { class: g.out[k][0] === 1 ? 'ok' : g.out[k][0] ? 'mid' : 'no' }, h('b', {}, `${n}  ${Math.round(g.out[k][0] * w)}/${w}`), ' ', g.out[k][1]))),
      h('p', { class: 'dim' }, 'A simple program graded this. It looks for key words and structure, so treat the score as a guide and the model report as the better teacher.'),
      h('details', { class: 'sol' }, h('summary', {}, 'Compare with the model report'), h('dl', { class: 'model' }, [['Title', m.title], ['Steps', m.steps], ['Impact', m.impact], ['Fix', m.fix], ['Severity', `${m.sev}\nCVSS:3.1/${b.vec}`]].map(([k, t]) => [h('dt', {}, k), h('dd', {}, t)]))));
    result.scrollIntoView({ block: 'nearest' });
  } } },
  h('label', { class: 'fld' }, h('span', {}, 'Evidence'), h('small', {}, 'The request that shows the bug'), sel), field('title', 'Title', 'What is wrong, and where'), field('steps', 'Steps to repeat it', 'Number them. Say what you sent and what came back', 6), field('impact', 'Impact', 'Who is harmed, and how', 3), field('fix', 'Suggested fix', 'What should the server do?', 3),
  h('div', { class: 'fld' }, h('span', {}, 'Severity'), h('small', {}, 'CVSS 3.1 works the number out from your answers'), calculator((s, v) => { cv.s = s; cv.v = v; })), h('button', { class: 'btn big', type: 'submit', 'data-act': 'rep-go' }, 'Submit the report'));

  paint();
  return h('article', { class: 'bounty' },
    h('header', { class: 'b-head' }, h('div', {}, h('p', { class: 'b-kind' }, 'Mock bug bounty'), h('h1', {}, 'Chai Cart'), h('p', { class: 'lede' }, 'A made-up shop has invited you to test it. Six bugs are hidden in its pages and API. Find them, then write reports that someone could act on.')), score_),
    h('section', { class: 'b-prog', 'aria-labelledby': 'prog' }, h('h2', { id: 'prog' }, 'Programme rules'),
      h('div', { class: 'b-cols' },
        h('div', {}, h('h3', {}, 'In scope'), h('ul', { class: 'scope in' }, h('li', {}, h('code', {}, 'www.chaicart.example')), h('li', {}, h('code', {}, 'api.chaicart.example')))),
        h('div', {}, h('h3', {}, 'Out of scope'), h('ul', { class: 'scope out' }, h('li', {}, h('code', {}, 'pay.chaicart.example'), ' It belongs to a payment company.')), h('p', {}, `Testing it costs ${FINE} points each time.`)),
        h('div', {}, h('h3', {}, 'Rules'), h('ul', {}, h('li', {}, 'You are Mira, user 31. Use only her account.'), h('li', {}, 'Stop as soon as you have proof. Read one record, not all of them.'), h('li', {}, 'Do not open links or use tokens that belong to others.'))),
        h('div', {}, h('h3', {}, 'Rewards'), h('p', {}, 'Each bug is worth 80 to 150 points. The quality of your report decides how many of them you get.')))),
    h('p', { class: 'box law' }, h('strong', {}, 'In real life, '), 'this page is your permission. With no programme page and no written permission, the same requests can be a crime, even if you mean well. ', h('a', { href: '#l-start-law' }, 'Read the law lesson'), '.'),
    h('section', { 'aria-labelledby': 'desk' }, h('h2', { id: 'desk' }, 'Your desk'), h('div', { class: 'panel' }, ed.root, note)),
    h('section', { class: 'b-report', 'aria-labelledby': 'rep' }, h('div', {}, h('h2', { id: 'rep' }, 'Write the report'), form, result),
      h('aside', {}, h('h3', {}, 'How it is graded'), h('ul', { class: 'rubric' }, RUBRIC.map(([, n, d, w]) => h('li', {}, h('b', {}, w), h('span', {}, h('strong', {}, n), d)))), h('p', {}, h('a', { href: '#l-bounty-report' }, 'How to write a good report')), h('button', { type: 'button', class: 'linkish', on: { click: () => { P.resetBounty(); paint(); clear(result); clear(note); } } }, 'Reset my bounty score'))));
}
