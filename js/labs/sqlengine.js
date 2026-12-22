// A toy SQL engine, just big enough to be injected into. Read-only: SELECT,
// WHERE, LIKE, UNION, ORDER BY, LIMIT, comments and ? placeholders.
class SqlError extends Error {}
export { SqlError };
const KW = new Set(['SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'UNION', 'ALL', 'ORDER', 'BY', 'LIMIT', 'LIKE', 'NULL', 'IS', 'AS', 'ASC', 'DESC', 'TRUE', 'FALSE', 'IN']);

// Tokens keep their position so the page can colour the query as the engine reads it.
export function lex(sql) {
  const T = []; let i = 0;
  while (i < sql.length) {
    const c = sql[i], at = i;
    if (/\s/.test(c)) { i++; continue; }
    if (sql.startsWith('--', i) || c === '#') { while (i < sql.length && sql[i] !== '\n') i++; T.push({ k: 'comment', at, end: i }); continue; }
    if (sql.startsWith('/*', i)) { const e = sql.indexOf('*/', i + 2); i = e < 0 ? sql.length : e + 2; T.push({ k: 'comment', at, end: i }); continue; }
    if (c === "'") { let v = ''; i++; for (;;) { if (i >= sql.length) { T.push({ k: 'bad', at, end: i }); return T; } if (sql[i] === "'") { if (sql[i + 1] === "'") { v += "'"; i += 2; continue; } i++; break; } v += sql[i++]; } T.push({ k: 'str', v, at, end: i }); continue; }
    let m;
    if ((m = sql.slice(i).match(/^\d+(\.\d+)?/))) { i += m[0].length; T.push({ k: 'num', v: +m[0], at, end: i }); continue; }
    if ((m = sql.slice(i).match(/^[A-Za-z_][\w.]*/))) { i += m[0].length; const u = m[0].toUpperCase(); T.push(KW.has(u) ? { k: 'kw', v: u, at, end: i } : { k: 'id', v: m[0].toLowerCase(), at, end: i }); continue; }
    if ((m = sql.slice(i).match(/^(<>|!=|<=|>=|\|\||[=<>(),*?;+\-])/))) { i += m[0].length; T.push({ k: 'op', v: m[0], at, end: i }); continue; }
    T.push({ k: 'bad', at, end: at + 1 }); i++;
  }
  return T;
}
export function query(tables, sql, params = []) {
  const T = lex(sql).filter(t => t.k !== 'comment'); let i = 0, used = 0;
  const near = () => { const t = T[i]; throw new SqlError(t ? (t.k === 'bad' ? `unterminated string near ${sql.slice(t.at, t.at + 14)}` : `syntax error near "${sql.slice(t.at, t.at + 14)}"`) : 'syntax error: query ended too early'); };
  const is = v => T[i] && (T[i].k === 'kw' || T[i].k === 'op') && T[i].v === v;
  const eat = v => { if (is(v)) { i++; return true; } return false; }; const need = v => { if (!eat(v)) near(); };
  if (T.some(t => t.k === 'bad')) { i = T.findIndex(t => t.k === 'bad'); near(); }
  const or = () => { let a = and(); while (eat('OR')) { const l = a, r = and(); a = x => truth(l(x)) || truth(r(x)); } return a; };
  const and = () => { let a = not(); while (eat('AND')) { const l = a, r = not(); a = x => truth(l(x)) && truth(r(x)); } return a; };
  const not = () => { if (eat('NOT')) { const a = not(); return x => !truth(a(x)); } return cmp(); };
  const truth = v => typeof v === 'string' ? parseFloat(v) > 0 : !!v;
  const eq = (a, b) => a == null || b == null ? false : typeof a === typeof b ? a === b : String(+a) === String(+b) && String(a) !== '' && String(b) !== '';
  const cmp = () => {
    const a = cat();
    if (eat('IS')) { const n = eat('NOT'); need('NULL'); return x => (a(x) == null) !== n; }
    const neg = is('NOT') && (i++, true);
    if (eat('LIKE')) { const b = cat(); return x => { const re = new RegExp('^' + String(b(x) ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '[\\s\\S]*').replace(/_/g, '[\\s\\S]') + '$', 'i'); return re.test(String(a(x) ?? '')) !== neg; }; }
    if (eat('IN')) { need('('); const L = [cat()]; while (eat(',')) L.push(cat()); need(')'); return x => L.some(f => eq(a(x), f(x))) !== neg; }
    if (neg) near();
    const o = T[i]?.k === 'op' && ['=', '!=', '<>', '<', '>', '<=', '>='].includes(T[i].v) ? T[i++].v : null; if (!o) return a; const b = cat();
    return x => { const l = a(x), r = b(x); if (l == null || r == null) return false; return o === '=' ? eq(l, r) : o === '!=' || o === '<>' ? !eq(l, r) : o === '<' ? l < r : o === '>' ? l > r : o === '<=' ? l <= r : l >= r; };
  };
  const cat = () => { let a = prim(); while (is('||')) { i++; const l = a, r = prim(); a = x => String(l(x) ?? '') + String(r(x) ?? ''); } return a; };
  const prim = () => {
    const t = T[i]; if (!t) near();
    if (eat('(')) { const a = or(); need(')'); return a; }
    if (eat('-')) { const a = prim(); return x => -a(x); }
    if (t.k === 'str' || t.k === 'num') { i++; return () => t.v; } if (eat('NULL')) return () => null; if (eat('TRUE')) return () => 1; if (eat('FALSE')) return () => 0;
    if (eat('?')) { const n = used++; if (n >= params.length) throw new SqlError('a ? has no value'); return () => params[n]; }
    if (t.k === 'id') { i++; if (eat('(')) { if (t.v === 'version') { need(')'); return () => 'ToySQL 1.0'; } throw new SqlError(`no such function: ${t.v}`); } const f = x => { if (!Object.hasOwn(x, t.v)) throw new SqlError(`no such column: ${t.v}`); return x[t.v]; }; f.col = t.v; return f; }
    near();
  };
  const select = () => {
    need('SELECT'); const cols = []; do { if (eat('*')) cols.push('*'); else { const f = or(); let name = f.col || 'value'; if (eat('AS')) { if (T[i]?.k !== 'id') near(); name = T[i++].v; } cols.push({ f, name }); } } while (eat(','));
    let rows = [{}], keys = [];
    if (eat('FROM')) { const t = T[i++]; if (t?.k !== 'id') { i--; near(); } if (!Object.hasOwn(tables, t.v)) throw new SqlError(`no such table: ${t.v}`); rows = tables[t.v]; keys = Object.keys(rows[0]); }
    if (cols.includes('*') && !keys.length) throw new SqlError('no table given');
    const blank = Object.fromEntries(keys.map(q => [q, null])); for (const c of cols) if (c !== '*' && c.f.col && !keys.includes(c.f.col)) throw new SqlError(`no such column: ${c.f.col}`);
    let w = null; if (eat('WHERE')) { w = or(); w(blank); }
    const names = cols.flatMap(c => c === '*' ? keys : [c.name]);
    return { names, src: rows, run: () => rows.filter(r => !w || truth(w(r))).map(r => cols.flatMap(c => c === '*' ? keys.map(q => r[q]) : [c.f(r)])) };
  };
  const first = select(); const parts = [first], alls = [];
  while (eat('UNION')) { alls.push(eat('ALL')); const n = select(); if (n.names.length !== first.names.length) throw new SqlError('SELECTs to the left and right of UNION do not have the same number of result columns'); parts.push(n); }
  let ord; if (eat('ORDER')) { need('BY'); ord = []; do { const t = T[i++]; if (!t || !['num', 'id'].includes(t.k)) { i--; near(); } const n = t.k === 'num' ? t.v - 1 : first.names.indexOf(t.v); if (t.k === 'num' && (n < 0 || n >= first.names.length)) throw new SqlError(`ORDER BY term out of range: should be between 1 and ${first.names.length}`); if (n < 0) throw new SqlError(`no such column: ${t.v}`); const down = eat('DESC'); if (!down) eat('ASC'); ord.push([n, down]); } while (eat(',')); }
  let lim = Infinity; if (eat('LIMIT')) { if (T[i]?.k !== 'num') near(); lim = T[i++].v; }
  if (eat(';') && i < T.length) throw new SqlError('only one statement is allowed at a time'); if (i < T.length) near();
  if (used < params.length) throw new SqlError(`${params.length} values were given for ${used} placeholders`);
  let rows = first.run(); parts.slice(1).forEach((p, n) => { rows = rows.concat(p.run()); if (!alls[n]) { const seen = new Set(); rows = rows.filter(r => { const q = JSON.stringify(r); return !seen.has(q) && seen.add(q); }); } });
  if (ord) rows.sort((a, b) => { for (const [n, down] of ord) { if (a[n] === b[n]) continue; const c = a[n] == null ? -1 : b[n] == null ? 1 : a[n] < b[n] ? -1 : 1; return down ? -c : c; } return 0; });
  return { cols: first.names, rows: rows.slice(0, lim) };
}

// Splits a built query into coloured pieces: what the programmer wrote, what the
// visitor typed that is still just data, and what the visitor typed that became code.
export function pieces(parts) {
  const sql = parts.map(p => p.t).join(''); const user = []; let at = 0;
  for (const p of parts) { if (p.user) user.push([at, at + p.t.length]); at += p.t.length; }
  const T = lex(sql); const kind = new Array(sql.length).fill('own');
  for (const [a, b] of user) for (let j = a; j < b; j++) { const t = T.find(x => j >= x.at && j < x.end); const wrapped = t && t.k === 'str' && t.at < a && (t.end > b || j < t.end - 1); const open = t && t.k === 'bad' && t.at < a; kind[j] = wrapped ? 'data' : t?.k === 'comment' ? 'code' : open ? 'data' : 'code'; }
  for (const t of T) if (t.k === 'comment') for (let j = t.at; j < t.end; j++) if (kind[j] === 'own') kind[j] = 'dead';
  const out = []; for (let j = 0; j < sql.length; j++) { if (out.length && out.at(-1).k === kind[j]) out.at(-1).t += sql[j]; else out.push({ k: kind[j], t: sql[j] }); } return out;
}
