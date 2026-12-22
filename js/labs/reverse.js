import { h, clear } from '../dom.js';
import { answerForm, choices } from './index.js';

// A made-up processor with two registers. [op, a, b, comment]
export const CODE = [
  ['len', 'r0', 'serial', 'r0 = number of characters'], ['cmp', 'r0', 8, 'compare r0 with 8'], ['jne', 'fail', null, 'if not equal, go to fail'],
  ['load', 'r1', 0, 'r1 = character 0'], ['cmp', 'r1', 0x50, "0x50 is 'P'"], ['jne', 'fail'],
  ['load', 'r1', 1, 'r1 = character 1'], ['xor', 'r1', 0x2a, 'flip some bits'], ['cmp', 'r1', 0x63, ''], ['jne', 'fail'],
  ['load', 'r1', 2, 'r1 = character 2'], ['add', 'r1', 5, ''], ['cmp', 'r1', 0x53, "0x53 is 'S'"], ['jne', 'fail'],
  ['load', 'r1', 3, 'r1 = character 3'], ['cmp', 'r1', 0x2d, "0x2d is '-'"], ['jne', 'fail'],
  ['mov', 'r0', 0, 'start a total at 0'], ['digit', 'r0', 4, 'r0 = r0 + digit at 4'], ['digit', 'r0', 5, 'r0 = r0 + digit at 5'], ['digit', 'r0', 6, 'r0 = r0 + digit at 6'], ['digit', 'r0', 7, 'r0 = r0 + digit at 7'],
  ['cmp', 'r0', 22, 'compare the total with 22'], ['jne', 'fail'], ['load', 'r0', 4, 'r0 = character 4'], ['load', 'r1', 7, 'r1 = character 7'], ['cmp', 'r0', 'r1', 'compare them'], ['jne', 'fail'], ['ok', null, null, 'serial accepted'],
];
export function machine(serial) {
  const m = { pc: 0, r0: 0, r1: 0, eq: false, done: null };
  m.step = () => {
    if (m.done) return; const [op, a, b] = CODE[m.pc]; const v = x => typeof x === 'string' ? m[x] : x, ch = i => serial.charCodeAt(i) || 0; let j = m.pc + 1;
    if (op === 'len') m[a] = serial.length; else if (op === 'load') m[a] = ch(b); else if (op === 'mov') m[a] = b; else if (op === 'xor') m[a] ^= b; else if (op === 'add') m[a] += b; else if (op === 'digit') { const d = ch(b) - 48; if (d < 0 || d > 9) { m.done = 'fail'; return; } m[a] += d; } else if (op === 'cmp') m.eq = m[a] === v(b); else if (op === 'jne') { if (!m.eq) { m.done = 'fail'; return; } } else if (op === 'ok') { m.done = 'ok'; return; } m.pc = j;
  }; m.run = () => { for (let i = 0; i < 99 && !m.done; i++) m.step(); return m; }; return m;
}
const hx = n => '0x' + n.toString(16).padStart(2, '0');
const f = v => [['fill', 'serial', v], ['click', 'try']], a = v => [['fill', 'answer', v], ['click', 'answer-go']];
export default {
  steps: [
    { title: 'How long is it?', brief: 'You have a program that accepts or refuses a serial number, and no source code. Below is its check in a simple assembly language. Each line does one tiny thing.\n\n`cmp` compares two values. `jne fail` jumps to the failure message when they were **n**ot **e**qual.\n\nHow many characters must the serial have?', hints: ['Read the first three lines.', '`len` puts the length in `r0`. What is `r0` compared with?', 'It is compared with 8.'], solution: 'Lines 0 to 2 refuse anything that is not **8** characters.', answer: a('8'), wrong: a('10') },
    { title: 'The first four characters', brief: 'Lines 3 to 16 test one character at a time. Two are compared directly. Two are changed first, so you must undo the change.\n\nWhat are the four characters? Letters are stored as numbers: `A` is 0x41, `B` is 0x42 and so on up to `Z` at 0x5a.', hints: ['Character 0 is `P`. Character 3 is `-`.', 'XOR undoes itself: `0x63 xor 0x2a` gives the original. That is 0x49.', '0x49 is `I`. For character 2, `0x53 − 5` is 0x4e, which is `N`.'], solution: '`P`, then 0x63 xor 0x2a = 0x49 = `I`, then 0x53 − 5 = 0x4e = `N`, then `-`. Together: **PIN-**', answer: a('PIN-'), wrong: a('PcS-') },
    { title: 'A serial that passes', brief: 'Lines 17 to 27 look at the last four digits. More than one answer works.\n\nWrite a full serial and press **Try it**, or press **Step** to watch the processor think.', hints: ['The four digits are added up. What must the total be?', 'The total is 22, and the first and last of the four must match.', '5 + 7 + 5 + 5 = 22, and it starts and ends with 5.'], solution: '`PIN-5755` works: 5 + 7 + 5 + 5 = 22, and the first and last digits match. So do others.', answer: f('PIN-5755'), wrong: f('PIN-1234') },
    { title: 'Why did that work?', repair: true, brief: 'You never guessed. You read the answer out of the program, because the whole secret was inside it. Anything you ship to a user can be read by that user.\n\nWhat would you change?', hints: ['Harder assembly only slows a reader down.', 'What could you put in the program that is useless to someone who reads it?', 'A public key can check a signature but cannot create one.'], solution: 'Sign each licence with a private key that stays on your server. The program holds only the **public** key.', answer: [['click', 'sign']], wrong: [['click', 'obf']] },
  ],
  mount(ctx) {
    const list = h('ol', { class: 'asm', start: 0, tabindex: 0, 'aria-label': 'Program listing' }, CODE.map(([op, x, y, c], i) => h('li', { 'data-l': i }, h('span', { class: 'ln' }, i), h('b', {}, op), h('span', {}, op === 'len' || op === 'jne' || op === 'ok' ? [x, y].filter(Boolean).join(', ') : `${x}, ${op === 'load' || op === 'digit' ? `serial[${y}]` : typeof y === 'number' ? (y > 22 || op === 'xor' ? hx(y) : y) : y}`), c ? h('em', {}, c) : null)));
    const regs = h('dl', { class: 'regs', 'aria-live': 'off' }), side = h('div'); let m = null, serial = '';
    const mark = () => { list.querySelector('.at')?.classList.remove('at'); if (m) { const l = list.children[m.pc]; l.classList.add('at'); list.scrollTop = l.offsetTop - list.clientHeight / 2; } clear(regs, [['r0', m ? `${m.r0}  ${hx(m.r0)}` : '-'], ['r1', m ? `${m.r1}  ${hx(m.r1)}${m.r1 > 32 && m.r1 < 127 ? `  '${String.fromCharCode(m.r1)}'` : ''}` : '-'], ['equal?', m ? (m.eq ? 'yes' : 'no') : '-'], ['result', m?.done ? (m.done === 'ok' ? 'accepted' : 'refused') : 'running']].map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])); };
    ctx.bench.append(h('div', { class: 'panel rev' }, list, h('div', {}, regs, side))); mark();
    const box = () => { const inp = h('input', { class: 'mono', 'data-act': 'serial', 'aria-label': 'Serial', autocomplete: 'off', spellcheck: 'false', placeholder: '????????', on: { input: () => { m = null; mark(); } } }); inp.value = serial; const get = () => { serial = inp.value.trim(); return serial; };
      return h('form', { class: 'ans', on: { submit: e => { e.preventDefault(); m = machine(get()).run(); mark(); if (ctx.i === 2) m.done === 'ok' ? ctx.pass(`${serial} is accepted.`) : ctx.no(`Refused at line ${m.pc}. Read what that line tested.`); } } }, h('label', {}, h('span', {}, 'Serial'), inp), h('button', { type: 'submit', class: 'btn', 'data-act': 'try' }, 'Try it'), h('button', { type: 'button', class: 'btn ghost', on: { click: () => { if (!m || m.done) m = machine(get()); else m.step(); mark(); } } }, 'Step')); };
    return { step: i => clear(side, i === 0 ? [answerForm({ label: 'Length', onSubmit: v => +v === 8 ? ctx.pass('Three lines, one fact.') : ctx.no('Look at the number that r0 is compared with.') }), box()] : i === 1 ? [answerForm({ label: 'Characters 0 to 3', onSubmit: v => v.toUpperCase() === 'PIN-' ? ctx.pass('You undid the XOR and the addition.') : ctx.no('Not yet. Undo the change on characters 1 and 2.') }), box()] : i === 2 ? box() : choices([{ id: 'obf', text: 'Scramble the check so it is harder to read' }, { id: 'long', text: 'Make the serial 32 characters long' }, { id: 'sign', text: 'Ship only a public key, and check a licence signed by your server' }, { id: 'dbg', text: 'Refuse to run when a debugger is attached' }], c => c.id === 'sign' ? ctx.pass('Someone can still patch the check out of their own copy. But nobody can make licences that work for everyone else.') : ctx.no('That slows a reader down. The answer is still inside the program.'))) };
  },
};
