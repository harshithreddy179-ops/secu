import { h, clear } from '../dom.js';
import { query, pieces } from './sqlengine.js';

export const DB = {
  users: [{ id: 1, name: 'admin', password: 'harbour-lamp-88', role: 'admin' }, { id: 2, name: 'asha', password: 'monsoon-42', role: 'customer' }, { id: 3, name: 'ben', password: 'paper-crane', role: 'customer' }],
  products: [{ id: 1, name: 'Hook pick', price: 240 }, { id: 2, name: 'Tension wrench', price: 180 }, { id: 3, name: 'Practice lock', price: 650 }, { id: 4, name: 'Rake', price: 220 }],
};
export const loginParts = (u, p) => [{ t: "SELECT id, name, role FROM users WHERE name = '" }, { t: u, user: 1 }, { t: "' AND password = '" }, { t: p, user: 1 }, { t: "'" }];
export const searchParts = q => [{ t: "SELECT name, price FROM products WHERE name LIKE '%" }, { t: q, user: 1 }, { t: "%'" }];
const sqlOf = p => p.map(x => x.t).join('');
export function sqlLine(parts) { return h('pre', { class: 'sql', 'aria-label': 'The query the server builds' }, pieces(parts).map(p => h('span', { class: 'sq-' + p.k }, p.t))); }

// Reads the learner's repaired line: a query string and a list of values.
export function parseFix(src, vars) {
  const m = src.trim().match(/^(?:return\s+|const\s+\w+\s*=\s*)?(?:await\s+)?db\.query\(\s*(["'`])([\s\S]*?)\1\s*(?:,\s*\[([\s\S]*?)\]\s*)?\)\s*;?$/);
  if (!m) throw new Error('Keep the shape  db.query("SELECT ...", [value, value])  so the lab can read it.');
  if (/\$\{|["'`]\s*\+/.test(m[2])) throw new Error('The visitor text is still being joined into the query string.');
  const vals = (m[3] || '').split(',').map(x => x.trim()).filter(Boolean).map(x => { const parts = x.split('+').map(y => y.trim()); return v => parts.map(y => { const q = y.match(/^(["'`])(.*)\1$/); if (q) return q[2]; if (!vars.includes(y)) throw new Error(`I do not know the variable ${y}. Use ${vars.join(' and ')}.`); return v[y]; }).join(''); });
  return v => query(DB, m[2], vals.map(f => f(v)));
}
const START = `db.query("SELECT id, name, role FROM users WHERE name = '" + user + "' AND password = '" + pass + "'")`;
const FIX = 'db.query("SELECT id, name, role FROM users WHERE name = ? AND password = ?", [user, pass])';

export default {
  steps: [
    { title: 'Make it stumble', brief: "This shop builds its login query by gluing your text between two quote marks. The panel shows the query as you type.\n\nType something in **Name** that breaks the query and causes a database error.", hints: ['What marks the end of a piece of text in SQL?', "A single quote. What if your name contains one, like O'Neil?", "Type `'` as the name and press Sign in."], solution: "Put a single `'` in the name box. The database sees one quote too many and complains.", answer: [['fill', 'user', "'"], ['click', 'login']], wrong: [['fill', 'user', 'asha'], ['click', 'login']] },
    { title: 'Sign in without a password', brief: 'An error proves your text reaches the query as **code**. Now use it.\n\nSign in as `admin` without knowing the password. In SQL, two dashes `--` start a comment, and the rest of the line is ignored.', hints: ["End the name early with a quote, so that you are writing SQL.", 'Then make the password check disappear with a comment.', "Name: `admin' --` with any password, or none."], solution: "Name: `admin' --`. The query now ends after the name. The password test is only a comment.", answer: [['fill', 'user', "admin' --"], ['click', 'login']], wrong: [['fill', 'user', 'admin'], ['fill', 'pass', 'guess'], ['click', 'login']] },
    { title: 'Count the columns', brief: "The product search has the same flaw. `UNION` can glue a second result under the first, but only if both have the **same number of columns**.\n\nFind the number with a `UNION SELECT` that works.", hints: ["Close the text, then add your own SELECT: `x' UNION SELECT NULL --`", 'The error tells you the counts do not match. Add another `NULL`.', "`x' UNION SELECT NULL, NULL --`"], solution: "Search for `x' UNION SELECT NULL, NULL --`. Two columns, so no error.", answer: [['fill', 'q', "x' UNION SELECT NULL, NULL --"], ['click', 'search']], wrong: [['fill', 'q', "x' UNION SELECT NULL --"], ['click', 'search']] },
    { title: 'Read another table', brief: 'Two columns means you can carry two values out at a time. The site has a table called `users` with columns `name` and `password`.\n\nMake the search list every user and password.', hints: ['Swap the two `NULL`s for column names.', 'Add `FROM users`.', "`x' UNION SELECT name, password FROM users --`"], solution: "Search for `x' UNION SELECT name, password FROM users --`.", answer: [['fill', 'q', "x' UNION SELECT name, password FROM users --"], ['click', 'search']], wrong: [['fill', 'q', 'pick'], ['click', 'search']] },
    { title: 'Repair the login', repair: true, brief: 'Removing quote marks is a losing game. The repair is to send the query and the values **separately**, so that values can never become code.\n\nRewrite the line. Put a `?` where each value goes, with no quotes around it, then list the values in order. The lab signs in with real details, then replays the attacks against your version.', hints: ['Start with `WHERE name = ? AND password = ?`.', 'After the query string, add a comma and a list: `[user, pass]`.', 'No `+` signs and no `\'` marks should be left.'], solution: '`' + FIX + '`', answer: [['fill', 'fix', FIX], ['click', 'fix-go']], wrong: [['fill', 'fix', START], ['click', 'fix-go']] },
  ],
  mount(ctx) {
    const result = r => !r ? null : r.err ? h('p', { class: 'db-err' }, 'Database error: ' + r.err) : h('div', { class: 'tbl' }, h('table', {}, h('thead', {}, h('tr', {}, r.cols.map(c => h('th', { scope: 'col' }, c)))), h('tbody', {}, r.rows.length ? r.rows.map(x => h('tr', {}, x.map(v => h('td', {}, v == null ? h('i', {}, 'NULL') : String(v))))) : h('tr', {}, h('td', { colspan: r.cols.length }, 'No rows')))));
    const go = parts => { try { return query(DB, sqlOf(parts)); } catch (e) { return { err: e.message }; } };
    const field = (label, act, on) => { const input = h('input', { type: 'text', 'data-act': act, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', on: { input: on } }); return [input, h('label', {}, h('span', {}, label), input)]; };
    const legend = () => h('p', { class: 'legend' }, h('span', { class: 'sq-own' }, 'the shop wrote this'), h('span', { class: 'sq-data' }, 'your text, still data'), h('span', { class: 'sq-code' }, 'your text, now code'));
    function login() {
      const line = h('div'), out = h('div', { 'aria-live': 'polite' }); const paint = () => clear(line, sqlLine(loginParts(u.value, p.value)));
      const [u, ul] = field('Name', 'user', paint), [p, pl] = field('Password', 'pass', paint); paint();
      const form = h('form', { class: 'fake-login', on: { submit: e => {
        e.preventDefault(); const r = go(loginParts(u.value, p.value));
        clear(out, r.err ? result(r) : r.rows.length ? h('p', { class: 'in' }, `Signed in as ${r.rows[0][1]} (${r.rows[0][2]})`) : h('p', { class: 'out' }, 'Wrong name or password.'));
        if (ctx.i === 0) r.err ? ctx.pass('The quote ended the text early. The database tried to read the rest as SQL.') : ctx.no('The query ran without an error. Look at what surrounds your text.');
        else if (r.err) ctx.no('That broke the query. Look at what is left over after your text.');
        else if (r.rows[0]?.[1] === 'admin' && p.value !== DB.users[0].password) ctx.pass('Admin, and no password. The check was still there, but it had become a comment.'); else ctx.no(r.rows.length ? `You are in, but as ${r.rows[0][1]}. The step asks for admin.` : 'Still refused. The password test is still part of the query.');
      } } }, ul, pl, h('button', { class: 'btn', type: 'submit', 'data-act': 'login' }, 'Sign in'));
      return [h('h3', {}, 'Pick & Pin Supplies'), form, legend(), line, out];
    }
    function search() {
      const line = h('div'), out = h('div', { 'aria-live': 'polite' }); const paint = () => clear(line, sqlLine(searchParts(q.value))); const [q, ql] = field('Search products', 'q', paint); paint();
      const form = h('form', { class: 'fake-login', on: { submit: e => {
        e.preventDefault(); const r = go(searchParts(q.value)); clear(out, result(r));
        if (r.err) return ctx.no(/UNION/.test(r.err) ? 'The column counts differ. Add one more.' : 'The database could not read that. Check your quote and your comment.');
        if (ctx.i === 2) /union\s+(all\s+)?select/i.test(q.value) ? ctx.pass('Two columns. No error means the counts match.') : ctx.no('That is an ordinary search. Add a UNION SELECT after closing the text.');
        else { const s = JSON.stringify(r.rows); DB.users.every(x => s.includes(x.password)) ? ctx.pass('Every password, out through a search box. Storing them as plain text made it worse.') : ctx.no('The result does not hold the passwords yet.'); }
      } } }, ql, h('button', { class: 'btn', type: 'submit', 'data-act': 'search' }, 'Search'));
      return [h('h3', {}, 'Pick & Pin Supplies'), form, legend(), line, out];
    }
    function fix() {
      const ta = h('textarea', { 'data-act': 'fix', class: 'mono', rows: 5, spellcheck: 'false', autocapitalize: 'off', 'aria-label': 'The login line' }); ta.value = START; const out = h('div', { class: 'regress', 'aria-live': 'polite' });
      const form = h('form', { on: { submit: e => {
        e.preventDefault(); clear(out); let run; try { run = parseFix(ta.value, ['user', 'pass']); } catch (x) { ctx.no(x.message); return; }
        const T = [['Asha signs in with her real password', { user: 'asha', pass: 'monsoon-42' }, 1], ['Asha with a wrong password is refused', { user: 'asha', pass: 'nope' }, 0], ["Attack: admin' --", { user: "admin' --", pass: '' }, 0], ["Attack: ' OR '1'='1", { user: "' OR '1'='1", pass: "' OR '1'='1" }, 0], ["A real name with a quote, O'Neil, causes no error", { user: "O'Neil", pass: 'x' }, 0]];
        const res = T.map(([t, v, want]) => { let got, err; try { got = run(v).rows; } catch (x) { err = x.message; } return { t, ok: !err && (want ? got.length === 1 && got[0].includes(v.user) : got.length === 0), err }; });
        clear(out, h('ul', {}, res.map(r => h('li', { class: r.ok ? 'ok' : 'no' }, r.t, r.err ? h('small', {}, ' ' + r.err) : null))));
        res.every(r => r.ok) ? ctx.pass('The database reads the query first and the values second. A quote in a name is now just a quote.') : ctx.no('Some checks failed. Look at the list to see which.');
      } } }, h('label', { class: 'lbl' }, 'login.js, line 14'), ta, h('button', { class: 'btn', type: 'submit', 'data-act': 'fix-go' }, 'Run the checks'));
      return [h('h3', {}, 'The code behind the login'), form, out];
    }
    const panel = h('div', { class: 'panel shop' }); ctx.bench.append(panel);
    return { step: i => clear(panel, i < 2 ? login() : i < 4 ? search() : fix()) };
  },
};
