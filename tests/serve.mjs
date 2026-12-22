// Static server that applies the headers from vercel.json, so tests see the real CSP.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), conf = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json')));
const rules = conf.headers.map(r => [new RegExp('^' + r.source + '$'), r.headers]);
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', md: 'text/markdown; charset=utf-8', woff2: 'font/woff2', json: 'application/json' };
export const serve = port => new Promise(ok => { const s = http.createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(root, p === '/' ? 'index.html' : p); for (const [re, hs] of rules) if (re.test(p)) for (const h of hs) r.setHeader(h.key, h.value);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end('not found'); } r.setHeader('Cache-Control', 'no-store'); r.setHeader('Content-Type', T[path.extname(f).slice(1)] || 'application/octet-stream'); fs.createReadStream(f).pipe(r);
}); s.listen(port, '127.0.0.1', () => ok(s)); });
if (process.argv[1] === fileURLToPath(import.meta.url)) { const port = +process.argv[2] || 4173; await serve(port); console.log(`http://127.0.0.1:${port}`); }
