import { drill } from './drill.js';

// Finding bugs at scale, three levels. The blind step joins the fix with the
// n-day: a shipped patch is a map to the bug for everyone not yet updated.
export default drill([
  {
    level: 'guided', title: 'What a fuzzer does',
    show: [['You want to find the inputs nobody tested', 'A parser that reads untrusted records']],
    hints: ['A fuzzer does not read the code; it runs it.', 'It feeds enormous amounts of malformed input.', 'And it watches for the inputs that crash, with a sanitizer to catch silent corruption.'],
    pick: [
      { id: 'fuzz', text: 'Feed millions of mutated inputs and watch for crashes, with a sanitizer to catch memory corruption', right: true, say: 'Right. It tests the cases nobody thought to write a test for.' },
      { id: 'style', text: 'Read the source for style problems', say: 'That is a linter. A fuzzer runs the program on hostile input.' },
      { id: 'encrypt', text: 'Encrypt the program to protect it', say: 'Fuzzing is about finding bugs, not hiding code.' },
    ],
  },
  {
    level: 'guided', title: 'Read the crash',
    show: [['The sanitizer\'s report', '==ERROR: AddressSanitizer: stack-buffer-overflow\nWRITE of size 1 ... #0 in parse target.c:8\nSUMMARY: stack-buffer-overflow in parse']],
    hints: ['The report names the bug class on the first line.', 'A WRITE past the end of a stack buffer.', 'It is a stack buffer overflow.'],
    pick: [
      { id: 'overflow', text: 'An out-of-bounds write: a stack buffer overflow in parse()', right: true, say: 'Right. The sanitizer gave the class, the write size and the exact line.' },
      { id: 'leak', text: 'A memory leak', say: 'A leak is unfreed memory; this is a write past the end of a buffer.' },
      { id: 'slow', text: 'The program is too slow', say: 'Speed is not the issue; the report says stack-buffer-overflow.' },
    ],
  },
  {
    level: 'hinted', title: 'Why the sanitizer',
    hints: ['Many memory bugs do not crash on their own.'],
    show: [['The same bug, fuzzed without a sanitizer', 'often: no crash, memory quietly corrupted']],
    pick: [
      { id: 'asan', text: 'It instruments memory so an out-of-bounds access stops and is reported with its location', right: true, say: 'Right. Without a sanitizer the fuzzer misses most of what it triggers.' },
      { id: 'fast', text: 'It makes the program run faster', say: 'Sanitizers slow the program; the point is detection, not speed.' },
      { id: 'logic', text: 'It finds logic bugs', say: 'Sanitizers catch memory and undefined-behaviour bugs, not business logic.' },
    ],
  },
  {
    level: 'hinted', title: 'Fix the static-analysis finding',
    hints: ['The source is request input; the sink is the SQL query.'],
    show: [['Semgrep flagged one line', 'db.execute("SELECT * FROM items WHERE name = \'" + request.args["q"] + "\'")']],
    pick: [
      { id: 'param', text: 'Use a parameterised query: execute("... name = ?", [request.args["q"]])', right: true, say: 'Right. The input travels as data, never as SQL. The analyser stops flagging it.' },
      { id: 'rename', text: 'Rename the variable to look safer', say: 'The dataflow from source to sink is unchanged; the bug remains.' },
      { id: 'comment', text: 'Add a comment marking it reviewed', say: 'A comment does not stop the injection.' },
    ],
  },
  {
    level: 'blind', title: 'The patch is a map',
    show: [['A vendor ships this fix', '  char buf[16];\n+ if (size > sizeof buf) size = sizeof buf;   // bound the copy\n  for(int i=0;i<size;i++) buf[i]=data[i];']],
    hints: [],
    pick: [
      { id: 'nday', text: 'The missing bound was the bug; an attacker diffs the patch and exploits everyone not yet updated (the n-day), so patch fast', right: true, say: 'Right. A released fix is a public recipe for the bug; the n-day window is where most intrusions happen.' },
      { id: 'safe', text: 'A shipped patch means everyone is now safe', say: 'Only systems that applied it are safe. The diff exposes the bug to everyone who has not.' },
      { id: 'feature', text: 'It is just a new feature, not security-relevant', say: 'The added bounds check is a security fix, and it shows exactly where the overflow was.' },
    ],
  },
  {
    level: 'blind', title: 'A program that finds bugs first', repair: true,
    hints: [],
    tick: { button: 'Set the program', say: 'Continuous fuzzing with sanitizers, SAST on every change, regression tests for each crash, and fast patching: bugs are caught before they ship, and the ones that slip are closed quickly.',
      list: [
        { id: 'ci', text: 'Fuzz continuously in CI, with sanitizers and a seed corpus', right: true, say: 'Short one-off runs find only shallow bugs.' },
        { id: 'sast', text: 'Run SAST on every pull request, with tuned high-precision rules', right: true, say: 'Catch injections and dangerous calls in review.' },
        { id: 'regress', text: 'Turn every crashing input into a regression test', right: true, say: 'So a fixed bug cannot silently return.' },
        { id: 'patch', text: 'Patch and ship fast, because a released fix reveals the bug', right: true, say: 'Shorten the n-day window.' },
        { id: 'once', text: 'Fuzz once by hand before release and never again', say: 'Bugs creep back in with every change; fuzzing must be continuous.' },
        { id: 'noisy', text: 'Keep every low-value SAST finding so nothing is missed', say: 'A noisy tool gets ignored and the real bug drowns. Tune for precision.' },
      ] },
  },
]);
