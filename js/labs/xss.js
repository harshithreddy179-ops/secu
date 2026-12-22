import { h, clear } from '../dom.js';

const PAGE = b => `<!doctype html><meta charset="utf-8"><style>body{font:16px/1.5 system-ui,sans-serif;margin:16px;color:#17130a;background:#fff}input{font:inherit;padding:8px;width:90%}h1{font-size:19px;margin:0 0 8px}</style><body>${b}`;
export const CTX = [
  { name: 'Between tags', tpl: ['<p>Results for ', '</p>'], page: q => PAGE(`<h1>Trail Finder</h1><p>Results for ${q}</p><p>No trails found.</p>`), attack: '<script>alert(1)</script>' },
  { name: 'Inside an attribute', tpl: ['<input name="q" value="', '">'], page: q => PAGE(`<h1>Trail Finder</h1><input name="q" value="${q}">`), attack: '"><script>alert(1)</script>' },
  { name: 'Inside a script', tpl: ['<script>\n  var city = "', '";\n</script>'], page: q => PAGE(`<h1>Trail Finder</h1><p>Trails near <b id="c"></b></p><script>var city = "${q}"; document.getElementById("c").textContent = city;</script>`), attack: '";alert(1);//' },
];
const html = q => q.replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const ENC = {
  none: ['Nothing', q => q], strip: ['Delete the word "script"', q => q.replace(/script/gi, '')],
  html: ['HTML-encode  & < > " \'', html], js: ['JavaScript string escape  (\\u0022 style)', q => q.replace(/[^\w ]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'))], url: ['URL-encode  (%22 style)', q => encodeURIComponent(q)],
};
const RIGHT = ['html', 'html', 'js'];
const st = (title, brief, hints, pay, wrong) => ({ title, brief, hints, solution: 'Type `' + pay + '`', answer: [['fill', 'xss', pay], ['click', 'xss-go']], wrong: [['fill', 'xss', wrong], ['click', 'xss-go']] });

export default {
  steps: [
    st('Between tags', 'Trail Finder puts your search text straight into its page. The browser cannot tell your text from the site\'s own HTML.\n\nMake the page run `alert(1)`. The practice page lives in a sealed frame, so nothing here can touch the rest of this site.', ['What would the browser do if your text contained a tag?', 'There is a tag that runs JavaScript.', '`<script>alert(1)</script>`'], CTX[0].attack, 'forest walk'),
    st('Inside an attribute', 'Now your text sits inside `value="..."`. A tag placed there is only text, because the browser is still reading the attribute.\n\nGet out of the attribute first.', ['Which character ends the attribute?', 'Close the quote, then close the tag with `>`.', '`"><script>alert(1)</script>`'], CTX[1].attack, '<script>alert(1)</script>'),
    st('Inside a script', 'This time your text lands in a JavaScript string. You are already inside a script, so you need no tags at all.', ['End the string, then end the statement.', 'After your code, the leftover `";` would be a syntax error. Comment it out.', '`";alert(1);//`'], CTX[2].attack, 'alert(1)'),
    { title: 'Encode for the place', repair: true, brief: 'The repair is to **encode on output**: turn special characters into harmless versions of themselves. Which version depends on where the text lands.\n\nPick an encoder for each place. The lab replays all three attacks, and also checks that a normal search such as `Fish & "Chips"` still looks right.', hints: ['Between tags and inside a quoted attribute, the browser is reading HTML.', 'Inside a script it is reading JavaScript. HTML codes mean nothing there.', 'HTML, HTML, JavaScript.'], solution: 'HTML-encode for the first two. JavaScript string escape for the third.', answer: [['fill', 'enc0', 'html'], ['fill', 'enc1', 'html'], ['fill', 'enc2', 'js'], ['click', 'enc-go']], wrong: [['fill', 'enc0', 'strip'], ['fill', 'enc1', 'html'], ['fill', 'enc2', 'html'], ['click', 'enc-go']] },
  ],
  mount(ctx) {
    const panel = h('div', { class: 'panel' }), hold = h('div', { class: 'frame-hold' });
    ctx.bench.append(panel); let cleanup = () => {};
    // Loads a fresh sealed frame, hands it one page, and reports whether alert() ran.
    const run = page => new Promise(res => {
      cleanup(); let fired = null, t;
      const fr = h('iframe', { sandbox: 'allow-scripts', src: 'frames/xss.html', title: 'Practice page', class: 'xss-frame' });
      const on = e => { if (e.source !== fr.contentWindow || !e.data || typeof e.data !== 'object') return; const k = e.data.shearline; if (k === 'ready') fr.contentWindow.postMessage(page, '*'); else if (k === 'alert') { fired = String(e.data.text); } if (k === 'done' || k === 'alert') { clearTimeout(t); t = setTimeout(end, 60); } };
      const end = () => { removeEventListener('message', on); res(fired); }; cleanup = () => { clearTimeout(t); removeEventListener('message', on); };
      addEventListener('message', on); t = setTimeout(end, 4000); clear(hold, fr);
    });
    function attack(i) {
      const c = CTX[i], src = h('pre', { class: 'sql' }), paint = () => clear(src, h('span', { class: 'sq-own' }, c.tpl[0]), h('span', { class: 'sq-code' }, inp.value), h('span', { class: 'sq-own' }, c.tpl[1]));
      const inp = h('input', { 'data-act': 'xss', class: 'mono', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', on: { input: () => paint() } }); paint();
      const form = h('form', { class: 'ans', on: { submit: async e => { e.preventDefault(); const f = await run(c.page(inp.value)); if (f != null) ctx.pass(`alert(${f}) ran. A real attacker would run something that acts as the visitor.`); else ctx.no(i === 1 && /^</.test(inp.value) ? 'Your tag is sitting inside the attribute as plain text. Close the attribute first.' : 'The page loaded and nothing ran. Look at the source with your text in it.'); } } }, h('label', {}, h('span', {}, 'Search Trail Finder'), inp), h('button', { class: 'btn', type: 'submit', 'data-act': 'xss-go' }, 'Load the page'));
      clear(panel, form, h('p', { class: 'lbl' }, 'What the server sends'), src, h('p', { class: 'lbl' }, 'What the browser shows'), hold); clear(hold, h('p', { class: 'dim' }, 'Load the page to see it.'));
    }
    function repair() {
      const sel = CTX.map((c, i) => h('select', { 'data-act': 'enc' + i }, Object.entries(ENC).map(([k, [t]]) => h('option', { value: k }, t)))), out = h('ul', { class: 'regress', 'aria-live': 'polite' });
      const form = h('form', { class: 'stackf', on: { submit: async e => {
        e.preventDefault(); clear(out); let ok = true;
        for (let i = 0; i < 3; i++) { const f = ENC[sel[i].value][1], fired = await run(CTX[i].page(f(CTX[i].attack))), looks = sel[i].value === RIGHT[i] || sel[i].value === 'none' && i === 0; let t = fired != null ? 'the attack still runs' : 'the attack is only text now'; let good = fired == null;
          if (good && !looks) { good = false; t = sel[i].value === 'strip' ? 'this attack stopped, but <img onerror> needs no "script". And a search for "manuscript" is ruined' : 'the attack stopped, but Fish & "Chips" now shows as codes'; } ok &&= good; out.append(h('li', { class: good ? 'ok' : 'no' }, `${CTX[i].name}: ${t}.`)); }
        ok ? ctx.pass('Same text, three places, two encoders. Real template engines do the HTML part for you, so leave that switched on.') : ctx.no('One of the places is still wrong. Read the list.');
      } } }, CTX.map((c, i) => h('label', {}, h('span', {}, c.name), sel[i])), h('button', { class: 'btn', type: 'submit', 'data-act': 'enc-go' }, 'Replay the attacks'));
      clear(panel, form, out, hold); clear(hold);
    }
    return { step: i => { cleanup(); i < 3 ? attack(i) : repair(); }, destroy: () => cleanup() };
  },
};
