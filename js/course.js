// Loads content/*.md and splits each file into lessons and quizzes.
export const MODULES = [
  { n: 1, file: '01-start', title: 'Start here', blurb: 'What security is, what the law says, and how to learn it.' },
  { n: 2, file: '02-lab', title: 'Lab environment', blurb: 'A safe place to break things that belong to you.' },
  { n: 3, file: '03-linux', title: 'Linux', blurb: 'Files, permissions, pipes and processes.' },
  { n: 4, file: '04-networking', title: 'Networking', blurb: 'How machines talk, and how to listen in on your own.' },
  { n: 5, file: '05-code', title: 'Code for security', blurb: 'Enough Python and SQL to read what is really happening.' },
  { n: 6, file: '06-web', title: 'Web security', blurb: 'The biggest module. How websites break and how to repair them.' },
  { n: 7, file: '07-crypto', title: 'Cryptography', blurb: 'What the maths promises and how people waste it.' },
  { n: 8, file: '08-systems', title: 'Systems', blurb: 'Memory, privilege, Windows, cloud and containers.' },
  { n: 9, file: '09-defence', title: 'Defence', blurb: 'Plan for attacks, see them, and answer them.' },
  { n: 10, file: '10-bounty', title: 'Bug bounty', blurb: 'Scope, reports and how to be useful to a company.' },
  { n: 11, file: '11-range', title: 'Practice range', blurb: 'Every lab in one place, and how to practise with them.' },
  { n: 12, file: '12-pro', title: 'Going pro', blurb: 'Choosing a path, proving it, and the first 12 months.' },
];

export function parseQuiz(src) {
  return src.split(/\n(?=Q: )/).filter(x => x.trim()).map(block => {
    const lines = block.trim().split('\n');
    const q = { q: lines[0].replace(/^Q:\s*/, ''), options: [], why: '' };
    for (const l of lines.slice(1)) {
      const m = l.match(/^- \[( |x)\]\s+(.*)$/);
      if (m) q.options.push({ text: m[2], right: m[1] === 'x' });
      else if (l.startsWith('> ')) q.why += (q.why ? ' ' : '') + l.slice(2);
    }
    return q;
  });
}
export function parseModule(src) {
  return src.replace(/\r/g, '').split(/\n(?=@@ )/).filter(x => x.trimStart().startsWith('@@ ')).map(chunk => {
    chunk = chunk.trimStart();
    const nl = chunk.indexOf('\n');
    const [id, title, mins] = chunk.slice(3, nl).split('|').map(x => x.trim());
    let quiz = [];
    const body = chunk.slice(nl + 1).replace(/```quiz\n([\s\S]*?)\n```/g, (_, q) => { quiz = quiz.concat(parseQuiz(q)); return ''; }).trim();
    return { id, title, mins: parseInt(mins, 10), body, quiz };
  });
}

let ready;
export const byId = new Map();
export const order = [];
export function load() {
  ready ||= Promise.all(MODULES.map(async m => {
    const r = await fetch(`content/${m.file}.md`);
    if (!r.ok) throw new Error(`content/${m.file}.md did not load (${r.status})`);
    m.lessons = parseModule(await r.text());
  })).then(() => {
    for (const m of MODULES) for (const l of m.lessons) { l.module = m; l.index = order.push(l) - 1; byId.set(l.id, l); }
    return MODULES;
  }).catch(e => { ready = null; throw e; });
  return ready;
}
