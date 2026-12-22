// The request editor used by the Request lab and by Chai Cart. Nothing leaves
// the page: "send" calls a JavaScript function that pretends to be the server.
import { h, clear } from '../dom.js';

export function parseRequest(raw) {
  const text = raw.replace(/\r/g, ''), cut = text.search(/\n\s*\n/), head = (cut < 0 ? text : text.slice(0, cut)).split('\n').filter(l => l.trim()), body = cut < 0 ? '' : text.slice(cut).replace(/^\s+/, '').trimEnd();
  const m = (head[0] || '').trim().match(/^([A-Z]+)\s+(\S+)(?:\s+HTTP\/[\d.]+)?$/); if (!m) throw new Error('The first line should look like:  GET /path HTTP/1.1');
  const headers = {}; for (const l of head.slice(1)) { const i = l.indexOf(':'); if (i < 1) throw new Error(`This header has no colon:  ${l}`); headers[l.slice(0, i).trim().toLowerCase()] = l.slice(i + 1).trim(); }
  if (!m[2].startsWith('/')) throw new Error('The path should start with /'); if (!headers.host) throw new Error('Every HTTP/1.1 request needs a Host header.');
  const [path, qs = ''] = m[2].split('#')[0].split('?'); let p = path; try { p = decodeURIComponent(path); } catch { /* leave as typed */ }
  let json; if (body && /json/.test(headers['content-type'] || '')) { try { json = JSON.parse(body); } catch { json = undefined; } }
  return { method: m[1], path: p, query: Object.fromEntries(new URLSearchParams(qs)), host: headers.host.toLowerCase(), headers, body, json, raw: text };
}
export const json = (status, o, extra) => ({ status, type: 'application/json', body: JSON.stringify(o, null, 2), ...extra });
export const page = (status, body, extra) => ({ status, type: 'text/html', body, ...extra });
const NAMES = { 200: 'OK', 201: 'Created', 204: 'No Content', 302: 'Found', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 409: 'Conflict', 422: 'Unprocessable Content', 429: 'Too Many Requests', 502: 'Bad Gateway' };
export const showRes = r => `HTTP/1.1 ${r.status} ${NAMES[r.status] || ''}\nContent-Type: ${r.type}${Object.entries(r.headers || {}).map(([k, v]) => `\n${k}: ${v}`).join('')}\n\n${r.body}`;

export function requestEditor({ templates, send, onExchange, tool }) {
  const ta = h('textarea', { class: 'mono req', 'data-act': 'req', spellcheck: 'false', autocapitalize: 'off', rows: 11, 'aria-label': 'Raw HTTP request' });
  const res = h('pre', { class: 'res', tabindex: 0, 'aria-label': 'Response', 'aria-live': 'polite' }, 'Send a request to see the answer.');
  const hist = h('ol', { class: 'hist' }); const log = [];
  const set = t => { ta.value = t; };
  const go = () => {
    let req; try { req = parseRequest(ta.value); } catch (e) { res.className = 'res bad'; res.textContent = e.message; return; }
    const r = send(req); res.className = 'res s' + String(r.status)[0]; res.textContent = showRes(r); const x = { n: log.length + 1, req, res: r }; log.push(x);
    hist.prepend(h('li', {}, h('button', { type: 'button', on: { click: () => { ta.value = req.raw; res.className = 'res s' + String(r.status)[0]; res.textContent = showRes(r); } } }, h('span', {}, `#${x.n}`), ` ${req.method} ${req.path.slice(0, 34)} `, h('b', { class: 's' + String(r.status)[0] }, r.status)))); if (hist.children.length > 40) hist.lastChild.remove();
    onExchange?.(x);
  };
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go(); } });
  const tabs = h('div', { class: 'chips' }, templates.map(([name, t]) => h('button', { type: 'button', on: { click: () => set(t) } }, name)));
  const root = h('div', { class: 'reqed' }, h('p', { class: 'lbl' }, 'Start from a normal request'), tabs, h('div', { class: 'req-grid' }, h('div', {}, h('p', { class: 'lbl' }, 'Request'), ta, h('div', { class: 'req-go' }, h('button', { type: 'button', class: 'btn', 'data-act': 'send', on: { click: go } }, 'Send'), h('small', {}, 'or Ctrl + Enter')), tool), h('div', {}, h('p', { class: 'lbl' }, 'Response'), res)), h('details', { class: 'hist-box' }, h('summary', {}, 'History'), hist));
  set(templates[0][1]);
  return { root, set, log, ta };
}

const enc = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const dec = t => JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/')))));
export const jwt = { make: (head, pay, sig) => `${enc(head)}.${enc(pay)}.${sig}`, read: t => { const [a, b, c] = t.split('.'); return { head: dec(a), pay: dec(b), sig: c }; } };

// A small panel that takes a token apart so its claims can be edited by hand.
export function jwtTool(getReq, setReq) {
  const area = h('textarea', { class: 'mono', rows: 6, 'data-act': 'jwt', spellcheck: 'false', 'aria-label': 'Token contents' }), msg = h('small', {}); let t = null;
  const load = () => { const m = getReq().match(/Bearer\s+(\S+)/); try { t = jwt.read(m[1]); area.value = JSON.stringify(t.pay, null, 2); msg.textContent = `Signature kept as it is: ${t.sig.slice(0, 16)}...`; } catch { t = null; msg.textContent = 'There is no token in this request.'; } };
  return h('details', { class: 'jwt-box' }, h('summary', { 'data-act': 'jwt-open' }, 'Token tool'), h('div', {}, h('button', { type: 'button', class: 'btn ghost', 'data-act': 'jwt-read', on: { click: load } }, 'Read the token in the request'), area, h('button', { type: 'button', class: 'btn ghost', 'data-act': 'jwt-put', on: { click: () => { if (!t) load(); if (!t) return; try { const p = JSON.parse(area.value); setReq(getReq().replace(/Bearer\s+\S+/, 'Bearer ' + jwt.make(t.head, p, t.sig))); msg.textContent = 'The request now carries your version.'; } catch { msg.textContent = 'That is not valid JSON.'; } } } }, 'Put it back, edited'), msg));
}
