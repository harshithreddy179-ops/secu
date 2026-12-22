// node tests/shot.mjs outdir route[,route] [width] [height] [theme]
import { createRequire } from 'node:module'; import { serve } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'); const [out, routes, w = 1440, hh = 900, theme = 'dark', full] = process.argv.slice(2);
const s = await serve(0), base = `http://127.0.0.1:${s.address().port}/`, b = await chromium.launch(), c = await b.newContext({ viewport: { width: +w, height: +hh }, hasTouch: +w < 700, isMobile: +w < 700 });
await c.addInitScript(t => { try { localStorage.setItem('shearline-theme', t); } catch { /* blank page */ } }, theme); const p = await c.newPage(); p.on('console', m => ['error', 'warning'].includes(m.type()) && console.log(m.text())); p.on('pageerror', e => console.log('ERR', e.stack));
for (const r of routes.split(',')) { const [hash, y] = r.split('@'); await p.goto('about:blank'); await p.goto(base + '#' + hash); await p.waitForTimeout(900); if (y) { await p.evaluate(y => scrollTo({ top: +y, behavior: 'instant' }), y); await p.waitForTimeout(500); } await p.screenshot({ path: `${out}/${hash}${y ? '-' + y : ''}-${w}-${theme}.png`, fullPage: !!full }); }
await b.close(); s.close();
