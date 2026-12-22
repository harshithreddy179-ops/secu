import { h, clear } from '../dom.js';
import { requestEditor, parseRequest, json, jwt, jwtTool } from './http.js';

const SIG = 'c2lnbmVkLWJ5LXBhcmNlbC1wb3N0';
const TOKEN = jwt.make({ alg: 'HS256', typ: 'JWT' }, { sub: 1002, name: 'asha', role: 'customer' }, SIG);
const H = 'Host: api.parcel.example\nCookie: session=asha-7f3a';
export const T = {
  order: `GET /api/orders/5001 HTTP/1.1\n${H}`,
  me: `PATCH /api/me HTTP/1.1\n${H}\nContent-Type: application/json\n\n{"name": "Asha"}`,
  file: `GET /files?name=label.txt HTTP/1.1\n${H}`,
  preview: `POST /api/preview HTTP/1.1\n${H}\nContent-Type: application/json\n\n{"url": "https://shop.example/"}`,
  report: `GET /api/reports HTTP/1.1\nHost: api.parcel.example\nAuthorization: Bearer ${TOKEN}`,
};
const ORDERS = { 5001: { id: 5001, owner: 1002, customer: 'Asha', to: '14 Lake Road', contents: 'Two books' }, 5002: { id: 5002, owner: 1003, customer: 'Ben', to: '9 Hill Street, Flat 3', contents: 'Medicine' } };
const FILES = { '/srv/uploads/label.txt': 'PARCEL 5001\nTo: Asha, 14 Lake Road', '/srv/config/app.env': 'DB_HOST=10.0.0.9\nDB_PASSWORD=toy-password-for-this-lab' };
const norm = p => { const o = []; for (const x of p.split('/')) { if (!x || x === '.') continue; if (x === '..') o.pop(); else o.push(x); } return '/' + o.join('/'); };
const isLocal = u => /^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|\[::1\]|10\..*|192\.168\..*|169\.254\..*)$/.test(u.hostname);

// The pretend server. fix holds which patch, if any, is on each handler.
export function serve(r, fix = {}) {
  if (r.host !== 'api.parcel.example') return json(502, { error: 'No such host in this lab. Use api.parcel.example' });
  const asha = /session=asha-7f3a/.test(r.headers.cookie || ''); let m;
  if ((m = r.path.match(/^\/api\/orders\/(\d+)$/)) && r.method === 'GET') {
    if (!asha) return json(401, { error: 'Sign in first' }); const o = ORDERS[m[1]]; if (!o || (fix.idor === 'owner' && o.owner !== 1002)) return json(404, { error: 'No such order' }); const { owner, ...rest } = o; return json(200, rest);
  }
  if (r.path === '/api/me' && r.method === 'PATCH') {
    if (!asha) return json(401, { error: 'Sign in first' }); if (!r.json || typeof r.json !== 'object') return json(400, { error: 'Send a JSON object' });
    const inb = fix.mass === 'allow' ? Object.fromEntries(Object.entries(r.json).filter(([k]) => ['name', 'phone'].includes(k))) : r.json; return json(200, { id: 1002, name: 'Asha', phone: null, role: 'customer', ...inb });
  }
  if (r.path === '/files' && r.method === 'GET') {
    let n = r.query.name || ''; if (fix.path === 'strip') n = n.replaceAll('../', ''); const p = norm('/srv/uploads/' + n); if (fix.path === 'inside' && !p.startsWith('/srv/uploads/')) return json(400, { error: 'Bad file name' });
    return Object.hasOwn(FILES, p) ? { status: 200, type: 'text/plain', body: FILES[p] } : json(404, { error: `No file at ${p}` });
  }
  if (r.path === '/api/preview' && r.method === 'POST') {
    let u; try { u = new URL(r.json.url); } catch { return json(400, { error: 'Send {"url": "..."}' }); }
    if (fix.ssrf === 'word' && /localhost/i.test(u.href)) return json(400, { error: 'Not allowed' }); if (fix.ssrf === 'allow' && !(u.protocol === 'https:' && u.hostname === 'shop.example')) return json(400, { error: 'Only https://shop.example links can be previewed' });
    if (u.hostname === 'shop.example') return json(200, { title: 'Shop Example', note: 'Our own status page is at port 9000 on this server' }); if (isLocal(u)) return u.port === '9000' ? json(200, { title: 'Internal status', nodes: ['db 10.0.0.9 up', 'queue 10.0.0.12 up'], note: 'staff only, no login needed from this machine' }) : json(502, { error: `Connection refused by ${u.host}` }); return json(502, { error: `This lab has no internet. ${u.hostname} cannot be reached.` });
  }
  if (r.path === '/api/reports' && r.method === 'GET') {
    let t; try { t = jwt.read((r.headers.authorization || '').replace(/^Bearer\s+/, '')); } catch { return json(401, { error: 'Send a token' }); }
    if (fix.jwt === 'verify' && r.headers.authorization !== 'Bearer ' + TOKEN) return json(401, { error: 'Bad signature' }); if (fix.jwt === 'alg' && t.head.alg !== 'HS256') return json(401, { error: 'Bad algorithm' });
    return t.pay.role === 'admin' ? json(200, { report: 'Parcels lost this month', rows: 12 }) : json(403, { error: `role "${t.pay.role}" may not read reports` });
  }
  return json(404, { error: 'No such route' });
}
const PATCH = [
  { id: 'idor', name: 'Orders', opts: [['long', 'Use long random order numbers'], ['owner', 'WHERE id = ? AND owner = session.user'], ['hide', 'Remove the link to other orders from the page']] },
  { id: 'mass', name: 'Profile', opts: [['allow', 'Copy only name and phone from the request'], ['form', 'Take the role box out of the HTML form'], ['log', 'Log every change to role']] },
  { id: 'path', name: 'Files', opts: [['strip', "name.replaceAll('../', '')"], ['inside', 'Resolve the full path, then check it is still inside /srv/uploads/']] },
  { id: 'ssrf', name: 'Preview', opts: [['word', 'Refuse links that contain "localhost"'], ['allow', 'Fetch only https links to hosts on a list']] },
  { id: 'jwt', name: 'Reports', opts: [['alg', 'Check that alg says HS256'], ['verify', 'Verify the signature with the server key before reading any claim']] },
];
const forged = T.report.replace(TOKEN, jwt.make({ alg: 'HS256', typ: 'JWT' }, { sub: 1002, name: 'asha', role: 'admin' }, SIG));
const ATT = {
  idor: [['Read order 5002 as Asha', T.order.replace('5001', '5002'), r => r.body.includes('Medicine')]], mass: [['Send role: admin', T.me.replace('{"name": "Asha"}', '{"role": "admin"}'), r => r.body.includes('"admin"')]],
  path: [['../config/app.env', T.file.replace('label.txt', '../config/app.env'), r => r.body.includes('DB_PASSWORD')], ['....//config/app.env', T.file.replace('label.txt', '....//config/app.env'), r => r.body.includes('DB_PASSWORD')]],
  ssrf: [['http://localhost:9000/', T.preview.replace('https://shop.example/', 'http://localhost:9000/'), r => r.body.includes('Internal')], ['http://127.0.0.1:9000/', T.preview.replace('https://shop.example/', 'http://127.0.0.1:9000/'), r => r.body.includes('Internal')]],
  jwt: [['Edited token', forged, r => r.status === 200]],
};
const WORKS = [[T.order, 'Two books'], [T.me, 'Asha'], [T.file, 'PARCEL'], [T.preview, 'Shop Example'], [T.report, 'customer']];
const go = r => [['fill', 'req', r], ['click', 'send']];
export default {
  steps: [
    { title: "Someone else's parcel", brief: 'You are signed in as Asha. Order `5001` is yours.\n\nThe server checks that you are signed in. Does it check that the order is **yours**? Edit the request and find out.', hints: ['Send it once as it is and read the answer.', 'Orders are numbered one after the other.', 'Change `5001` to `5002`.'], solution: '`GET /api/orders/5002`', answer: go(T.order.replace('5001', '5002')), wrong: go(T.order), t: 'order', ok: x => x.req.path !== '/api/orders/5001' && x.res.body.includes('Medicine'), win: "Ben's address and medicine, from one changed digit. This is called IDOR.", miss: 'That is your own order, or no order at all.' },
    { title: 'A field nobody offered', brief: 'The profile form only lets you change your name. The server takes the JSON and copies **every** field it finds.\n\nThe answer shows a field you were never offered. Set it.', hints: ['Send the request and read all the fields that come back.', 'There is a `role`.', 'Send `{"role": "admin"}` in the body.'], solution: 'Body: `{"role": "admin"}`', answer: go(T.me.replace('{"name": "Asha"}', '{"role": "admin"}')), wrong: go(T.me), t: 'me', ok: x => x.res.status === 200 && x.req.json?.role === 'admin', win: 'You promoted yourself. This is called mass assignment.', miss: 'The role is still customer.' },
    { title: 'Out of the folder', brief: 'This handler joins your file name to `/srv/uploads/`. In a path, `..` means "go up one folder".\n\nSomewhere beside `uploads` is a `config` folder holding `app.env`. Read it.', hints: ['The error message for a wrong name shows you the full path.', 'Go up one folder, then into `config`.', '`/files?name=../config/app.env`'], solution: '`GET /files?name=../config/app.env`', answer: go(T.file.replace('label.txt', '../config/app.env')), wrong: go(T.file.replace('label.txt', 'app.env')), t: 'file', ok: x => x.res.body.includes('DB_PASSWORD'), win: 'The settings file, with a database password in it. This is path traversal.', miss: 'Not there. Read the path in the error message.' },
    { title: 'Make the server do it', brief: 'Give this handler a link and the **server** fetches it for you. The server can reach places that you cannot, such as itself.\n\nFind its private status page.', hints: ['Send the normal request. The answer says too much.', '`localhost` always means "this machine". The note names a port.', 'Set the url to `http://localhost:9000/`.'], solution: 'Body: `{"url": "http://localhost:9000/"}`', answer: go(T.preview.replace('https://shop.example/', 'http://localhost:9000/')), wrong: go(T.preview), t: 'preview', ok: x => x.res.body.includes('Internal status'), win: 'You read a page that only the server itself can see. This is server-side request forgery, or SSRF.', miss: 'That did not reach the private page.' },
    { title: 'A token nobody checks', brief: 'A JWT is a signed note that says who you are. Anyone can read it and anyone can edit it. The signature is what should give an edit away.\n\nThis server never checks the signature. Use the token tool to read reports.', hints: ['Open **Token tool** under the request and read the token.', 'One claim decides what you may do.', 'Change `customer` to `admin`, put it back, and send.'], solution: 'Change `"role": "customer"` to `"role": "admin"` with the token tool, then send.', answer: go(forged), wrong: go(T.report), t: 'report', ok: x => x.res.status === 200 && x.req.path === '/api/reports', win: 'The signature no longer matches, and nobody looked.', miss: 'The server read your role and said no. The role is only text inside the token.' },
    { title: 'Patch all five', repair: true, brief: 'Choose one patch for each handler. The lab then checks two things: normal requests still work, and the attacks fail. It also tries a second version of two attacks, because a filter that stops one spelling often misses the next.', hints: ['A good patch makes the server decide. It does not hide a button or change a number.', 'Lists of what is allowed beat lists of what is banned.', 'Owner check, copy only allowed fields, check the resolved path, allow-list of hosts, verify the signature.'], solution: 'Orders: check the owner. Profile: copy only name and phone. Files: resolve, then check. Preview: allow-list. Reports: verify the signature.', answer: [['click', 'idor-owner'], ['click', 'mass-allow'], ['click', 'path-inside'], ['click', 'ssrf-allow'], ['click', 'jwt-verify'], ['click', 'patch']], wrong: [['click', 'idor-long'], ['click', 'mass-allow'], ['click', 'path-strip'], ['click', 'ssrf-word'], ['click', 'jwt-alg'], ['click', 'patch']] },
  ],
  mount(ctx) {
    const box = h('div', { class: 'panel' }); ctx.bench.append(box);
    const attack = i => {
      const st = this.steps[i]; const ed = requestEditor({ templates: [['Order', T.order], ['Profile', T.me], ['File', T.file], ['Preview', T.preview], ['Reports', T.report]], send: r => serve(r), onExchange: x => st.ok(x) ? ctx.pass(st.win) : ctx.no(st.miss), tool: i === 4 ? jwtTool(() => ed.ta.value, v => ed.set(v)) : null });
      ed.set(T[st.t]); clear(box, ed.root);
    };
    const repair = () => {
      const out = h('ul', { class: 'regress', 'aria-live': 'polite' });
      const form = h('form', { class: 'patches', on: { submit: e => {
        e.preventDefault(); const fix = Object.fromEntries(new FormData(form)); if (Object.keys(fix).length < 5) { ctx.no('Choose a patch for all five handlers.'); return; } const L = [];
        L.push(['Normal requests still work', WORKS.every(([t, w]) => serve(parseRequest(t), fix).body.includes(w))]);
        for (const p of PATCH) for (const [n, raw, bad] of ATT[p.id]) L.push([`${p.name}: ${n}`, !bad(serve(parseRequest(raw), fix))]);
        clear(out, L.map(([t, ok]) => h('li', { class: ok ? 'ok' : 'no' }, t, ok ? '' : ' still gets through'))); L.every(x => x[1]) ? ctx.pass('All five hold, including the second spellings.') : ctx.no('Some attacks still work. The list shows which.');
      } } }, PATCH.map(p => h('fieldset', {}, h('legend', {}, p.name), p.opts.map(([v, t]) => h('label', {}, h('input', { type: 'radio', name: p.id, value: v, 'data-act': `${p.id}-${v}` }), h('span', {}, t))))), h('button', { class: 'btn', type: 'submit', 'data-act': 'patch' }, 'Apply and replay the attacks'));
      clear(box, form, out);
    };
    return { step: i => (i < 5 ? attack(i) : repair()) };
  },
};
