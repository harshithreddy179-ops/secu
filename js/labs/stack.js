import { h, clear } from '../dom.js';
import { choices } from './index.js';

const DOOR = 0x401196, RET = 0x401234;
export const bytes = t => { const o = []; for (let i = 0; i < t.length; i++) { const m = t.slice(i).match(/^\\x([0-9a-f]{2})/i); if (m) { o.push(parseInt(m[1], 16)); i += 3; } else o.push(t.charCodeAt(i) & 255); } return o; };
const le = n => Array.from({ length: 8 }, (_, i) => Math.floor(n / 2 ** (8 * i)) % 256);
const val = b => b.reduce((a, x, i) => a + x * 2 ** (8 * i), 0);
// Runs the toy program: a 16-byte buffer, an optional canary, the saved frame pointer, the return address.
export function run(input, { canary = false, aslr = false, read = 'gets', shift = 0, can = [0, 0x5e, 0x91, 0xc3, 0x2a, 0x77, 0x08, 0xee] } = {}) {
  let b = bytes(input); const nl = b.indexOf(10); if (nl >= 0) b = b.slice(0, nl); if (read === 'fgets') b = b.slice(0, 15); if (read === 'fgets64') b = b.slice(0, 63);
  const base = aslr ? shift : 0, mem = [...Array(16).fill(0), ...(canary ? can : []), ...le(0x7ffe40), ...le(RET + base)], own = mem.slice(), full = mem.length;
  [...b, 0].forEach((x, i) => { if (i < full + 8) mem[i] = x; }); const C = canary ? 8 : 0, ret = val(mem.slice(24 + C, 32 + C)); const canOk = !canary || can.every((x, i) => mem[16 + i] === x);
  const door = DOOR + base, hij = ret !== RET + base; const over = b.length + 1 > 16;
  const out = !canOk ? 'canary' : !hij ? 'ok' : ret === door ? 'door' : 'crash';
  return { mem: mem.slice(0, full), own, written: Math.min(b.length + 1, full), out, ret, door, over, C, aimed: b.length > 24 + C };
}
const PAY = 'A'.repeat(24) + '\\x96\\x11\\x40';
const t = (x, ...r) => [['fill', 'payload', x], ...r, ['click', 'run']];
export default {
  steps: [
    { title: 'Run over the edge', brief: 'This toy program asks for a name and keeps it in a box of 16 bytes. The function it uses, `gets`, never checks the length.\n\nAfter the box come 8 bytes for the saved frame pointer, then the **return address**: where the program goes next. Type a name long enough to damage that address.', hints: ['16 bytes fill the box. Watch what the 17th does.', 'You need to pass 16 + 8 = 24 bytes.', 'Type 32 letter A characters. The button does it for you.'], solution: 'Any name over 24 characters, such as 32 × `A`.', answer: t('A'.repeat(32)), wrong: t('Asha') },
    { title: 'Choose where it goes', brief: 'A random address crashes the program. A chosen address takes control of it.\n\nThe program holds a function called `open_door` that nothing ever calls. It lives at `0x401196`. Write 24 bytes of filler, then that address.\n\nThis machine stores numbers **smallest byte first**, so you type the bytes in reverse. Use `\\x96` for a byte with the value 96 in hexadecimal.', hints: ['Filler first: 24 letters.', '`0x401196` backwards is `96`, `11`, `40`.', '24 × `A`, then `\\x96\\x11\\x40`.'], solution: '`' + PAY + '`', answer: t(PAY), wrong: t('A'.repeat(24) + '\\x40\\x11\\x96') },
    { title: 'Plant a canary', brief: 'Miners carried canaries to warn them of gas. A **stack canary** is a secret value placed in front of the return address. The program checks it before returning.\n\nSwitch on the canary and run the same attack again.', hints: ['Tick the canary box.', 'Run the attack from step 2 without changing it.', 'To reach the return address you must write over the canary, and you do not know its value.'], solution: 'Tick **Stack canary** and run `' + PAY + '`.', answer: [['check', 'canary'], ...t(PAY)], wrong: [['uncheck', 'canary'], ...t(PAY)] },
    { title: 'Move the furniture', brief: '**ASLR** loads the program at a different address each time it runs. An address you learned yesterday is wrong today.\n\nTurn the canary off and ASLR on, so you can see ASLR work alone. Run the same attack.', hints: ['Untick the canary, tick ASLR.', 'Watch the address of `open_door` in the panel. It changes on every run.', 'Your payload still says `0x401196`, and nothing lives there now.'], solution: 'Only **ASLR** ticked, then run `' + PAY + '`.', answer: [['uncheck', 'canary'], ['check', 'aslr'], ...t(PAY)], wrong: [['uncheck', 'canary'], ['uncheck', 'aslr'], ...t(PAY)] },
    { title: 'Fix the line', repair: true, brief: 'Canaries and ASLR make attacks harder. They do not remove the bug. The bug is one line: a read with no limit.\n\nChoose the replacement. The lab turns **every** protection off and replays the attack against your line.', hints: ['The function must know how big the box is.', 'The limit has to match the real size of the box, not a hopeful number.', '`sizeof name` is always right, even if someone changes the size later.'], solution: '`fgets(name, sizeof name, stdin);`', answer: [['click', 'fgets']], wrong: [['click', 'fgets64']] },
  ],
  mount(ctx) {
    const p = h('div', { class: 'panel' }), view = h('div', { class: 'stackv' }), res = h('p', { class: 'stk-out', role: 'status' }); ctx.bench.append(p);
    let shift = 0; const inp = h('input', { class: 'mono', 'data-act': 'payload', 'aria-label': 'Name to type', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', value: 'Asha', on: { input: () => draw() } });
    const can = h('input', { type: 'checkbox', 'data-act': 'canary', on: { change: () => draw() } }), as = h('input', { type: 'checkbox', 'data-act': 'aslr', on: { change: () => { shift = as.checked ? roll() : 0; draw(); } } }), addr = h('code');
    const roll = () => (1 + Math.floor(Math.random() * 4000)) * 0x1000;
    const TXT = { ok: ['ok', 'The program says hello and carries on.'], canary: ['ok', '*** stack smashing detected ***: terminated'], door: ['no', 'The door is open. Nobody was supposed to be able to call this.'], crash: ['no', 'Segmentation fault. The program jumped to an address that holds nothing.'] };
    const draw = (r = run(inp.value, { canary: can.checked, aslr: as.checked, shift })) => {
      addr.textContent = '0x' + r.door.toString(16); const rows = [['name[16]', 0, 8, 'buf'], ['', 8, 16, 'buf'], ...(r.C ? [['canary', 16, 24, 'can']] : []), ['saved frame pointer', 16 + r.C, 24 + r.C, 'fp'], ['return address', 24 + r.C, 32 + r.C, 'ret']];
      clear(view, rows.map(([n, a, b, c]) => h('div', { class: 'srow ' + c }, h('span', { class: 'sname' }, n), h('span', { class: 'cells' }, r.mem.slice(a, b).map((x, j) => h('i', { class: a + j < r.written ? (a + j >= 16 ? 'hot' : 'fill') : '' }, h('b', {}, x > 32 && x < 127 && a + j < r.written ? String.fromCharCode(x) : '·'), x.toString(16).padStart(2, '0'))))))); return r;
    };
    const exec = () => {
      if (as.checked) shift = roll(); const r = draw(); const [c, m] = TXT[r.out]; res.className = 'stk-out ' + c; res.textContent = m;
      const want = [() => r.out === 'crash' || r.out === 'door', () => r.out === 'door' && !can.checked && !as.checked, () => can.checked && r.out === 'canary' && r.aimed, () => as.checked && !can.checked && r.out === 'crash' && r.aimed][ctx.i]; if (!want) return;
      want() ? ctx.pass(['The return address now holds your letters.', 'You wrote 27 bytes and picked the next line of the program.', 'The program noticed the damage and stopped before using the bad address.', 'Same bytes, wrong address. For a whole program to move, it must be built as position independent (PIE).'][ctx.i]) : ctx.no(['The return address is untouched. Keep going past 24 bytes.', r.out === 'crash' ? `It jumped to 0x${r.ret.toString(16)}. Check the order of the bytes and count the filler.` : 'The return address does not point at open_door yet.', can.checked ? 'The canary is on, but your name did not reach it.' : 'Switch the canary on first.', 'Only ASLR should be on, and the attack must reach the return address.'][ctx.i]);
    };
    const bench = i => [h('pre', { class: 'src' }, 'void greet(void) {\n  char name[16];\n', h('mark', {}, '  gets(name);'), '\n  printf("Hello %s\\n", name);\n}'), h('p', {}, 'open_door is at ', addr), h('form', { class: 'ans', on: { submit: e => { e.preventDefault(); exec(); } } }, h('label', {}, h('span', {}, 'Type a name'), inp), h('button', { type: 'submit', class: 'btn', 'data-act': 'run' }, 'Run')), h('div', { class: 'chips' }, h('button', { type: 'button', on: { click: () => { inp.value = 'A'.repeat(32); draw(); } } }, '32 × A'), h('button', { type: 'button', on: { click: () => { inp.value = 'A'.repeat(24); draw(); inp.focus(); } } }, '24 × A')), i > 1 && h('div', { class: 'ticks' }, h('label', { class: 'tick' }, can, h('span', {}, 'Stack canary')), h('label', { class: 'tick' }, as, h('span', {}, 'ASLR'))), view, res];
    return { step: i => {
      res.textContent = ''; if (i < 2) { can.checked = as.checked = false; shift = 0; }
      if (i < 4) { clear(p, bench(i)); draw(); return; }
      clear(p, h('p', { class: 'lbl' }, 'Replace   gets(name);   with'), choices([{ id: 'scanf', code: 'scanf("%s", name);' }, { id: 'fgets64', code: 'fgets(name, 64, stdin);' }, { id: 'fgets', code: 'fgets(name, sizeof name, stdin);' }, { id: 'late', code: 'gets(name); if (strlen(name) > 15) exit(1);' }], c => {
        const r = draw(run(PAY, { read: { fgets: 'fgets', fgets64: 'fgets64' }[c.id] || 'gets' })); res.className = 'stk-out ' + TXT[r.out][0]; res.textContent = TXT[r.out][1];
        c.id === 'fgets' ? ctx.pass('It reads 15 characters and a closing zero, and stops. No protection was needed.') : ctx.no({ scanf: '%s has no limit either. It is the same bug with a new name.', fgets64: 'There is a limit now, but it is 64 and the box is 16.', late: 'The check runs after the damage is done.' }[c.id]);
      }), view, res); draw(run('Asha'));
    } };
  },
};
