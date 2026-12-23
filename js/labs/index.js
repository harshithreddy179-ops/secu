// Lab registry and the frame every lab runs in: steps, hints, solution, repair.
import { h, clear, icon, say } from '../dom.js';
import { render, inline } from '../markdown.js';
import { pinRow } from '../lock.js';
import * as P from '../progress.js';

export const LABS = [
  { id: 'terminal', title: 'Terminal', steps: 8, mins: 25, lesson: 'linux-text', line: 'A small Linux shell. Eight hidden words to dig out.' },
  { id: 'subnet', title: 'Subnet trainer', steps: 5, mins: 15, lesson: 'net-ip', line: 'Slide the prefix, watch the bits, answer the questions.' },
  { id: 'packets', title: 'Packet detective', steps: 6, mins: 25, lesson: 'net-wireshark', line: 'One capture. A scan, a leaked password and a beacon.' },
  { id: 'sqli', title: 'SQL injection', steps: 5, mins: 30, lesson: 'web-sqli', line: 'Break a login with a quote mark, then repair it for good.' },
  { id: 'xss', title: 'Cross-site scripting', steps: 4, mins: 25, lesson: 'web-xss', line: 'Three places your text lands in a page. Escape all three.' },
  { id: 'request', title: 'Request editor', steps: 6, mins: 35, lesson: 'web-access', line: 'Edit raw HTTP by hand and find what the server forgot to check.' },
  { id: 'crypto', title: 'Broken crypto', steps: 5, mins: 30, lesson: 'crypto-fail', line: 'Caesar, XOR, small RSA, and a picture that will not hide.' },
  { id: 'passwords', title: 'Password maths', steps: 4, mins: 20, lesson: 'crypto-pass', line: 'How long a stolen password list lasts, and how to make it last longer.' },
  { id: 'stack', title: 'Stack visualiser', steps: 5, mins: 25, lesson: 'sys-memory', line: 'Watch typed bytes run over a buffer, then stop them.' },
  { id: 'reverse', title: 'Reverse a checker', steps: 4, mins: 30, lesson: 'sys-reverse', line: 'Step a tiny processor and work out the serial it wants.' },
  { id: 'logs', title: 'Log hunt', steps: 6, mins: 25, lesson: 'def-logs', line: 'Two log files. One of the visitors was not welcome.' },
  { id: 'spot', title: 'Spot the bug', steps: 4, mins: 25, lesson: 'code-reading', line: 'Ten snippets. Click the line you would not merge.' },
  { id: 'web-server', title: 'The server as a weapon', steps: 6, mins: 40, lesson: 'web-ssrf', line: 'SSRF, template injection and XXE against one toy app, then lock it down.' },
  { id: 'binary', title: 'From overflow to ROP', steps: 6, mins: 40, lesson: 'bin-rop', line: 'Find the offset, redirect execution, then see why NX, ASLR and a canary push you to ROP.' },
  { id: 'web-state', title: 'Tokens, state and trust', steps: 6, mins: 40, lesson: 'web-jwt', line: 'Forge a token, poison a prototype, win a race, and close each hole.' },
  { id: 'crypto-attacks', title: 'Breaking weak crypto', steps: 6, mins: 40, lesson: 'crypto-padding', line: 'Decrypt with an oracle, exploit a reused nonce, forge a hash, and fix each.' },
  { id: 'ad', title: 'Paths to Domain Admin', steps: 6, mins: 40, lesson: 'ad-kerberos', line: 'Roast a service account, abuse delegation, and cut the path.' },
  { id: 'cloud', title: 'From SSRF to the cloud', steps: 6, mins: 40, lesson: 'cloud-metadata', line: 'Steal a role from the metadata service, escape a container, and lock it down.' },
  { id: 'siem', title: 'Hunt and respond', steps: 6, mins: 40, lesson: 'blue-siem', line: 'Hunt a brute force in the logs, write the detection, and run the response.' },
  { id: 'triage', title: 'Triage a sample', steps: 6, mins: 40, lesson: 'mal-static', line: 'Read a sample\'s capability, decode its hidden C2, detonate it safely, and handle it.' },
  { id: 'fuzzing', title: 'Find the bug first', steps: 6, mins: 40, lesson: 'fuzz-fuzzing', line: 'Fuzz a parser to a crash, read the sanitizer report, fix a SAST finding, and diff the patch.' },
  { id: 'prompt', title: 'Inject the assistant', steps: 6, mins: 40, lesson: 'ai-prompt', line: 'Leak a secret by injection, chain it through a tool, and defend the AI app.' },
  { id: 'design', title: 'Review the design', steps: 6, mins: 40, lesson: 'arch-threat', line: 'Find the trust boundary, name the threat, and redesign for least privilege and zero trust.' },
  { id: 'log4shell', title: 'The landmark bugs', steps: 6, mins: 40, lesson: 'cve-log4shell', line: 'Poison a log line, see the Heartbleed over-read, and find the trust each landmark CVE broke.' },
  { id: 'capstone', title: 'The capstone chain', steps: 6, mins: 45, lesson: 'cap-capstone', line: 'One chain across web, cloud, detection and reporting, then close every link.' },
];
const LOAD = {
  terminal: () => import('./terminal.js'), subnet: () => import('./subnet.js'), packets: () => import('./packets.js'), sqli: () => import('./sqli.js'),
  xss: () => import('./xss.js'), request: () => import('./request.js'), crypto: () => import('./crypto.js'), passwords: () => import('./passwords.js'),
  stack: () => import('./stack.js'), reverse: () => import('./reverse.js'), logs: () => import('./logs.js'), spot: () => import('./spot.js'), 'web-server': () => import('./web-server.js'), binary: () => import('./binary.js'), 'web-state': () => import('./web-state.js'), 'crypto-attacks': () => import('./crypto-attacks.js'), 'ad': () => import('./ad.js'), 'cloud': () => import('./cloud.js'), siem: () => import('./siem.js'), triage: () => import('./triage.js'), fuzzing: () => import('./fuzzing.js'), prompt: () => import('./prompt.js'), design: () => import('./design.js'), log4shell: () => import('./log4shell.js'), capstone: () => import('./capstone.js'),
};
export const lab = id => LABS.find(l => l.id === id);
export const labDone = id => P.labSteps(id).length >= lab(id).steps;
const LEVEL = { guided: 'Guided', hinted: 'With hints', blind: 'Blind' };
const md = t => { const d = h('div', { class: 'prose' }); d.innerHTML = render(t); return d; };

// Shared bits of lab furniture. data-act names are what the tests click and fill.
export function answerForm({ label, button = 'Check', placeholder = '', onSubmit, act = 'answer', mono = true, value = '' }) {
  const input = h('input', { type: 'text', class: mono ? 'mono' : '', 'data-act': act, placeholder, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', value });
  const form = h('form', { class: 'ans', on: { submit: e => { e.preventDefault(); if (input.value.trim()) onSubmit(input.value.trim(), input); } } },
    h('label', {}, h('span', {}, label), input), h('button', { type: 'submit', class: 'btn', 'data-act': act + '-go' }, button));
  return form;
}
export function choices(list, onPick) {
  return h('div', { class: 'choices' }, list.map(c => h('button', { type: 'button', class: 'choice', 'data-act': c.id, on: { click: e => onPick(c, e.currentTarget) } }, c.code ? h('code', {}, c.code) : null, c.text && h('span', {}, c.text))));
}
export function checks(list, onSubmit, button = 'Apply these controls') {
  const boxes = list.map(c => h('input', { type: 'checkbox', value: c.id, 'data-act': c.id }));
  return h('form', { class: 'checks', on: { submit: e => { e.preventDefault(); onSubmit(boxes.filter(b => b.checked).map(b => b.value)); } } },
    list.map((c, i) => h('label', {}, boxes[i], h('span', {}, c.text))), h('button', { type: 'submit', class: 'btn', 'data-act': 'apply' }, button));
}

export async function labView(id) {
  const meta = lab(id);
  const def = (await LOAD[id]()).default;
  const root = h('article', { class: 'lab', 'data-lab': id });
  const steps = def.steps;
  const solved = i => P.labSteps(id).includes(i);
  const firstOpen = () => { const i = steps.findIndex((_, n) => !solved(n)); return i < 0 ? steps.length - 1 : i; };
  let cur = firstOpen(), hints = 0;

  const meter = h('div', { class: 'lab-meter' });
  const brief = h('section', { class: 'lab-brief', 'aria-label': 'Instructions' });
  const bench = h('section', { class: 'lab-bench', 'aria-label': 'Workbench' });
  const note = h('div', { class: 'lab-note', role: 'status' });

  const ctx = {
    bench, get i() { return cur; }, solved,
    pass(msg) {
      const fresh = !solved(cur);
      P.setLabStep(id, cur); paintMeter();
      const lastOne = steps.every((_, n) => solved(n));
      clear(note, h('div', { class: 'win' }, h('p', {}, h('strong', {}, steps[cur].repair ? 'Repaired. ' : 'Solved. '), msg || ''),
        cur < steps.length - 1 ? h('button', { type: 'button', class: 'btn', 'data-act': 'next', on: { click: () => go(cur + 1) } }, 'Next step', icon('right'))
          : lastOne ? h('p', { class: 'lab-all' }, 'Every pin is set. ', h('a', { href: '#labs' }, 'Pick another lab'), ' or ', h('a', { href: '#l-' + meta.lesson }, 'go back to the lesson'), '.')
            : h('button', { type: 'button', class: 'btn', on: { click: () => go(firstOpen()) } }, 'Go to the step you skipped')));
      root.dataset.solved = P.labSteps(id).length; if (fresh) say('Step solved. ' + (msg || ''));
    },
    no(msg) { clear(note, h('div', { class: 'miss' }, h('p', {}, msg))); },
    quiet() { clear(note); },
  };

  function paintMeter() {
    clear(meter, pinRow(steps.length, solved, 'big'), h('ol', { class: 'stepper' }, steps.map((x, i) => h('li', {}, h('button', {
      type: 'button', class: (i === cur ? 'cur ' : '') + (solved(i) ? 'done' : ''), 'aria-current': i === cur ? 'step' : null, disabled: !solved(i) && i > firstOpen(), on: { click: () => go(i) },
    }, x.repair ? 'Repair' : x.level ? LEVEL[x.level] : `Step ${i + 1}`, solved(i) ? icon('check') : null)))));
  }
  function paintBrief() {
    const x = steps[cur]; hints = 0;
    const list = h('ol', { class: 'hints' });
    const more = h('button', { type: 'button', class: 'btn ghost', 'data-act': 'hint', on: { click: () => {
      const li = h('li', {}); li.innerHTML = inline(x.hints[hints++]); list.append(li);
      if (hints >= x.hints.length) more.remove(); else more.textContent = `Another hint (${x.hints.length - hints} left)`;
    } } }, 'Give me a hint');
    clear(brief, h('p', { class: 'lab-step' + (x.repair ? ' rep' : '') }, x.repair ? 'Repair step' : `Step ${cur + 1} of ${steps.length}` + (x.level ? `. ${LEVEL[x.level]}` : '')), h('h2', { tabindex: -1 }, x.title), x.brief ? md(x.brief) : null, list, x.hints.length ? null : h('p', { class: 'dim' }, 'No hints on this one. It joins two topics, and working out which two is part of the task.'), h('div', { class: 'hint-row' }, x.hints.length ? more : null,
      x.solution ? h('details', { class: 'sol' }, h('summary', {}, x.hints.length ? 'Show the solution' : 'Give up and show the solution'), md(x.solution)) : null));
  }
  let inst;
  function go(i) {
    cur = i; clear(note); paintMeter(); paintBrief(); inst.step(i);
    const t = brief.querySelector('h2'); t.focus({ preventScroll: true }); if (brief.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start' });
  }
  root.append(
    h('header', { class: 'lab-head' }, h('div', {}, h('a', { class: 'crumb', href: '#labs' }, icon('left'), 'All labs'), h('h1', {}, meta.title), h('p', {}, meta.line)), meter),
    h('div', { class: 'lab-grid' }, h('div', { class: 'lab-side' }, brief, note), bench),
    h('footer', { class: 'lab-foot' }, h('p', {}, 'Simulated in this page. Nothing you do here is sent anywhere. ', h('a', { href: '#l-' + meta.lesson }, 'Read the lesson')),
      h('button', { type: 'button', class: 'linkish', on: { click: () => { P.resetLab(id); root.replaceWith(h('p', { class: 'wrap' }, 'Resetting.')); dispatchEvent(new HashChangeEvent('hashchange')); } } }, 'Reset this lab')));
  root.dataset.solved = P.labSteps(id).length;
  inst = def.mount(ctx);
  paintMeter(); paintBrief(); inst.step(cur);
  return { root, destroy: () => inst.destroy?.() };
}
