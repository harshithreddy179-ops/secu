@@ rev-static | Static analysis: reading without running | 15
[[Reverse engineering]] means working out what a program does without its source. You met the idea once; now you use the real tools. Static analysis is the half you do **without running** the program, which is also the safe half when the program might be hostile.

## The problem, and why it matters

Defenders reverse malware to learn what it does. Testers reverse an app to see what it really stores and checks. You will often have only a binary, and the answer is inside it, because **anything shipped can be read**. A licence check, a hidden feature, a hard-coded key: all are in there.

## The first three commands

```text Always start here
file crackme        what kind of file is it? architecture, stripped or not?
strings crackme     printable text inside: prompts, URLs, error messages, sometimes keys
objdump -d crackme  the disassembly: the machine instructions, as assembly
```

`strings` alone often cracks easy targets. On our crackme it reveals the prompts and both outcomes:

```text Real output
$ strings crackme | grep -E 'serial|GRANTED|wrong'
serial:
ACCESS GRANTED
wrong
```

Now you know the success string. Find who references it, and the check is next to it.

## Reading the check

`objdump -d -M intel` shows the comparison that decides everything. Our crackme's `check` function, trimmed to the interesting lines:

```text Real disassembly of check()
cmp    rax,0x8            ; is the length 8?
je     ...                ; if not, fail
...
movzx  eax,BYTE PTR [rax] ; load one character
xor    eax,0x10           ; undo a xor with 0x10
...
add    eax,0x41           ; expected = i*3 + 0x41
cmp    ecx,eax            ; does the character match?
je     ...                ; next character, or fail
```

You do not need every instruction. Three things tell the story: the length must be 8, each byte is xored with `0x10`, and the expected value is `i*3 + 0x41`. That is enough to compute the serial, which you will do in the next lesson but one.

## Ghidra: a decompiler

Reading assembly is slow. **Ghidra**, a free tool from the NSA, turns machine code back into something close to C, so the loop above reads almost like the original source. It is the standard free choice; Binary Ninja and IDA are commercial alternatives.

:::local Install and open a binary
Ghidra needs a Java runtime and a desktop, so it is a local install, not a browser lab. Download it from the official NSA Ghidra site, unpack it, run `ghidraRun`, create a project, import `crackme`, and double-click to analyse. The decompiler window will show `check` as a readable loop. We cannot run a GUI here, so this step is described, not simulated; the command-line output above is real.
:::

:::spot
Start from what you can see. Find the success message with `strings`, find where it is used, and read the few instructions just before it. The decision is almost always a single compare and jump. Look also for keys, URLs and debug text left in the binary.
:::

:::fix For people who ship software
- Assume every secret in a shipped binary is public. A key inside an app is readable; a licence check in the client can be removed.
- Keep final decisions and secrets on a server you control.
- Obfuscation raises the time to understand a binary; it never makes it impossible. Do not rely on it for security.
:::

:::try
On any Linux machine, run `file` and `strings` on a small program you compiled, then `objdump -d` it and find `main`. You are reading real machine code within minutes.
:::

{{lab:reverse}}

```quiz
Q: Why is static analysis the safe way to start on possible malware?
- [ ] It is faster
- [x] You never run the program, so it cannot act on your machine while you study it
- [ ] It needs no tools
- [ ] It decrypts the file
> Reading a file is safe; executing an unknown one is not.

Q: What does `strings` give you?
- [ ] The source code
- [x] The printable text inside the binary: prompts, messages and sometimes keys or URLs
- [ ] The network traffic
- [ ] A decompiled function
> It often cracks easy targets outright by revealing a password or hint.

Q: What is a decompiler such as Ghidra for?
- [ ] Running the program faster
- [x] Turning machine code back into readable, C-like pseudocode
- [ ] Encrypting the binary
- [ ] Removing bugs
> A disassembler shows assembly; a decompiler reconstructs higher-level code.

Q: A mobile app hides an API key by scrambling it. Is the key safe?
- [ ] Yes, users cannot read apps
- [x] No, the app must unscramble it to use it, so everything needed is inside the app
- [ ] Yes, if the app store approves it
- [ ] Only on iOS
> Client-side secrets are recoverable; keep them server-side.
```

:::sources Prerequisites and sources
Prerequisites: [Reverse engineering](#l-sys-reverse), [Reading x86-64 assembly](#l-bin-assembly). About 80 minutes. Sources: the official Ghidra documentation, the `objdump` and `strings` manual pages, and OpenSecurityTraining2's reversing courses. Practise only on binaries you wrote or on crackmes made for it.
:::

@@ rev-dynamic | Dynamic analysis: watching it run | 15
Static analysis tells you what a program *could* do. Dynamic analysis tells you what it *does*, by running it under a debugger and watching registers, memory and the calls it makes. Do it in a lab you can throw away.

## The problem, and why it matters

Some logic is only clear at run time: a key decrypted in memory, a value computed from the clock, a check that depends on a file. A [[debugger]] lets you pause at any instruction and look. For malware, running it safely (in an isolated VM) reveals what it really contacts and changes. You come back and forth between static and dynamic: static says where to look, dynamic shows what happens there.

## GDB: pause and look

```text The commands you use most
break check          stop when check() is entered
run                  start the program
info args            show the function's arguments
print (int)strlen(s) evaluate an expression in the live program
finish               run until the current function returns
continue             carry on
```

On our crackme, breaking at `check` shows the input and its length directly:

```text Real GDB output
Breakpoint 1, check (s=0x7fffffffb4f0 "wrongpass") at crackme.c:4
s = 0x7fffffffb4f0 "wrongpass"
$1 = 9
serial: wrong
```

The length is 9, so the `!= 8` test fails. No guesswork: the debugger showed the value the program saw.

## Changing reality to learn

A debugger can also **change** values, which is the fastest way to confirm you have found the deciding check. Force `check` to return 1 and watch the outcome flip:

```text Force the return value, with wrong input
(gdb) finish            # run check() to its return
(gdb) set $rax = 1      # overwrite its return value
(gdb) continue
serial: ACCESS GRANTED
```

We fed rubbish, yet the program granted access, because we overruled the one value that mattered. That both proves `check`'s return is the decision and points at how a patch (next lesson) would work.

## Watching system calls

Two tools show what a program asks of the operating system, without a debugger:

```text
strace ./prog     every system call: files opened, network, execs
ltrace ./prog     every library call: strcmp, malloc, getenv
```

`ltrace` often reveals a password by catching the `strcmp` between your input and the real one. `strace` shows a piece of malware reaching for a file or a network address.

:::warn Run hostile code only in a throwaway lab
Dynamic analysis means executing the program. For anything you do not trust, use an isolated virtual machine with no path to your network or files, and a snapshot you can roll back to. Module 21 covers a safe malware lab in detail.
:::

:::spot
When you are lost in a big binary, do not read from the top. Set a breakpoint on a library call that must happen near the decision (`strcmp`, `memcmp`, `open`), run, and start reading from where it stops. Work outward from the thing you can see.
:::

:::fix For defenders
- Anti-debugging tricks (checking for a debugger, timing the code) slow an analyst but do not stop one; do not treat them as security.
- The real lesson repeats: a client cannot keep a secret from its owner. Decide and store secrets server-side.
:::

```quiz
Q: What does dynamic analysis add over static analysis?
- [ ] It is always safer
- [x] It shows what the program actually does at run time, including values computed only while running
- [ ] It needs no VM
- [ ] It shows the source code
> A key decrypted in memory is visible dynamically but not in the static file.

Q: In GDB, `set $rax = 1` after `finish` did what in our lab?
- [ ] Recompiled the program
- [x] Overwrote check()'s return value, so wrong input was accepted
- [ ] Deleted the check
- [ ] Changed the source
> It proves which value is the decision, by overruling it.

Q: Which tool most quickly reveals a password compared with `strcmp`?
- [ ] strings
- [x] ltrace, which logs library calls including the comparison
- [ ] objdump
- [ ] file
> ltrace can show both arguments to the strcmp.

Q: Why run unknown programs only in an isolated VM?
- [ ] It is faster
- [x] Dynamic analysis executes the code, so a hostile program could harm your real system if not sandboxed
- [ ] VMs have more memory
- [ ] It is required by law
> Keep a rollback snapshot and no path to your network or files.

Q: Anti-debugging checks in a program are:
- [ ] A reliable security control
- [x] A speed bump for analysts, not real protection
- [ ] Illegal
- [ ] Proof the program is malware
> They raise effort; they do not keep a determined analyst out.
```

:::sources Prerequisites and sources
Prerequisites: [Static analysis](#l-rev-static). About 80 minutes. Sources: the GDB manual, the `strace` and `ltrace` manual pages, and pwndbg or GEF (GDB plugins for reversing). Only run untrusted binaries inside an isolated VM.
:::

@@ rev-defeat | Recovering a serial and patching a binary | 14
Now you put static and dynamic together to do the two classic things an analyst does: work out the valid input, and change the program so the check no longer matters. On software you own, these are how you understand and test it.

:::law
Do this on your own programs or on crackmes written for practice. Bypassing protections on software you do not own can break its licence and the law, and differs by country. The skill is legitimate; the target must be yours.
:::

## Recovering the serial (a keygen in miniature)

From the static read, the rule was: length 8, and each character satisfies `(c ^ 0x10) == i*3 + 0x41`. Rearranged, `c = (i*3 + 0x41) ^ 0x10`. That is a tiny program:

```python Compute the valid serial
serial = "".join(chr(((i*3 + 0x41) ^ 0x10)) for i in range(8))
```

```text The real result, checked against the binary
serial = QTWZ]@CF
$ echo 'QTWZ]@CF' | ./crackme
serial: ACCESS GRANTED
```

The maths you read in the disassembly, run forwards, produces the key. A generator like this is a **keygen**, and writing one proves you truly understood the check.

## Patching the decision

Sometimes you do not want the key; you want the check gone. In `main`, the call to `check` is followed by a test and a jump:

```text The deciding bytes
call   check
test   eax,eax
je     <fail>          ; 74 11  -> jump to "wrong" if eax is zero
```

Change the `je` (opcode `0x74`) to a `jne` (`0x75`) and the logic inverts: now a **failed** check is accepted. One byte, flipped on a copy of the file:

```text Real result of the one-byte patch
found test+je at file offset 0x12c0
patched binary with the WRONG serial:   serial: ACCESS GRANTED
original binary with the same serial:   serial: wrong
```

The patched binary accepts rubbish; the original still refuses it. This is how a cracked program is made, and why **a check that runs on the user's machine can always be removed.**

## Root cause and the lesson

There is no "repair" for a crackme; the lesson is for the people who build software:

:::fix
- Never put the decision that matters on the client. A serial check, a "premium" flag or a licence test in the binary can be patched out or keygenned.
- Keep secrets and entitlements on a server, and have the client prove access each time.
- If you must check locally, understand you are raising effort, not preventing bypass. Obfuscation, packing and anti-debugging all buy time only.
- Sign your binaries and verify the signature at a layer the user does not control (the operating system), so tampering is at least detectable.
:::

## Detection

```text For defenders analysing a cracked binary
- compare the suspect file's hash with the official one; a patch changes it
- a single changed byte near a compare (74<->75, or a cmp turned to xor) is a classic crack
- a binary whose signature no longer verifies has been altered
```

:::weak
Packing a binary (compressing and self-extracting at run time) hides the strings and code from a casual look, but an analyst dumps the unpacked code from memory at run time. Module 21 covers unpacking. Treat packing as a delay, not a wall.
:::

```quiz
Q: Writing a keygen proves that you:
- [ ] Guessed the password
- [x] Understood the check well enough to run its maths forwards and produce valid input
- [ ] Patched the binary
- [ ] Ran it in a VM
> A keygen computes keys from the algorithm you recovered.

Q: Flipping a `je` (0x74) to a `jne` (0x75) near the check does what?
- [ ] Speeds up the program
- [x] Inverts the decision, so the "wrong" path is taken as "right"
- [ ] Encrypts the binary
- [ ] Removes the function
> We showed the patched copy accepting a wrong serial.

Q: What is the real security lesson of patching?
- [ ] Use longer serials
- [x] A check that runs on the user's machine can always be removed, so the decision must live on a server
- [ ] Obfuscation is enough
- [ ] Never ship binaries
> The client is in the attacker's hands.

Q: How would a defender spot a cracked binary?
- [ ] By its file name
- [x] Its hash differs from the official one, often by a single byte near a compare
- [ ] It runs slower
- [ ] It uses more memory
> Signature verification and hash comparison both catch tampering.

Q: Why is bypassing protections only acceptable on your own software or crackmes?
- [ ] It is harder on other software
- [x] Doing it to software you do not own can break its licence and the law
- [ ] It does not work otherwise
- [ ] Crackmes are faster
> The skill is legitimate; the target must be yours or made for practice.
```

:::challenge
Change the crackme so the valid serial is 10 characters and the per-character rule is `(c + i) ^ 0x2a`. Recover the new serial two ways: by reading the disassembly and by stepping in GDB. Then patch the binary so any input is accepted, and explain the one line a developer could move to the server to make all of this pointless for an attacker.
:::

:::sources Prerequisites and sources
Prerequisites: [Static analysis](#l-rev-static), [Dynamic analysis](#l-rev-dynamic). About 80 minutes. Sources: the crackmes.one archive for practice targets, the Ghidra and GDB documentation, and the `objcopy`/`xxd` tools for patching. Only patch binaries you own or crackmes made for it.
:::
