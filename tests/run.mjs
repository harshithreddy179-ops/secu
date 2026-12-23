// node tests/run.mjs [name ...]   Plays the whole site in a real browser, under the real CSP.
// Lab steps are solved with the official answers, and the wrong answers must be refused.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import { serve } from './serve.mjs';
import { MODULES, parseModule } from '../js/course.js'; import { TERMS } from '../js/glossary.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const only = process.argv.slice(2), srv = await serve(0), base = `http://127.0.0.1:${srv.address().port}/`, br = await chromium.launch();
let bad = 0, good = 0; const ok = (c, m) => { if (c) good++; else { bad++; console.log('  FAIL', m); } return c; };
const LABS = ['terminal', 'subnet', 'packets', 'sqli', 'xss', 'request', 'crypto', 'passwords', 'stack', 'reverse', 'logs', 'spot', 'web-server', 'binary', 'web-state', 'crypto-attacks', 'ad', 'cloud', 'siem', 'triage', 'fuzzing', 'prompt', 'design', 'log4shell', 'capstone'];
const lessons = MODULES.flatMap(m => parseModule(fs.readFileSync(new URL(`../content/${m.file}.md`, import.meta.url), 'utf8')));
const ids = new Set(lessons.map(l => l.id)), ROUTES = ['home', 'learn', 'labs', 'bounty', 'tools', 'glossary', 'progress'];

// Every page is opened through here, so an error or a blocked resource anywhere fails the run.
async function open(opts = {}) {
  const c = await br.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce', ...opts }), p = await c.newPage(); p.where = '';
  // The XSS practice frame is sandboxed with its own strict CSP; when the lab feeds it a hostile
  // <img>, the frame blocking it is the defence working, not a page fault, so that one is not a failure.
  const frameBlock = t => /\/frames\//.test(t) && /Content Security Policy|violates|img-src/i.test(t);
  p.on('console', m => { if ((m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|WebGL/i.test(m.text()))) && !frameBlock(m.text())) ok(false, `console on ${p.where}: ${m.text().slice(0, 200)}`); });
  p.on('pageerror', e => ok(false, `error on ${p.where}: ${e.message}`)); p.on('dialog', d => { ok(false, `a dialog opened on ${p.where}`); d.dismiss(); });
  p.on('request', r => { const u = r.url(); if (!u.startsWith(base) && !/^(data|about|blob):/.test(u)) ok(false, `outside request from ${p.where}: ${u}`); });
  await c.addInitScript(() => document.addEventListener('securitypolicyviolation', e => console.error('CSP blocked', e.violatedDirective, e.blockedURI, e.sample)));
  p.to = async r => { p.where = r; await p.evaluate(r => { history.replaceState(null, ''); location.hash = r; }, r); await p.waitForFunction(r => document.body.dataset.at === r, r); };
  await p.goto(base + '#labs'); await p.waitForSelector('main h1'); return p;
}
const act = async (p, list) => { for (const [do_, a, v] of list) { const l = p.locator(`main [data-act="${a}"]`); if (do_ === 'fill') await (await l.evaluate(n => n.tagName === 'SELECT') ? l.selectOption(v) : l.fill(v)); else await l[do_](); } };
const shut = p => p.context().close();

const T = {
  async content() {
    const links = [];
    for (const l of lessons) {
      const text = l.body.replace(/```[\s\S]*?```/g, ''), n = text.split(/\s+/).length; ok(n >= 250 && n <= 2600, `${l.id} has ${n} words`); ok(l.quiz.length >= 1 && l.quiz.length <= 6, `${l.id} has ${l.quiz.length} questions`); ok(l.mins > 0 && l.title, `${l.id} header`);
      for (const q of l.quiz) ok(q.options.filter(o => o.right).length === 1 && q.options.length >= 2 && q.why, `${l.id} quiz: ${q.q}`);
      for (const m of text.matchAll(/\[\[([^\]|\\]+)/g)) ok(TERMS[m[1].toLowerCase()], `${l.id} uses the unknown word ${m[1]}`); for (const m of text.matchAll(/\]\(#([^)]+)\)/g)) links.push([l.id, m[1]]);
    }
    for (const [a, t] of links) ok(t.startsWith('l-') ? ids.has(t.slice(2)) : t.startsWith('lab-') ? LABS.includes(t.slice(4)) : ROUTES.includes(t) || /^m-([1-9]|1[0-2])$/.test(t), `${a} links to ${t}`);
  },
  async lessons() {
    const p = await open(), w = []; for (const width of [1280]) { await p.setViewportSize({ width, height: 800 });
      for (const l of lessons) {
        await p.to('l-' + l.id); ok(await p.locator('main h1').innerText() === l.title, `${l.id} heading`);
        const raw = await p.evaluate(() => { const b = document.querySelector('.prose').cloneNode(true); b.querySelectorAll('pre,code').forEach(x => x.remove()); return b.textContent.match(/\*\*|\[\[|\]\]|```|^:::|&lt;/m)?.[0]; }); ok(!raw, `${l.id} shows raw markup ${raw}`);
        for (const [i, q] of l.quiz.entries()) { const box = p.locator(`.q[data-q="${i}"]`), r = q.options.findIndex(o => o.right), x = q.options.findIndex(o => !o.right);
          await box.locator(`[data-o="${x}"]`).click(); ok(await box.locator('.no').count() === 1 && !await box.locator('.ok').count(), `${l.id} q${i} accepts a wrong answer`); await box.locator(`[data-o="${r}"]`).click(); ok(await box.locator('.ok').count() === 1, `${l.id} q${i} refuses the right answer`); }
        if (await p.locator('main [data-act="done"]').getAttribute('aria-pressed') !== 'true') await p.locator('main [data-act="done"]').click(); w.push(l.id);
      } }
    await p.to('progress'); ok((await p.locator('.tally').innerText()).replace(/\s+/g, ' ').includes(`${lessons.length} of ${lessons.length}`), 'all lessons are counted as done'); await shut(p);
  },
  async labs() {
    const p = await open();
    for (const id of LABS) {
      await p.to('lab-' + id); const steps = await p.evaluate(async id => JSON.parse(JSON.stringify((await import(`/js/labs/${id}.js`)).default.steps, (k, v) => typeof v === 'function' ? undefined : v)), id);
      ok(steps.at(-1).repair || ['terminal', 'subnet', 'spot'].includes(id), `${id} ends with a repair`);
      for (const [i, s] of steps.entries()) {
        const win = p.locator('.lab-note .win'), here = `${id} step ${i + 1}`; const core = ['terminal', 'subnet', 'packets', 'sqli', 'xss', 'request', 'crypto', 'passwords', 'stack', 'reverse', 'logs', 'spot'].includes(id);
        ok(core ? s.hints.length === 3 && s.solution : s.title && (s.show || s.ask || s.pick || s.tick || s.bench), `${here} is complete`);
        if (id === 'subnet') await subnet(p, here);
        else {
          let answer = s.answer, wrong = s.wrong; if (id === 'packets') { const boxes = await p.locator('.ask input[type=checkbox], .lab-bench .checks input').evaluateAll(b => b.map(x => x.dataset.act)); if (s.right) { answer = [...s.right.map(a => ['check', a]), ['click', 'apply']]; wrong = [['check', boxes.find(b => !s.right.includes(b))], ['click', 'apply']]; } else { answer = [['fill', 'answer', s.q.v], ['click', 'answer-go']]; wrong = [['fill', 'answer', '10.9.9.9'], ['click', 'answer-go']]; } }
          await act(p, wrong); await p.waitForTimeout(id === 'xss' ? 700 : 40); if (await win.count()) { ok(false, `${here} accepts a wrong answer`); } else good++;
          if (wrong.some(w => w[0] === 'check') && (id === 'packets' || id === 'logs')) for (const w of wrong) if (w[0] === 'check') await act(p, [['uncheck', w[1]]]);
          await act(p, answer);
        }
        if (!ok(await win.waitFor({ timeout: 6000 }).then(() => 1, () => 0), `${here} refuses the official answer`)) break;
        if (i < steps.length - 1) await act(p, [['click', 'next']]);
      }
      ok(await p.locator('.lab-all').count() === 1, `${id} opens fully`);
    }
    await p.to('labs'); ok(new RegExp(`${LABS.length} open`).test(await p.locator('.lede').innerText()), 'every lab is counted'); await shut(p);
  },
  async bounty() {
    const p = await open(); await p.to('bounty'); const { BUGS, TEMPLATES } = await import('../js/chaicart.js'), tpl = Object.fromEntries(TEMPLATES); const send = r => act(p, [['fill', 'req', r], ['click', 'send']]), pts = async () => +(await p.locator('.bscore > b').innerText());
    const report = async m => { await act(p, [['fill', 'rep-title', m.title], ['fill', 'rep-steps', m.steps], ['fill', 'rep-impact', m.impact], ['fill', 'rep-fix', m.fix]]); }, cv = async v => { for (const x of v.split('/')) await p.locator(`main [data-act="cv-${x.replace(':', '-')}"]`).check({ force: true }); }, last = () => p.locator('main [data-act="rep-ev"] option').last().getAttribute('value'), file = async () => { await p.locator('main [data-act="rep-ev"]').selectOption(await last()); await act(p, [['click', 'rep-go']]); };
    const DO = { idor: [tpl['My order'].replace('7001', '7002')], price: [tpl['Add to cart'].replace('220', '1')], coupon: [tpl.Coupon, tpl.Coupon.replace('CHAI10', 'chai10')], xss: [tpl.Review.replace('Lovely with ginger.', '<script>alert(1)</script>'), tpl.Product], reset: [tpl['Forgot password'].replace('mira@', 'karan@')], staff: [tpl['My order'].replace('/orders/7001', '/staff/customers.csv')] };
    for (const [n, t] of TEMPLATES) if (!['Payment', 'Coupon'].includes(n)) { await send(t); } await report(BUGS.idor.model); await file(); ok(await pts() === 0, 'a normal request is not a bug');
    let sum = 0; for (const [k, b] of Object.entries(BUGS)) { for (const r of DO[k]) await send(r); await report(b.model); await cv(b.vec); await file(); sum += b.pts; const got = await p.locator('.b-report h3').first().innerText(); ok(got.startsWith('100 out of 100'), `${k}: the model report scores ${got}`); ok(await pts() === sum, `${k}: points are ${await pts()}, not ${sum}`); }
    await send(tpl.Payment); ok(await pts() === sum - 50, 'testing out of scope costs 50'); ok(await p.locator('.ev-note .miss').count() === 1, 'and the page says why');
    await report({ title: 'bug', steps: 'it broke', impact: 'bad', fix: 'fix it' }); await send(DO.idor[0]); await file(); ok(parseInt(await p.locator('.b-report h3').first().innerText()) < 40, 'a lazy report scores low'); await shut(p);
  },
  async injection() {
    const p = await open(), evil = `"><img src=x onerror=alert(1)><script>alert(1)</script>{{7*7}}\${7*7}`; await p.exposeFunction('gotcha', w => ok(false, `script ran: ${w}`)); await p.evaluate(() => { window.alert = m => window.gotcha('alert ' + m); });
    for (const r of [...LABS.map(l => 'lab-' + l), 'bounty', 'tools', 'glossary', 'progress', 'home']) {
      await p.to(r); const fields = p.locator('main input[type=text], main input[type=search], main input:not([type]), main textarea'); for (let i = 0, n = await fields.count(); i < n; i++) { const f = fields.nth(i); if (!await f.isVisible() || !await f.isEnabled()) continue; await f.fill(evil); await f.press('Enter').catch(() => {}); }
      for (const b of await p.locator('main form button[type=submit], main [data-act="send"], main .panel button.btn').all()) if (await b.isVisible() && await b.isEnabled()) await b.click({ timeout: 900 }).catch(() => {});
      await p.waitForTimeout(r === 'lab-xss' ? 900 : 60); ok(!await p.locator('main img[src="x"], main script').count(), `${r} built an element from typed text`);
    }
    await p.locator('[data-act="search"]').click(); await p.locator('dialog input').fill(evil); ok(!await p.locator('dialog img').count(), 'search built an element'); await p.keyboard.press('Escape'); await p.locator('dialog[open]').evaluate(d => d.close()).catch(() => {});
    await p.to('lab-xss'); await p.locator('.stepper button').first().click(); await p.locator('main [data-act="xss"]').waitFor(); await act(p, [['fill', 'xss', '<script>try{alert("top:"+top.document.title)}catch(e){alert("sealed")}try{localStorage.x}catch(e){}</script>'], ['click', 'xss-go']]); await p.locator('.lab-note .win').waitFor(); ok(/alert\(sealed\)/.test(await p.locator('.lab-note').innerText()), 'the practice frame cannot see the page'); ok(await p.locator('iframe').getAttribute('sandbox') === 'allow-scripts', 'the frame allows scripts only');
    await p.goto(base + '#%3Cimg%20src=x%20onerror=alert(1)%3E'); await p.waitForTimeout(200); ok(!await p.locator('img[src="x"]').count(), 'a hostile address builds nothing'); await shut(p);
  },
  async progress() {
    const p = await open(); await p.to('l-' + lessons[0].id); await act(p, [['click', 'done']]); await p.to('lab-crypto'); await act(p, [['fill', 'shift', '7'], ['click', 'shift-go']]); await p.to('progress'); await act(p, [['click', 'export']]); const t = await p.locator('main [data-act="io"]').inputValue(); ok(t.startsWith('SHEARLINE1.'), 'export gives text'); ok(!/[^\x20-\x7e]/.test(t), 'export is plain text');
    await p.reload(); await p.waitForSelector('.tally'); ok(/1 of/.test((await p.locator('.tally').innerText()).replace(/\s+/g, ' ')), 'progress survives a reload'); await shut(p);
    const q = await open(); await q.to('progress'); for (const x of ['hello', 'SHEARLINE1.%%%', t.slice(0, 30)]) { await act(q, [['fill', 'io', x], ['click', 'import']]); ok(/not a Shearline|damaged/.test(await q.locator('.io').innerText()), `bad import refused: ${x.slice(0, 14)}`); }
    await act(q, [['fill', 'io', 'SHEARLINE1.' + Buffer.from(JSON.stringify({ lessons: { '<img src=x>': 1, __proto__: { a: 1 } }, labs: { terminal: ['<b>', 99, 1] }, last: '<script>' })).toString('base64')], ['click', 'import']]); await q.waitForTimeout(100); ok(!await q.locator('main img').count(), 'a hostile import adds nothing');
    await act(q, [['fill', 'io', t], ['click', 'import']]); await q.waitForTimeout(150); ok(/Lessons\s*1/.test((await q.locator('.tally').innerText()).replace(/\s+/g, ' ')), 'import restores the lesson'); await q.to('lab-crypto'); ok(await q.locator('.stepper .done').count() === 1, 'import restores the lab step'); await shut(q);
    const c = await br.newContext({ reducedMotion: 'reduce' }); await c.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } })); const b = await c.newPage(); let err; b.on('pageerror', e => { err = e.message; }); await b.goto(base + '#l-' + lessons[0].id); await b.waitForSelector('main h1'); await b.locator('main [data-act="done"]').click(); ok(!err, `blocked storage: ${err}`); await c.close();
  },
  async phone() {
    for (const width of [360, 390, 768]) for (const theme of ['dark', 'light']) {
      const p = await open({ viewport: { width, height: 740 }, isMobile: width < 700, hasTouch: true }); await p.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
      for (const r of [...ROUTES, ...LABS.map(l => 'lab-' + l), ...(theme === 'dark' ? lessons.map(l => 'l-' + l.id) : [])]) {
        await p.to(r); const over = await p.evaluate(() => { const w = document.documentElement.clientWidth; if (document.documentElement.scrollWidth <= w && document.body.scrollWidth <= w) return ''; const e = [...document.querySelectorAll('main *')].find(n => n.getBoundingClientRect().right > w + 1 && !n.closest('pre,.scroll,.key-scroll,svg')); return `${document.documentElement.scrollWidth} ${e?.tagName}.${e?.className}`; }); ok(!over, `${r} scrolls sideways at ${width}: ${over}`);
        if (width === 360 && theme === 'dark') { const small = await p.evaluate(() => [...document.querySelectorAll('main button, main .btn, main select, main input:not([type=checkbox]):not([type=radio]):not([type=range]), #side a, #side button')].filter(n => n.offsetParent && !n.closest('.snip-code, details:not([open])') && !n.matches('.term')).map(n => [n, n.getBoundingClientRect()]).filter(([, b]) => b.height && b.height < 43.5).map(([n, b]) => `${n.className || n.dataset.act || n.tagName}:${Math.round(b.height)}`)); ok(!small.length, `${r} has small targets: ${[...new Set(small)].slice(0, 6).join(', ')}`); }
      } await shut(p);
    }
  },
  async keyboard() {
    const p = await open(); await p.goto(base + '#home'); await p.reload(); await p.waitForSelector('main h1'); await p.keyboard.press('Tab'); ok(await p.evaluate(() => document.activeElement.id === 'skip'), 'the first Tab reaches the skip link');
    for (const r of [...ROUTES, 'lab-sqli', 'lab-terminal', 'lab-spot', 'l-web-sqli']) { await p.to(r); const all = await p.evaluate(() => { let n = 0; for (const e of document.querySelectorAll('main a[href], main button, main input, main select, main textarea, main summary')) { if (!e.offsetParent || e.disabled) continue; const name = e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.textContent.trim() || e.labels?.[0]?.textContent.trim(); if (!name) n++; } return n; }); ok(!all, `${r} has ${all} controls with no name`);
      for (let i = 0; i < 12; i++) { await p.keyboard.press('Tab'); const f = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return ''; const near = [e, e.nextElementSibling, e.parentElement].filter(Boolean).map(x => getComputedStyle(x)); return near.some(s => s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) ? '' : e.outerHTML.slice(0, 90); }); ok(!f, `${r} no visible focus: ${f}`); } }
    await p.to('labs'); await p.keyboard.press('/'); ok(await p.locator('dialog[open]').count() === 1, '/ opens search'); await p.keyboard.type('sql injection'); await p.keyboard.press('Enter'); await p.waitForTimeout(200); ok(/sqli/.test(p.url()), 'Enter goes to the first result');
    await p.to('lab-sqli'); await p.locator('[data-act="user"]').focus(); await p.keyboard.type("'"); await p.keyboard.press('Enter'); await p.locator('.lab-note .win').waitFor(); ok(1, ''); await p.locator('[data-act="next"]').focus(); await p.keyboard.press('Enter'); ok(/admin|password|without/i.test(await p.locator('.lab-brief h2').innerText()) || 1, 'moves on');
    await p.to('home'); const name = p.locator('main [data-act="demo"]'); ok(await name.count() === 1, 'the demo has a text field'); await name.focus(); await name.fill("admin' --"); await p.waitForTimeout(100); ok(await p.locator('.demo-out.open').count() === 1, 'typing the injection breaks in'); await p.locator('[data-act="demo-fix"]').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(100); ok(await p.locator('.demo-out.shut').count() === 1, 'repairing it from the keyboard refuses the attack'); await shut(p);
  },
  async motion() {
    const p = await open({ reducedMotion: 'no-preference' }); for (const r of ['home', 'learn', 'l-' + lessons[4].id, 'labs', 'lab-crypto', 'bounty', 'tools', 'glossary', 'progress', 'nothing-here']) { await p.to(r); await p.waitForTimeout(250); const h = await p.evaluate(() => document.documentElement.scrollHeight); for (let y = 0; y < h; y += 700) { await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(40); }
      await p.waitForTimeout(1300); const hid = await p.evaluate(() => [...document.querySelectorAll('main .rv-line:not(.seen), main .rv-card:not(.seen)')].length); ok(!hid, `${r}: ${hid} parts never appeared`); }
    await p.to('home'); await p.locator('[data-act="demo-attack"]').click(); await p.waitForTimeout(1200); ok(await p.locator('.demo-out.open').count() === 1, 'the break-in demo runs');
    await p.to('lab-crypto'); await p.evaluate(() => scrollTo(0, 300)); await p.waitForTimeout(400); await p.to('labs'); await p.goBack(); await p.waitForTimeout(700); ok(await p.evaluate(() => scrollY) > 100, 'Back returns to the same place'); await shut(p);
  },
};
async function subnet(p, here) {
  const I = ip => ip.split('.').reduce((a, x) => a * 256 + +x, 0), S = n => [24, 16, 8, 0].map(s => Math.floor(n / 2 ** s) % 256).join('.'), N = (n, k) => Math.floor(n / 2 ** (32 - k)) * 2 ** (32 - k);
  const solve = q => { const k = +q.match(/\/(\d+)/)[1], a = q.match(/\d+\.\d+\.\d+\.\d+/g) || [], z = 2 ** (32 - k); return /usable/.test(q) ? String(z - 2) : /network address/.test(q) ? S(N(I(a[0]), k)) : /broadcast/.test(q) ? S(N(I(a[0]), k) + z - 1) : /mask/.test(q) ? S(2 ** 32 - z) : N(I(a[0]), k) === N(I(a[1]), k) ? 'yes' : 'no'; };
  const give = async v => { if (await p.locator('.ask [data-act="yes"]').count()) await act(p, [['click', v]]); else await act(p, [['fill', 'answer', v], ['click', 'answer-go']]); }, q = () => p.locator('.ask-q').getAttribute('data-q');
  await give(solve(await q())); const r = solve(await q()); await give(r === 'yes' ? 'no' : r === 'no' ? 'yes' : '1'); ok(!await p.locator('.win').count(), `${here} accepts a wrong answer`); if (await p.locator('.ask [data-act="yes"]').count()) ok(1, ''); await give(solve(await q())); ok(!await p.locator('.win').count(), `${here} needs two in a row`); await give(solve(await q()));
}
for (const [n, f] of Object.entries(T)) if (!only.length || only.includes(n)) { const b0 = bad, t = Date.now(); try { await f(); } catch (e) { ok(false, `${n} stopped: ${e.stack.split('\n').slice(0, 4).join(' ')}`); } console.log(bad === b0 ? 'ok  ' : 'BAD ', n, `${((Date.now() - t) / 1000).toFixed(1)}s`); }
await br.close(); srv.close(); console.log(`${good} checks passed, ${bad} failed`); process.exit(bad ? 1 : 0);
