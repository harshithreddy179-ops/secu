import { drill } from './drill.js';

// Malware triage, three levels. The blind step joins static and dynamic:
// the capability is in the imports but the run was quiet, which is itself a clue.
// All samples are harmless teaching stand-ins.
export default drill([
  {
    level: 'guided', title: 'What can it do?',
    show: [['The import table of an unknown ELF (objdump -T)', 'connect\nputs\nsocket\nsystem']],
    hints: ['Imports tell you what functions the program can call.', 'socket + connect is networking; system runs a shell.', 'Those together are the capability of a backdoor.'],
    pick: [
      { id: 'backdoor', text: 'Open a socket, connect out, and run a shell: the capability of a backdoor', right: true, say: 'Right. Capability is read straight from the imports, without running anything.' },
      { id: 'image', text: 'Display an image', say: 'Nothing here draws graphics. Read the imports: socket, connect, system.' },
      { id: 'nothing', text: 'Nothing; imports do not matter', say: 'Imports are exactly what the program can call. These spell out a backdoor.' },
    ],
  },
  {
    level: 'guided', title: 'Use the fingerprint',
    show: [['You computed the sample\'s hash', 'sha256: 13bfcfc0f1e7b689...']],
    hints: ['A hash is a unique fingerprint of the exact bytes.', 'You can look a hash up, and search for it.', 'It finds known samples and other copies.'],
    pick: [
      { id: 'intel', text: 'Look it up in threat intelligence, and hunt the fleet for other copies of the same hash', right: true, say: 'Right. The hash is an exact-match indicator for lookup and hunting.' },
      { id: 'decrypt', text: 'Use it to decrypt the sample', say: 'A hash is one-way; it decrypts nothing.' },
      { id: 'run', text: 'Use it to run the sample safely', say: 'A hash does not run anything. It identifies the file.' },
    ],
  },
  {
    level: 'hinted', title: 'Read the hidden string',
    hints: ['strings shows nothing, so the text is obfuscated; find the key.'],
    show: [['strings found no URL; the bytes are XORed with 0x5c', 'stored: 34 28 28 2c 66 73 73 6e 6c 6f 72 6c 72 6d 6d 6f 72 65 73 2f 28 3d 3b 39 6e\nkey:    0x5c   (XOR each byte)']],
    ask: { label: 'Decode the bytes: what URL was hidden?', placeholder: 'http://...', is: 'http://203.0.113.9/stage2',
      accept: [/203\.0\.113\.9/, /stage2/], not: 'http://example.com',
      say: 'Right. XOR each byte with 0x5c and the C2 URL appears. Obfuscation delays analysis, it does not prevent it.',
      near: [[/^http/, 'Right idea, wrong value. XOR every byte with 0x5c and read the result.']] },
  },
  {
    level: 'hinted', title: 'Where do you detonate?',
    hints: ['You are about to run live malware on purpose.'],
    show: [['You want to watch its behaviour', 'Run it and trace the syscalls']],
    pick: [
      { id: 'sandbox', text: 'An isolated, snapshotted VM with a faked network and no route to real systems', right: true, say: 'Right. Isolation is the whole point; snapshot, detonate, observe, roll back.' },
      { id: 'laptop', text: 'Your own laptop, to be quick', say: 'That is how you become the next victim. Never detonate on a real machine.' },
      { id: 'prod', text: 'A spare production server', say: 'It can reach real systems and credentials: a launchpad, not a sandbox.' },
    ],
  },
  {
    level: 'blind', title: 'The quiet run',
    show: [['Static vs dynamic disagree', 'imports: socket, connect, system  (it CAN beacon and run a shell)\nstrace of this run: execve only  (it did NOT connect)']],
    hints: [],
    pick: [
      { id: 'evade', text: 'Treat it as suspicious: it likely waits for a trigger or detects the sandbox; dig deeper, do not clear it', right: true, say: 'Right. A gap between capability and behaviour is a classic sign of evasion, not of innocence.' },
      { id: 'safe', text: 'Clear it as benign: nothing happened when it ran', say: 'That is the trap. Malware hides behaviour behind triggers; a quiet run proves little.' },
      { id: 'broken', text: 'Conclude the imports were a mistake', say: 'The imports are real capability. The quiet run means it chose not to act, not that it cannot.' },
    ],
  },
  {
    level: 'blind', title: 'Handle and detect it', repair: true,
    hints: [],
    tick: { button: 'Apply safe handling', say: 'Isolation, extracted IOCs, a family YARA rule and a fleet hunt: the sample is understood and detectable without ever endangering a real system.',
      list: [
        { id: 'isolate', text: 'Analyse only in an isolated sandbox, never on a real machine', right: true, say: 'The first rule of handling live malware.' },
        { id: 'iocs', text: 'Extract IOCs: the hash, the decoded C2 URL, any dropped files', right: true, say: 'These feed detection and hunting.' },
        { id: 'yara', text: 'Write a YARA rule for the decode stub to catch the whole family', right: true, say: 'Signatures on the mechanism outlast payload changes.' },
        { id: 'hunt', text: 'Hunt the hash and the C2 address across every host, and block the C2', right: true, say: 'Finds other infections and cuts the channel.' },
        { id: 'runit', text: 'Run it on your laptop once more to be really sure it is safe', say: 'Never. Running it on a real machine is the one thing you must not do.' },
        { id: 'email', text: 'Email the raw sample around the team to get opinions', say: 'That spreads live malware. Share hashes and findings, not the live file.' },
      ] },
  },
]);
