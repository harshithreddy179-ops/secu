import { h, clear } from '../dom.js';
import { answerForm, choices } from './index.js';

export const toInt = ip => ip.split('.').reduce((a, x) => a * 256 + +x, 0);
export const toIp = n => [24, 16, 8, 0].map(s => Math.floor(n / 2 ** s) % 256).join('.');
export const net = (n, p) => Math.floor(n / 2 ** (32 - p)) * 2 ** (32 - p);
export const last = (n, p) => net(n, p) + 2 ** (32 - p) - 1;
export const mask = p => toIp(2 ** 32 - 2 ** (32 - p));
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const ip = () => toInt([[10, R(0, 255)], [172, R(16, 31)], [192, 168]][R(0, 2)].concat([R(0, 255), R(1, 254)]).join('.'));

// Each maker returns the question, the answer and how the answer is worked out.
const MAKE = [
  () => { const p = R(24, 30); return { ip: ip(), p, q: `How many usable host addresses are in a /${p}?`, a: String(2 ** (32 - p) - 2), why: `${32 - p} host bits give ${2 ** (32 - p)} addresses. Take away the network and broadcast addresses.` }; },
  () => { const p = R(16, 28), n = ip(); return { ip: n, p, q: `What is the network address of ${toIp(n)}/${p}?`, a: toIp(net(n, p)), why: `Keep the first ${p} bits and set the rest to 0.` }; },
  () => { const p = R(20, 29), n = ip(); return { ip: n, p, q: `What is the broadcast address of ${toIp(n)}/${p}?`, a: toIp(last(n, p)), why: `Keep the first ${p} bits and set the rest to 1.` }; },
  () => { const p = R(17, 30); return { ip: ip(), p, q: `Write /${p} as a subnet mask.`, a: mask(p), why: `${p} ones, then ${32 - p} zeros, written as four numbers.` }; },
  () => { const p = R(25, 28), n = ip(), size = 2 ** (32 - p), same = Math.random() < 0.5, o = net(n, p) + (same ? R(1, size - 2) : (net(n, p) % 256 + size < 256 ? size : -size) + R(1, size - 2)); return { ip: n, p, q: `Can ${toIp(n)}/${p} reach ${toIp(o)} without going through a router?`, a: same ? 'yes' : 'no', yn: true, why: `The network of the first is ${toIp(net(n, p))}. The network of the second is ${toIp(net(o, p))}.` }; },
];
const T = [
  ['Count the hosts', 'A prefix such as `/24` says how many bits belong to the network. The bits left over number the hosts.\n\nGet two right in a row.', ['Host bits = 32 minus the prefix.', 'The number of addresses is 2 to the power of the host bits.', 'Take away 2: the first address names the network and the last is broadcast.'], 'For `/26`: 32 − 26 = 6 host bits. 2⁶ = 64. 64 − 2 = **62**.'],
  ['Find the network', 'Every address belongs to a network. Its name is the lowest address in the block.\n\nSlide the prefix on the bits to see where the line falls. Get two right in a row.', ['Bits left of the line stay. Bits right of it become 0.', 'Only the number where the line falls needs any work.', 'Find the block size in that number: 256 minus the mask value. Round down to a multiple of it.'], 'For `192.168.5.77/26`: block size is 64. 77 rounds down to 64. The network is **192.168.5.64**.'],
  ['Find the broadcast address', 'The highest address in a block reaches every host in it. Get two right in a row.', ['Bits right of the line all become 1.', 'It is one less than the start of the next block.', 'Network address + block size − 1.'], 'For `192.168.5.77/26`: the block is 64 to 127, so the broadcast is **192.168.5.127**.'],
  ['Write the mask', 'Older tools want `255.255.255.0` in place of `/24`. They mean the same thing. Get two right in a row.', ['Every full group of 8 network bits is 255.', 'The values a part-filled group can take: 128, 192, 224, 240, 248, 252, 254.', 'For `/27`: 24 bits make three 255s, and 3 more bits make 224.'], '`/27` is **255.255.255.224**.'],
  ['Same network or not?', 'Two machines talk directly only when they share a network. Splitting a network is a defence: a guest laptop that cannot reach the till cannot attack it without passing a router you control.\n\nGet two right in a row.', ['Work out the network address of both.', 'Use the same prefix for both.', 'If the two network addresses match, the answer is yes.'], 'For `10.0.0.20/28` and `10.0.0.35`: the networks are `10.0.0.16` and `10.0.0.32`. They differ, so **no**.'],
];
export default {
  steps: T.map(([title, brief, hints, solution]) => ({ title, brief, hints, solution })),
  mount(ctx) {
    let q, streak = 0, view = 24;
    const bits = h('div', { class: 'bits', 'aria-hidden': 'true' }), read = h('p', { class: 'bits-read mono' }), ask = h('div', { class: 'ask' });
    const range = h('input', { type: 'range', min: 8, max: 30, value: 24, 'aria-label': 'Prefix length', on: { input: e => { view = +e.target.value; paint(); } } });
    const paint = () => {
      const b = q.ip.toString(2).padStart(32, '0');
      clear(bits, [0, 1, 2, 3].map(o => h('div', { class: 'octet' }, h('b', {}, toIp(q.ip).split('.')[o]), h('div', {}, [...b.slice(o * 8, o * 8 + 8)].map((c, j) => h('span', { class: (o * 8 + j < view ? 'net' : 'host') + (o * 8 + j === view ? ' cut' : '') }, c))))));
      read.textContent = `/${view}: the filled bits name the network, the outlined bits number the hosts`; range.value = view;
    };
    const next = () => {
      q = MAKE[ctx.i](); view = 24; paint();
      const check = v => {
        if (v.toLowerCase().replace(/\s|,/g, '') === q.a) { streak++; if (streak >= 2) { const w = q.why; streak = 0; ctx.pass(w); } else ctx.no(`Right. ${q.why} One more.`); next(); } else { streak = 0; ctx.no(`Not that. The count starts again. Compare the bits at /${q.p}.`); }
      };
      clear(ask, h('p', { class: 'ask-q', 'data-q': q.q }, q.q), q.yn ? choices([{ id: 'yes', text: 'Yes, directly' }, { id: 'no', text: 'No, it needs a router' }], c => check(c.id)) : answerForm({ label: 'Your answer', onSubmit: check }));
    };
    ctx.bench.append(h('div', { class: 'panel' }, bits, range, read, ask));
    return { step: () => { streak = 0; next(); } };
  },
};
