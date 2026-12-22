import { drill } from './drill.js';

// Binary exploitation, three levels. The blind step joins NX and ASLR:
// defeating both at once needs ROP plus a leaked address.
export default drill([
  {
    level: 'guided', title: 'Find the offset',
    show: [['The frame of the vulnerable function', '[ name[32] ][ saved rbp (8) ][ return address ]']],
    hints: ['Add the buffer and the saved base pointer.', '32 for the buffer, 8 for the saved rbp.', 'It is 32 + 8.'],
    ask: { label: 'How many bytes must you write before you reach the return address?', placeholder: '0', is: '40',
      accept: [/^40$/], not: '32', say: 'Right: 32 for the buffer and 8 for the saved base pointer.',
      near: [[/^32$/, 'That only fills the buffer. The saved base pointer sits between it and the return address.'],
             [/^8$/, 'That is just the saved base pointer. Add the 32-byte buffer in front of it.']] },
  },
  {
    level: 'guided', title: 'Write the address',
    hints: ['x86-64 is little-endian.', 'The low byte comes first in memory.', 'For 0x4011b6 the bytes are b6, 11, 40.'],
    show: [['win() lives here', '0x00000000004011b6']],
    pick: [
      { id: 'le', text: 'Bytes in this order:', code: '\\xb6\\x11\\x40', right: true, say: 'Right. Little-endian stores the lowest byte first.' },
      { id: 'be', text: 'Bytes in this order:', code: '\\x40\\x11\\xb6', say: 'That is big-endian. On x86-64 the low byte comes first, so the jump lands at the wrong place.' },
    ],
  },
  {
    level: 'hinted', title: 'The sharp end of printf',
    hints: ['One specifier does not print a value but stores one.'],
    show: [['A program that uses your text as the format', 'printf(buf);']],
    pick: [
      { id: 'n', text: 'The specifier that writes the byte count to memory', code: '%n', right: true, say: 'Right. %n turns a leak into an arbitrary write.' },
      { id: 'p', text: 'The specifier that prints a pointer', code: '%p', say: '%p reads and leaks, but it does not write. The write is what makes format strings so dangerous.' },
      { id: 's', text: 'The specifier that prints a string', code: '%s', say: '%s reads memory at a pointer; it does not write. Look for the one that stores a value.' },
    ],
  },
  {
    level: 'hinted', title: 'Answer to NX',
    hints: ['NX stops new code on the stack, not the reuse of old code.'],
    show: [['The stack is marked non-executable', 'NX / DEP enabled']],
    pick: [
      { id: 'rop', text: 'Chain fragments of the program and its libraries that end in ret', right: true, say: 'Right. Return-oriented programming reuses existing code, so no new code need run.' },
      { id: 'shell', text: 'Write shellcode onto the stack and jump to it', say: 'That is exactly what NX blocks: the stack bytes cannot run.' },
      { id: 'big', text: 'Send a much longer overflow', say: 'Length does not matter; the stack still cannot execute what you wrote.' },
    ],
  },
  {
    level: 'blind', title: 'Defeat two defences at once',
    hints: [],
    show: [['The target now has both', 'NX enabled, ASLR enabled']],
    pick: [
      { id: 'both', text: 'ROP, using addresses computed from a leaked one', right: true, say: 'Right: ROP answers NX, and the leak answers ASLR. One memory bug is rarely enough; you usually need a leak too.' },
      { id: 'sc', text: 'Inject shellcode and jump to it', say: 'NX still stops the shellcode, and ASLR still hides where to jump.' },
      { id: 'guess', text: 'Guess the gadget addresses', say: 'ASLR re-randomises each run, so a guess fails almost every time. You need a leak.' },
    ],
  },
  {
    level: 'blind', title: 'Build it hardened', repair: true, hints: [],
    tick: { button: 'Choose the build', say: 'The bug is fixed and every layer is on, so a missed bug stays expensive.',
      list: [
        { id: 'bound', text: 'Replace the unbounded read with fgets(name, sizeof name, stdin)', right: true, say: 'This removes the overflow itself.' },
        { id: 'canary', text: 'Compile with stack-protector (a canary)', right: true, say: 'This catches overflows that reach the return address.' },
        { id: 'pie', text: 'Compile with PIE so ASLR can move the program', right: true, say: 'A non-PIE binary stays put even with ASLR on.' },
        { id: 'cfi', text: 'Enable control-flow protection (CET)', right: true, say: 'This rejects ROP targets the program would never reach.' },
        { id: 'strip', text: 'Strip the symbol names from the binary', say: 'Hiding symbol names slows a reader a little; it stops no exploit.' },
        { id: 'execstack', text: 'Mark the stack executable for speed', say: 'That removes NX and makes classic shellcode work again. Never do this.' },
      ] },
  },
]);
