import { h, clear } from '../dom.js';

// ---- a tiny file system ----
const f = (t, mode = 0o644, x = {}) => ({ t, mode, owner: 'learner', ...x });
const d = (kids, mode = 0o755, x = {}) => ({ kids, mode, owner: 'learner', ...x });
const b64 = t => btoa(t);
const hits = [['203.0.113.77', 41], ['198.51.100.4', 17], ['192.0.2.18', 23], ['192.0.2.60', 9]];
const access = () => { const out = []; for (let i = 0; i < 41; i++) for (const [ip, n] of hits) if (i < n) out.push(`${ip} GET /${['', 'menu', 'login', 'about', 'cart'][(i * 7 + n) % 5]} ${i % 6 ? 200 : 404}`); return out.join('\n') + '\n'; };
const app = () => { const out = []; for (let i = 0; i < 160; i++) out.push(i === 97 ? '09:37 ERROR vault: door jammed, override word is TUMBLER' : `0${8 + (i / 60 | 0)}:${String(i % 60).padStart(2, '0')} ${i % 9 === 0 ? 'WARN  cache: slow read' : 'INFO  web: request served'}`); return out.join('\n') + '\n'; };
export const makeFS = () => d({
  home: d({ learner: d({
    'readme.txt': f('Welcome. Each step hides one word.\nWhen you find it, type:  submit WORD\n'),
    '.keyhole': f('You looked for hidden files. The word is WARD.\n'),
    'locked box': d({ 'inner note.txt': f('Spaces in names need quotes. The word is SPRING.\n') }),
    logs: d({ 'app.log': f(app()), 'access.log': f(access()) }),
    toolbox: d({ picks: d({ 'hook.txt': f('a hook pick\n'), 'rake.txt': f('a rake pick\n') }), old: d({ archive: d({ 'spare.key': f('Buried deep. The word is PLUG.\n') }) }) }),
    'id_demo': f('-----BEGIN DEMO KEY-----\nnot a real key, only a prop for this lab\n-----END DEMO KEY-----\n', 0o644),
    'staff.csv': f('name role badge\nasha guard 4417\nben baker 2093\ncleo locksmith 7781\ndev driver 3306\n'),
    'message.b64': f(b64('Encoding is not encryption. The word is BITTING.') + '\n'),
  }) }),
  etc: d({ hostname: f('shearline\n', 0o644, { owner: 'root' }), passwd: f('root:x:0:0:root:/root:/bin/bash\nlearner:x:1000:1000::/home/learner:/bin/bash\n', 0o644, { owner: 'root' }), shadow: f('root:!:19000::::::\n', 0o640, { owner: 'root' }) }, 0o755, { owner: 'root' }),
  tmp: d({}, 0o777),
}, 0o755, { owner: 'root' });

const HOME = '/home/learner';
const rwx = (n, dir) => (dir ? 'd' : '-') + [6, 3, 0].map(x => ((n >> x & 4) ? 'r' : '-') + ((n >> x & 2) ? 'w' : '-') + ((n >> x & 1) ? 'x' : '-')).join('');

export function shell(fs) {
  const sh = { cwd: HOME, history: [], fs };
  const norm = p => { const a = (p.startsWith('/') ? p : p === '~' || p.startsWith('~/') ? HOME + p.slice(1) : sh.cwd + '/' + p).split('/'), o = []; for (const x of a) { if (!x || x === '.') continue; if (x === '..') o.pop(); else o.push(x); } return '/' + o.join('/'); };
  const at = p => { let n = fs; for (const x of norm(p).split('/').filter(Boolean)) { if (!n.kids || !Object.hasOwn(n.kids, x)) return null; n = n.kids[x]; } return n; };
  const can = (n, bit) => ((n.owner === 'learner' ? n.mode >> 6 : n.mode) & bit) !== 0;
  const E = m => { const e = new Error(m); e.sh = 1; throw e; };
  const read = (c, p) => { const n = at(p); if (!n) E(`${c}: ${p}: No such file or directory`); if (n.kids) E(`${c}: ${p}: Is a directory`); if (!can(n, 4)) E(`${c}: ${p}: Permission denied`); return n.t; };
  const lines = t => { const a = t.split('\n'); if (a.at(-1) === '') a.pop(); return a; };
  const join = a => a.length ? a.join('\n') + '\n' : '';
  const flags = (a, vals = '') => { const o = {}, r = []; for (let i = 0; i < a.length; i++) { const x = a[i]; if (/^-[a-zA-Z]/.test(x)) { for (let j = 1; j < x.length; j++) { if (vals.includes(x[j])) { o[x[j]] = x.slice(j + 1) || a[++i]; break; } o[x[j]] = true; } } else r.push(x); } return [o, r]; };
  const input = (c, files, stdin) => files.length ? files.map(p => read(c, p)).join('') : stdin ?? E(`${c}: give me a file, or pipe something in`);
  const rx = (p, i) => { try { return new RegExp(p, i ? 'i' : ''); } catch { E(`grep: bad pattern: ${p}`); } };
  const walk = (n, p, out = []) => { out.push([p, n]); if (n.kids) for (const k of Object.keys(n.kids).sort()) walk(n.kids[k], (p === '/' ? '' : p) + '/' + k, out); return out; };

  const C = {
    help: () => 'Commands: ls cd pwd cat head tail grep find chmod sort uniq awk cut wc base64\n          echo whoami id file man clear submit\nJoin them with |   Example: cat notes | sort | uniq -c\n',
    pwd: () => sh.cwd + '\n', whoami: () => 'learner\n', id: () => 'uid=1000(learner) gid=1000(learner) groups=1000(learner)\n',
    echo: a => a.join(' ') + '\n',
    cd: a => { const p = a[0] || '~', n = at(p); if (a.length > 1) E('cd: too many arguments'); if (!n) E(`cd: ${p}: No such file or directory`); if (!n.kids) E(`cd: ${p}: Not a directory`); sh.cwd = norm(p); return ''; },
    ls: a => {
      const [o, r] = flags(a), out = [];
      for (const p of r.length ? r : ['.']) {
        const n = at(p); if (!n) E(`ls: cannot access '${p}': No such file or directory`);
        const names = n.kids ? [...(o.a ? ['.', '..'] : []), ...Object.keys(n.kids).filter(k => o.a || o.A || !k.startsWith('.')).sort()] : [p];
        if (r.length > 1) out.push(`${p}:`);
        for (const k of names) { const x = k === '.' ? n : k === '..' ? (at(p + '/..') || fs) : n.kids ? n.kids[k] : n; out.push(o.l ? `${rwx(x.mode, x.kids)} ${x.owner.padEnd(7)} ${String(x.kids ? 4096 : x.t.length).padStart(5)} ${k}` : /\s/.test(k) ? `'${k}'` : k); }
      }
      return join(out);
    },
    cat: (a, i) => input('cat', a, i),
    head: (a, i) => { const [o, r] = flags(a, 'n'); return join(lines(input('head', r, i)).slice(0, +(o.n || 10))); },
    tail: (a, i) => { const [o, r] = flags(a, 'n'); return join(lines(input('tail', r, i)).slice(-(o.n || 10))); },
    grep: (a, i) => {
      const [o, r] = flags(a); const pat = r.shift(); if (pat == null) E('grep: give me a pattern to look for');
      const re = rx(pat, o.i); let src = [];
      if (o.r || o.R) for (const p of r.length ? r : ['.']) { const n = at(p); if (!n) E(`grep: ${p}: No such file or directory`); for (const [q, x] of walk(n, p)) if (!x.kids && can(x, 4)) src.push([q, x.t]); }
      else src = r.length ? r.map(p => [r.length > 1 ? p : '', read('grep', p)]) : [['', i ?? E('grep: give me a file, or pipe something in')]];
      const out = []; for (const [n, t] of src) { const m = lines(t).map((l, j) => [l, j + 1]).filter(([l]) => re.test(l) !== !!o.v); const pre = n ? n + ':' : ''; if (o.c) out.push(pre + m.length); else for (const [l, j] of m) out.push(pre + (o.n ? j + ':' : '') + l); }
      return join(out);
    },
    find: a => {
      const start = a[0] && !a[0].startsWith('-') ? a.shift() : '.'; const n = at(start); if (!n) E(`find: '${start}': No such file or directory`);
      let name, type, perm; for (let i = 0; i < a.length; i += 2) { if (a[i] === '-name') name = a[i + 1]; else if (a[i] === '-type') type = a[i + 1]; else if (a[i] === '-perm') perm = a[i + 1]; else E(`find: unknown option ${a[i]}. This shell knows -name, -type and -perm`); if (a[i + 1] == null) E(`find: missing value after ${a[i]}`); }
      const re = name && new RegExp('^' + name.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
      return join(walk(n, start).filter(([p, x]) => (!re || re.test(p.split('/').pop())) && (!type || (type === 'd') === !!x.kids) && (!perm || (perm.startsWith('-') ? (x.mode & parseInt(perm.slice(1), 8)) === parseInt(perm.slice(1), 8) : x.mode === parseInt(perm, 8)))).map(([p]) => p));
    },
    chmod: a => {
      const [m, ...r] = a; if (!m || !r.length) E('chmod: usage: chmod 600 file   or   chmod u+x file');
      for (const p of r) {
        const n = at(p); if (!n) E(`chmod: cannot access '${p}': No such file or directory`); if (n.owner !== 'learner') E(`chmod: changing permissions of '${p}': Operation not permitted`);
        if (/^[0-7]{3,4}$/.test(m)) n.mode = parseInt(m, 8);
        else for (const part of m.split(',')) { const q = part.match(/^([ugoa]*)([+\-=])([rwx]*)$/); if (!q) E(`chmod: invalid mode: '${m}'`); let who = q[1] || 'a'; if (who.includes('a')) who = 'ugo'; const bits = (q[3].includes('r') ? 4 : 0) | (q[3].includes('w') ? 2 : 0) | (q[3].includes('x') ? 1 : 0); for (const w of who) { const sft = { u: 6, g: 3, o: 0 }[w]; if (q[2] === '+') n.mode |= bits << sft; else if (q[2] === '-') n.mode &= ~(bits << sft); else n.mode = (n.mode & ~(7 << sft)) | (bits << sft); } }
      } return '';
    },
    sort: (a, i) => { const [o, r] = flags(a), L = lines(input('sort', r, i)); L.sort(o.n ? (x, y) => (parseFloat(x) || 0) - (parseFloat(y) || 0) || (x < y ? -1 : 1) : (x, y) => (x < y ? -1 : x > y ? 1 : 0)); if (o.r) L.reverse(); return join(o.u ? [...new Set(L)] : L); },
    uniq: (a, i) => { const [o, r] = flags(a), out = []; for (const l of lines(input('uniq', r, i))) { if (out.length && out.at(-1)[1] === l) out.at(-1)[0]++; else out.push([1, l]); } return join(out.map(([n, l]) => o.c ? String(n).padStart(7) + ' ' + l : l)); },
    wc: (a, i) => { const [o, r] = flags(a), t = input('wc', r, i), n = [lines(t).length, t.split(/\s+/).filter(Boolean).length, t.length]; return (o.l ? n[0] : o.w ? n[1] : o.c ? n[2] : n.join(' ')) + '\n'; },
    cut: (a, i) => { const [o, r] = flags(a, 'df'); if (!o.f) E("cut: usage: cut -d ' ' -f 1"); const w = o.f.split(',').map(Number); return join(lines(input('cut', r, i)).map(l => { const p = l.split(o.d || '\t'); return w.map(n => p[n - 1]).filter(x => x != null).join(o.d || '\t'); })); },
    awk: (a, i) => {
      const prog = a.shift() || '', m = prog.match(/^\s*(?:\/(.*?)\/|\$(\d+)\s*(==|~)\s*"?([^"{]*?)"?)?\s*\{\s*print\s*([^}]*)\}\s*$/); if (!m) E("awk: this shell knows  '{print $1}'  and  '/word/ {print $2}'  and  '$1==\"x\" {print $2}'");
      const out = []; for (const l of lines(input('awk', a, i))) { const p = l.trim().split(/\s+/), g = n => (n === 0 ? l : p[n - 1] ?? ''); if (m[1] != null && !rx(m[1]).test(l)) continue; if (m[2] != null && !(m[3] === '==' ? g(+m[2]) === m[4] : rx(m[4].replace(/^\/|\/$/g, '')).test(g(+m[2])))) continue; out.push(m[5].trim() ? m[5].split(',').map(e => e.trim().replace(/\$(\d+)|\$NF|"([^"]*)"/g, (x, n, q) => n != null ? g(+n) : x === '$NF' ? p.at(-1) : q)).join(' ') : l); } return join(out);
    },
    base64: (a, i) => { const [o, r] = flags(a), t = input('base64', r, i); if (!o.d) return btoa(unescape(encodeURIComponent(t))) + '\n'; try { return atob(t.replace(/\s/g, '')); } catch { E('base64: invalid input'); } },
    file: a => join(a.map(p => { const n = at(p); if (!n) E(`file: ${p}: No such file or directory`); return `${p}: ${n.kids ? 'directory' : 'ASCII text'}`; })),
    man: a => (({ ls: 'ls [-a] [-l] [path]   list files. -a shows names starting with a dot. -l shows permissions.', grep: 'grep [-i] [-v] [-c] [-n] [-r] pattern [file]   print lines that match.', find: "find start -name 'pattern' -type f -perm 644   search a tree of folders.", chmod: 'chmod 600 file   change permissions. Digits are owner, group, others.', sort: 'sort [-n] [-r]   put lines in order. -n by number, -r reversed.', uniq: 'uniq [-c]   merge repeated neighbouring lines. -c counts them. Sort first.', awk: "awk '{print $2}' file   print a column.", base64: 'base64 [-d] file   encode, or decode with -d.' })[a[0]] || 'Try: man ls, grep, find, chmod, sort, uniq, awk or base64') + '\n',
  };
  function parse(line) {
    const cmds = [[]]; let w = null, q = null;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (q) { if (c === q) q = null; else if (c === '\\' && q === '"' && i + 1 < line.length) w += line[++i]; else w += c; }
      else if (c === '"' || c === "'") { q = c; w ??= ''; }
      else if (c === '\\' && i + 1 < line.length) w = (w ?? '') + line[++i];
      else if (/\s/.test(c)) { if (w != null) { cmds.at(-1).push(w); w = null; } }
      else if (c === '|') { if (w != null) { cmds.at(-1).push(w); w = null; } cmds.push([]); }
      else if ('><;&'.includes(c)) E(`This small shell does not support ${c}. Pipes ( | ) work.`);
      else w = (w ?? '') + c;
    }
    if (q) E('You opened a quote and did not close it.');
    if (w != null) cmds.at(-1).push(w);
    if (cmds.length > 1 && cmds.some(c => !c.length)) E('syntax error near |');
    return cmds;
  }
  sh.run = line => {
    sh.history.push(line);
    try {
      let io = null;
      for (const [name, ...a] of parse(line)) { if (!name) return ''; if (!Object.hasOwn(C, name)) E(`${name}: command not found. Type help to see what this shell knows.`); io = C[name](a, io); }
      return io;
    } catch (e) { if (!e.sh) throw e; return { err: e.message }; }
  };
  sh.at = at; sh.names = () => Object.keys(C);
  sh.complete = t => { const m = t.match(/(\S*)$/)[1], cut = m.lastIndexOf('/') + 1, dir = at(m.slice(0, cut) || '.'); const pool = /^\S*$/.test(t) ? sh.names() : dir?.kids ? Object.keys(dir.kids).filter(k => m.slice(cut).startsWith('.') || !k.startsWith('.')) : []; const stem = /^\S*$/.test(t) ? m : m.slice(cut), hit = pool.filter(x => x.startsWith(stem)); return hit.length === 1 && !/\s/.test(hit[0]) ? t.slice(0, t.length - stem.length) + hit[0] + (dir?.kids?.[hit[0]]?.kids ? '/' : ' ') : t; };
  return sh;
}

const word = w => ({ word: w });
const run = (...l) => l.flatMap(x => [['fill', 'cmd', x], ['click', 'run']]);
export default {
  steps: [
    { title: 'Find the hidden file', ...word('WARD'), brief: 'You are in your home folder. Look around with `ls`. One file is hidden, because its name starts with a dot.\n\nRead it with `cat`, then type `submit` and the word.', hints: ['`ls` hides names that start with a dot. An option shows them.', 'The option is `-a`, for "all".', 'Run `ls -a`, then `cat .keyhole`.'], solution: '`ls -a` then `cat .keyhole` then `submit WARD`', answer: run('ls -a', 'cat .keyhole', 'submit WARD'), wrong: run('submit SPRING') },
    { title: 'A name with a space', ...word('SPRING'), brief: 'One folder has a space in its name. The shell splits words at spaces, so you must quote it.\n\nThe note inside also has a space.', hints: ['Try `cd locked box` and read the error.', "Put quotes around the whole name: `cd 'locked box'`.", "Then `cat 'inner note.txt'`."], solution: "`cd 'locked box'` then `cat 'inner note.txt'` then `submit SPRING`", answer: run("cd 'locked box'", "cat 'inner note.txt'", 'submit SPRING'), wrong: run('cd locked box', 'submit BOX') },
    { title: 'One line in 160', ...word('TUMBLER'), brief: '`~/logs/app.log` has 160 lines. Exactly one is an `ERROR`. Do not read them all. Let `grep` do it.', hints: ['`grep word file` prints only matching lines.', 'The log marks errors in capitals.', 'Run `grep ERROR ~/logs/app.log`.'], solution: '`grep ERROR ~/logs/app.log` then `submit TUMBLER`', answer: run('grep ERROR ~/logs/app.log', 'submit TUMBLER'), wrong: run('submit VAULT') },
    { title: 'Buried in folders', ...word('PLUG'), brief: 'Somewhere under `~/toolbox` is a file whose name ends in `.key`. Find it without opening each folder.', hints: ['`find` searches a whole tree of folders.', "Match by name with `-name '*.key'`. Quote the star.", "`find ~/toolbox -name '*.key'` prints the path. Then `cat` that path."], solution: "`find ~/toolbox -name '*.key'` then `cat ~/toolbox/old/archive/spare.key` then `submit PLUG`", answer: run("find ~/toolbox -name '*.key'", 'cat ~/toolbox/old/archive/spare.key', 'submit PLUG'), wrong: run('submit KEY') },
    { title: 'Close an open key file', repair: true, check: sh => (sh.at('/home/learner/id_demo').mode & 0o777) === 0o600, brief: '`~/id_demo` stands in for a private SSH key. Run `ls -l ~` and look at its permissions: everyone on this machine can read it.\n\nChange it so only the owner can read and write it. Real SSH refuses to use a key that others can read.', hints: ['Permissions are three digits: owner, group, others.', 'Read is 4, write is 2. The owner needs both, and nobody else gets anything.', '4 + 2 = 6, so the mode is `600`.'], solution: '`chmod 600 ~/id_demo`', answer: run('ls -l ~', 'chmod 600 ~/id_demo'), wrong: run('chmod 640 ~/id_demo') },
    { title: 'The loudest visitor', word: '203.0.113.77', brief: '`~/logs/access.log` starts every line with an IP address. Which address appears most often?\n\nBuild a pipeline: take the first column, sort it, count repeats, sort the counts.', hints: ["`awk '{print $1}' file` prints the first column.", '`uniq -c` counts neighbouring repeats, so `sort` must come first.', "`awk '{print $1}' ~/logs/access.log | sort | uniq -c | sort -rn`"], solution: "`awk '{print $1}' ~/logs/access.log | sort | uniq -c | sort -rn` then `submit 203.0.113.77`", answer: run("awk '{print $1}' ~/logs/access.log | sort | uniq -c | sort -rn", 'submit 203.0.113.77'), wrong: run('submit 192.0.2.18') },
    { title: 'Pick a column', word: '7781', brief: '`~/staff.csv` lists people, roles and badge numbers. Print the badge number of the locksmith, and nothing else.', hints: ['`grep` can pick the row and `awk` can pick the column.', 'The badge is the third column: `$3`.', "`grep locksmith ~/staff.csv | awk '{print $3}'`"], solution: "`grep locksmith ~/staff.csv | awk '{print $3}'` then `submit 7781`", answer: run("grep locksmith ~/staff.csv | awk '{print $3}'", 'submit 7781'), wrong: run('submit 4417') },
    { title: 'Not a secret code', ...word('BITTING'), brief: '`~/message.b64` looks scrambled. It is only Base64, a way to write data using plain letters. Anyone can undo it, with no key.', hints: ['The tool is called `base64`.', 'It encodes by default. An option decodes.', '`base64 -d ~/message.b64`'], solution: '`base64 -d ~/message.b64` then `submit BITTING`', answer: run('base64 -d ~/message.b64', 'submit BITTING'), wrong: run('submit BASE64') },
  ],
  mount(ctx) {
    let sh = shell(makeFS());
    const out = h('div', { class: 'term-out', role: 'log', 'aria-live': 'polite', tabindex: 0 });
    const ps = h('span', { class: 'ps' });
    const inp = h('input', { 'data-act': 'cmd', 'aria-label': 'Command', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'go' });
    const prompt = () => `${sh.cwd.replace(HOME, '~')} $`;
    const print = (t, c) => { if (t) out.append(h('pre', { class: c }, t.replace(/\n$/, ''))); out.scrollTop = out.scrollHeight; };
    let hi = 0;
    const exec = () => {
      const line = inp.value.trim(); if (!line) return; inp.value = '';
      print(`${prompt()} ${line}`, 'echo'); const st = this.steps[ctx.i];
      if (line === 'clear') { clear(out); return; }
      if (/^submit\b/.test(line)) {
        const w = line.slice(6).trim(); sh.history.push(line); hi = sh.history.length;
        if (st.word && w.toUpperCase() === st.word) { print('correct', 'good'); ctx.pass(`${st.word} is the word.`); } else { print(st.word ? 'not the word for this step' : 'nothing to submit here. Change the permissions.', 'bad'); ctx.no(st.word ? 'That is not the word for this step.' : 'This step wants a change, not a word.'); }
        return;
      }
      const r = sh.run(line); hi = sh.history.length;
      if (r?.err) print(r.err, 'bad'); else print(r);
      if (st.check) { if (st.check(sh)) ctx.pass('Only the owner can read that key now.'); else if (/^chmod/.test(line)) ctx.no('Not quite. The owner needs read and write. Group and others need nothing.'); }
      ps.textContent = prompt();
    };
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); hi = Math.max(0, Math.min(sh.history.length, hi + (e.key === 'ArrowUp' ? -1 : 1))); inp.value = sh.history[hi] || ''; }
      else if (e.key === 'Tab' && inp.value && !e.shiftKey) { const c = sh.complete(inp.value); if (c !== inp.value) { e.preventDefault(); inp.value = c; } }
    });
    const quick = h('div', { class: 'chips' }, ['ls -a', 'cat ', 'grep ', 'find ', ' | ', "'"].map(t => h('button', { type: 'button', on: { click: () => { inp.value += t; inp.focus(); } } }, t.trim())));
    ctx.bench.append(h('div', { class: 'screen term' }, h('div', { class: 'screen-bar' }, 'learner@shearline'), out,
      h('form', { class: 'term-in', on: { submit: e => { e.preventDefault(); exec(); } } }, ps, inp, h('button', { type: 'submit', class: 'run', 'data-act': 'run' }, 'Run'))), quick);
    print('Type help to see the commands. Tab completes names. Up arrow repeats.', 'dim');
    return { step: i => { if (this.steps[i].check) { const n = sh.at('/home/learner/id_demo'); if (!ctx.solved(i)) n.mode = 0o644; } ps.textContent = prompt(); } };
  },
};
