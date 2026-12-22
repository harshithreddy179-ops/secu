import { h, clear } from '../dom.js';
import { answerForm, checks } from './index.js';

// One made-up capture on a small office network. Addresses are private or reserved for documentation.
export function capture() {
  const P = []; const add = (t, src, sp, dst, dp, proto, info, x = {}) => P.push({ t, src, sp, dst, dp, proto, info, flags: '', data: '', ...x });
  const syn = (t, s, sp, d, dp) => add(t, s, sp, d, dp, 'TCP', `${sp} > ${dp} [SYN]`, { flags: 'S' });
  const synack = (t, s, sp, d, dp) => add(t, s, sp, d, dp, 'TCP', `${sp} > ${dp} [SYN, ACK]`, { flags: 'SA' });
  // ordinary browsing
  for (let i = 0; i < 9; i++) { const t = 3 + i * 31.7, c = `10.0.0.${[21, 22, 34][i % 3]}`, n = ['news.example', 'mail.example', 'maps.example'][i % 3], sp = 50100 + i; add(t, c, 53000 + i, '10.0.0.1', 53, 'DNS', `Standard query A ${n}`, { data: n }); add(t + .02, '10.0.0.1', 53, c, 53000 + i, 'DNS', `Response A ${n} 198.51.100.${10 + i % 3}`, { data: n }); syn(t + .05, c, sp, `198.51.100.${10 + i % 3}`, 443); synack(t + .08, `198.51.100.${10 + i % 3}`, 443, c, sp); add(t + .1, c, sp, `198.51.100.${10 + i % 3}`, 443, 'TLS', 'Client Hello, Application Data', { flags: 'PA', data: '(encrypted)' }); }
  // the scan
  const ports = [21, 22, 23, 25, 53, 80, 110, 139, 143, 443, 445, 3306, 3389, 5432, 8080, 8443], open = [22, 80, 3306];
  ports.forEach((p, i) => { const t = 71.2 + i * .013; syn(t, '10.0.0.66', 41000 + i, '10.0.0.5', p); if (open.includes(p)) { synack(t + .004, '10.0.0.5', p, '10.0.0.66', 41000 + i); add(t + .006, '10.0.0.66', 41000 + i, '10.0.0.5', p, 'TCP', `${41000 + i} > ${p} [RST]`, { flags: 'R' }); } else add(t + .004, '10.0.0.5', p, '10.0.0.66', 41000 + i, 'TCP', `${p} > ${41000 + i} [RST, ACK]`, { flags: 'RA' }); });
  // the clear-text login
  add(133.4, '10.0.0.34', 50440, '10.0.0.5', 80, 'HTTP', 'GET /intranet/login HTTP/1.1', { flags: 'PA', data: 'GET /intranet/login HTTP/1.1\nHost: 10.0.0.5\n' });
  add(133.5, '10.0.0.5', 80, '10.0.0.34', 50440, 'HTTP', 'HTTP/1.1 200 OK (text/html)', { flags: 'PA', data: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<form method="post">...' });
  add(141.9, '10.0.0.34', 50441, '10.0.0.5', 80, 'HTTP', 'POST /intranet/login HTTP/1.1', { flags: 'PA', data: 'POST /intranet/login HTTP/1.1\nHost: 10.0.0.5\nContent-Type: application/x-www-form-urlencoded\n\nuser=meera&password=blue-kettle-19' });
  add(142.0, '10.0.0.5', 80, '10.0.0.34', 50441, 'HTTP', 'HTTP/1.1 302 Found', { flags: 'PA', data: 'HTTP/1.1 302 Found\nLocation: /intranet/home\n' });
  // the beacon: every 45 seconds, always the same size
  for (let i = 0; i < 7; i++) { const t = 12 + i * 45; add(t, '10.0.0.22', 51200 + i, '203.0.113.90', 8443, 'TLS', 'Application Data, 312 bytes', { flags: 'PA', data: '(encrypted)', len: 312 }); }
  P.sort((a, b) => a.t - b.t); P.forEach((p, i) => { p.no = i + 1; p.len ||= 60 + p.data.length; }); return P;
}

// A tiny version of Wireshark's display filters.
export function compile(src) {
  const T = [...src.matchAll(/\s*(&&|\|\||==|!=|[()!]|"[^"]*"|[\w.]+)/gy)].map(m => m[1]); if (T.join('').length !== src.replace(/\s+(?=([^"]*"[^"]*")*[^"]*$)/g, '').length) throw new Error('I cannot read that filter.');
  let i = 0;
  const F = { 'ip.src': p => [p.src], 'ip.dst': p => [p.dst], 'ip.addr': p => [p.src, p.dst], 'tcp.port': p => p.proto === 'DNS' ? [] : [p.sp, p.dp], 'tcp.srcport': p => p.proto === 'DNS' ? [] : [p.sp], 'tcp.dstport': p => p.proto === 'DNS' ? [] : [p.dp], 'udp.port': p => p.proto === 'DNS' ? [p.sp, p.dp] : [], 'tcp.flags.syn': p => p.proto === 'DNS' ? [] : [+p.flags.includes('S')], 'tcp.flags.ack': p => p.proto === 'DNS' ? [] : [+p.flags.includes('A')], 'tcp.flags.reset': p => p.proto === 'DNS' ? [] : [+p.flags.includes('R')], 'frame.len': p => [p.len] };
  const PR = { tcp: p => p.proto !== 'DNS', udp: p => p.proto === 'DNS', dns: p => p.proto === 'DNS', http: p => p.proto === 'HTTP', tls: p => p.proto === 'TLS' };
  const or = () => { let a = and(); while (T[i] === '||' || T[i] === 'or') { i++; const l = a, r = and(); a = p => l(p) || r(p); } return a; };
  const and = () => { let a = not(); while (T[i] === '&&' || T[i] === 'and') { i++; const l = a, r = not(); a = p => l(p) && r(p); } return a; };
  const not = () => { if (T[i] === '!' || T[i] === 'not') { i++; const a = not(); return p => !a(p); } return atom(); };
  const atom = () => {
    const t = T[i++]; if (t == null) throw new Error('The filter stops too early.');
    if (t === '(') { const a = or(); if (T[i++] !== ')') throw new Error('A bracket is not closed.'); return a; }
    if (Object.hasOwn(F, t)) { const op = T[i++], v = T[i++]; if (!['==', '!='].includes(op) || v == null) throw new Error(`After ${t} I need == and a value.`); const g = F[t], want = v.replace(/"/g, ''); return op === '==' ? p => g(p).some(x => String(x) === want) : p => g(p).length > 0 && !g(p).some(x => String(x) === want); }
    if ((t === 'frame' || t === 'http') && T[i] === 'contains') { i++; const v = (T[i++] || '').replace(/"/g, ''); return p => (t === 'frame' || p.proto === 'HTTP') && (p.info + '\n' + p.data).includes(v); }
    if (Object.hasOwn(PR, t)) return PR[t]; throw new Error(`I do not know the field "${t}".`);
  };
  const r = or(); if (i < T.length) throw new Error(`I did not expect "${T[i]}". Join tests with && or ||.`); return r;
}
const ask = (v, ok, no) => ({ v, ok, no });
export default {
  steps: [
    { title: 'Who is scanning?', brief: 'A port scan is one machine knocking on many doors of another, very fast. Each knock is a TCP packet with only the `SYN` flag set.\n\nGive the IP address of the scanner.', hints: ['Filter for first knocks: `tcp.flags.syn == 1 && tcp.flags.ack == 0`.', 'Look at the times. Sixteen of them happen inside a quarter of a second.', 'They all come from `10.0.0.66`.'], solution: 'Filter `tcp.flags.syn == 1 && tcp.flags.ack == 0`. The burst at 71 seconds comes from **10.0.0.66**.', q: ask('10.0.0.66', 'Sixteen ports in a fifth of a second. No person clicks that fast.'), label: 'Scanner address' },
    { title: 'What did the scanner learn?', brief: 'An open port answers a `SYN` with `SYN, ACK`. A closed one answers `RST, ACK`.\n\nWhich ports on `10.0.0.5` are open? List them with commas.', hints: ['You want replies from `10.0.0.5`.', 'Filter `ip.src == 10.0.0.5 && tcp.flags.syn == 1`.', 'Read the source port of each row that is left. There are three.'], solution: 'Filter `ip.src == 10.0.0.5 && tcp.flags.syn == 1`. The open ports are **22, 80, 3306**.', q: ask('22,80,3306', 'SSH, a web server, and a database that should not be answering the whole office.'), label: 'Open ports' },
    { title: 'A login anyone could read', brief: 'The intranet still uses plain HTTP. Someone signed in while this capture was running.\n\nWhat is their password?', hints: ['Filter `http` to see only plain web traffic.', 'A login form is sent with `POST`. Select that row to see its contents.', 'Try `http contains "password"`.'], solution: 'Filter `http contains "password"` and select the `POST`. The body holds `password=`**blue-kettle-19**.', q: ask('blue-kettle-19', 'No cracking needed. It was sent as plain text.', 'That is not it. Select the POST row and read the last line.'), label: 'Password' },
    { title: 'The machine that phones home', brief: 'Malware often calls its owner on a timer. That is a **beacon**. The contents are encrypted here, but the rhythm is not.\n\nWhich office machine is sending the beacon?', hints: ['People browse at uneven times. Programs are regular.', 'Look for a destination outside the office that is not on port 443.', 'Filter `tcp.port == 8443 && tls`.'], solution: 'Filter `tcp.port == 8443 && tls`. Seven packets, all 312 bytes, all from **10.0.0.22** to `203.0.113.90`.', q: ask('10.0.0.22', 'Same size, same destination, over and over.'), label: 'Address of the office machine' },
    { title: 'Time the beacon', brief: 'How many seconds are there between two beacon packets?', hints: ['Keep the filter from the last step.', 'Subtract the time of one row from the next.', '57 − 12.'], solution: 'The rows are at 12, 57, 102 seconds and so on. The gap is **45** seconds.', q: ask('45', 'You could now search the logs of every machine for that rhythm.'), label: 'Seconds' },
    { title: 'Fix the network', repair: true, brief: 'You have shown three problems: a scan that worked, a password in clear text, and a machine calling out.\n\nChoose every control that fixes one of them. Leave out the ones that only look useful.', hints: ['One control for each finding, plus one for the infected machine itself.', 'Changing a port number hides a service for a few seconds. It does not protect it.', 'Pick: TLS on the intranet, limiting who reaches the database, limiting outbound traffic, isolating the machine.'], solution: 'TLS on the intranet, database reachable only from the app server, outbound traffic allowed by list, and isolate and investigate `10.0.0.22`.', right: ['tls', 'seg', 'egress', 'iso'] },
  ],
  mount(ctx) {
    const all = capture(); let sel = null;
    const table = h('div', { class: 'pk-wrap', tabindex: 0, role: 'region', 'aria-label': 'Packets' }), detail = h('pre', { class: 'pk-detail', tabindex: 0 }, 'Select a packet to see inside it.'), msg = h('p', { class: 'pk-msg', role: 'status' }), ask = h('div');
    const input = h('input', { 'data-act': 'filter', 'aria-label': 'Display filter', class: 'mono', placeholder: 'ip.src == 10.0.0.5 && http', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
    const show = () => {
      let keep = all; msg.className = 'pk-msg';
      try { if (input.value.trim()) keep = all.filter(compile(input.value.trim())); msg.textContent = `${keep.length} of ${all.length} packets`; } catch (e) { msg.textContent = e.message; msg.classList.add('bad'); return; }
      const rows = keep.map(p => { const tr = h('tr', { class: 'p-' + p.proto.toLowerCase() + (p.flags === 'S' ? ' p-syn' : '') + (p.flags.includes('R') ? ' p-rst' : '') }, h('td', {}, h('button', { type: 'button', 'aria-label': `Packet ${p.no}`, on: { click: () => pickRow(p, tr) } }, p.no)), h('td', {}, p.t.toFixed(3)), h('td', {}, p.src), h('td', {}, p.dst), h('td', {}, p.proto), h('td', {}, p.len), h('td', {}, p.info)); tr.addEventListener('click', () => pickRow(p, tr)); return tr; });
      clear(table, h('table', { class: 'pk' }, h('thead', {}, h('tr', {}, ['No.', 'Time', 'Source', 'Destination', 'Protocol', 'Length', 'Info'].map(x => h('th', { scope: 'col' }, x)))), h('tbody', {}, rows)));
    };
    const pickRow = (p, tr) => { sel?.classList.remove('sel'); sel = tr; tr.classList.add('sel'); detail.textContent = `Frame ${p.no}: ${p.len} bytes at ${p.t.toFixed(3)} s\nInternet Protocol: ${p.src} -> ${p.dst}\n${p.proto === 'DNS' ? 'UDP' : 'TCP'}: port ${p.sp} -> ${p.dp}${p.flags ? '   flags ' + p.flags.replace('S', 'SYN ').replace('R', 'RST ').replace('P', 'PSH ').replace('A', 'ACK').trim() : ''}\n${p.data ? '\n' + p.data : ''}`; };
    ctx.bench.append(h('div', { class: 'panel pk-panel' }, h('form', { class: 'pk-filter', on: { submit: e => { e.preventDefault(); show(); } } }, input, h('button', { class: 'btn', type: 'submit', 'data-act': 'filter-go' }, 'Filter'), h('button', { class: 'btn ghost', type: 'button', on: { click: () => { input.value = ''; show(); } } }, 'Clear')), h('div', { class: 'chips' }, ['tcp.flags.syn == 1', 'http', 'dns', 'tls', 'ip.src == 10.0.0.5'].map(t => h('button', { type: 'button', on: { click: () => { input.value = t; show(); } } }, t))), msg, table, detail), ask);
    show();
    return { step: i => {
      const st = this.steps[i];
      if (st.right) clear(ask, checks([{ id: 'tls', text: 'Serve the intranet over HTTPS only' }, { id: 'port', text: 'Move SSH to port 2222 so scanners miss it' }, { id: 'seg', text: 'Let only the app server reach the database on 3306' }, { id: 'long', text: 'Make Meera choose a longer password, and keep HTTP' }, { id: 'egress', text: 'Allow outbound traffic only to approved destinations and ports' }, { id: 'iso', text: 'Isolate 10.0.0.22 and investigate it' }], v => v.length === st.right.length && st.right.every(x => v.includes(x)) ? ctx.pass('Each control answers a finding. A moved port and a longer password would have changed nothing.') : ctx.no(v.includes('port') || v.includes('long') ? 'One of those only looks useful. A scan finds a moved port, and a long password is just as readable over HTTP.' : 'Something is still open. Match one control to each finding, and deal with the infected machine.')));
      else clear(ask, answerForm({ label: st.label, onSubmit: v => (v.replace(/\s+/g, '').split(',').sort((a, b) => a - b).join(',') === st.q.v || v.trim() === st.q.v) ? ctx.pass(st.q.ok) : ctx.no(st.q.no || 'That does not match the capture. Try narrowing the filter.') }));
    } };
  },
};
