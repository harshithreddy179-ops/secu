// Loads content/*.md and splits each file into lessons and quizzes.
// needs: the modules a learner should finish first.
export const MODULES = [
  { n: 1, file: '01-start', title: 'Start here', level: 'Foundations', needs: [], blurb: 'What security is, what the law says, and how to learn it.' },
  { n: 2, file: '02-lab', title: 'Lab environment', level: 'Foundations', needs: [1], blurb: 'A safe place to break things that belong to you.' },
  { n: 3, file: '03-linux', title: 'Linux', level: 'Foundations', needs: [2], blurb: 'Files, permissions, pipes, processes, and what the kernel does for them.' },
  { n: 4, file: '04-networking', title: 'Networking', level: 'Foundations', needs: [2], blurb: 'How machines talk, how attackers abuse it, and how to split and watch a network.' },
  { n: 5, file: '05-code', title: 'Code for security', level: 'Foundations', needs: [3], blurb: 'Python and SQL, reading strange code, and building your own small tools.' },
  { n: 6, file: '06-web', title: 'Web security', level: 'Intermediate', needs: [4, 5], blurb: 'How websites break and how to repair them.' },
  { n: 7, file: '07-crypto', title: 'Cryptography', level: 'Intermediate', needs: [5], blurb: 'Modes, keys, hashes, TLS and certificates: what the maths promises and how people waste it.' },
  { n: 8, file: '08-systems', title: 'Systems', level: 'Intermediate', needs: [3, 5], blurb: 'Memory, privilege on Linux and Windows, cloud and containers.' },
  { n: 9, file: '09-defence', title: 'Defence', level: 'Intermediate', needs: [6], blurb: 'Plan for attacks, see them, and answer them.' },
  { n: 10, file: '10-bounty', title: 'Bug bounty', level: 'Intermediate', needs: [6], blurb: 'Scope, method, triage, reports and disclosure.' },
  { n: 11, file: '11-range', title: 'Practice range', level: 'Intermediate', needs: [6], blurb: 'Every lab in one place, and how to practise with them.' },
  { n: 12, file: '12-pro', title: 'Going pro', level: 'Intermediate', needs: [6], blurb: 'Choosing a path, proving it, and the first 12 months.' },
  { n: 13, file: '13-web-server', title: 'Advanced web: the server', level: 'Advanced', needs: [6], blurb: 'SSRF to cloud keys, template injection, deserialization and XXE.' },
  { n: 14, file: '14-web-state', title: 'Advanced web: protocols and state', level: 'Advanced', needs: [6, 7], blurb: 'Smuggling, cache poisoning, races, prototype pollution, JWT, OAuth and GraphQL.' },
  { n: 15, file: '15-binary', title: 'Binary exploitation', level: 'Advanced', needs: [5, 8], blurb: 'Assembly, stack and heap, overflows, format strings, ROP, and what stops them.' },
  { n: 16, file: '16-reversing', title: 'Reverse engineering', level: 'Advanced', needs: [15], blurb: 'Static and dynamic analysis with Ghidra, objdump and GDB.' },
  { n: 17, file: '17-active-directory', title: 'Active Directory attacks', level: 'Advanced', needs: [6, 7], blurb: 'Kerberos, Kerberoasting, delegation and domain-takeover paths.' },
  { n: 18, file: '18-cloud', title: 'Cloud and containers', level: 'Advanced', needs: [13], blurb: 'IAM and the metadata service, container escape, Kubernetes RBAC and the CI/CD supply chain.' },
  { n: 19, file: '19-crypto-attacks', title: 'Attacking cryptography', level: 'Advanced', needs: [7], blurb: 'Padding oracles, nonce reuse, length extension, weak RSA and timing side channels.' },
  { n: 20, file: '20-blue-team', title: 'Blue team: detect and respond', level: 'Expert', needs: [9], blurb: 'Logs and SIEM, Sigma detections, threat hunting with ATT&CK, forensics and incident response.' },
  { n: 21, file: '21-malware', title: 'Malware analysis', level: 'Expert', needs: [16], blurb: 'Static triage, dynamic analysis in a sandbox, and defeating obfuscation and packing. Harmless samples only.' },
  { n: 22, file: '22-fuzzing', title: 'Finding bugs at scale', level: 'Expert', needs: [15], blurb: 'Fuzzing with sanitizers, static analysis with Semgrep and CodeQL, and patch diffing the n-day.' },
  { n: 23, file: '23-kernel-browser', title: 'Kernel and browser exploitation', level: 'Expert', needs: [15], blurb: 'The two hardest targets, the mitigation stack, and why real exploits are chains. Described, not simulated.' },
  { n: 24, file: '24-ai-security', title: 'Security of AI systems', level: 'Expert', needs: [9], blurb: 'Prompt injection direct and indirect, agents and the lethal trifecta, safe output handling and the model supply chain.' },
  { n: 25, file: '25-architecture', title: 'Secure architecture and zero trust', level: 'Expert', needs: [9], blurb: 'Threat modelling with STRIDE, zero trust, and the design principles that make a system safe by default.' },
  { n: 26, file: '26-cve', title: 'CVE case studies', level: 'Expert', needs: [13], blurb: 'Log4Shell, Heartbleed, EternalBlue and the xz backdoor: four landmark bugs and the trust each one broke.' },
  { n: 27, file: '27-capstone', title: 'Capstones and the bounty track', level: 'Expert', needs: [10], blurb: 'A full methodology, capstone chains that combine the whole course, the bug-bounty track, and where to go next.' },
];
export const CORE = MODULES.slice(0, 12);
export const needsText = m => m.needs.length ? `Do module${m.needs.length > 1 ? 's' : ''} ${m.needs.join(', ').replace(/, (\d+)$/, ' and $1')} first.` : 'No knowledge needed.';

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
