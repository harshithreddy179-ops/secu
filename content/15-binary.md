@@ bin-assembly | Reading x86-64 assembly | 15
To understand memory bugs you need to read a little assembly: the small steps a processor actually runs. You will not write it. You need to follow it.

## The problem, and why it matters

A compiler turns your C into machine code. When that code has a memory bug, the crash and the exploit both happen at this level, not in your source. Every later lesson in this module reads assembly, so an hour here pays off five times.

## Registers and the stack

A processor keeps a handful of fast slots called [[register|registers]]. On 64-bit Intel and AMD the ones you meet most are:

| Register | Usual job |
|---|---|
| `rax` | Return values, syscall number |
| `rdi`, `rsi`, `rdx`, `rcx`, `r8`, `r9` | The first six function arguments, in that order |
| `rsp` | Top of the [[stack]] |
| `rbp` | Base of the current frame |
| `rip` | The address of the next instruction |

The [[stack]] grows **downward**, toward lower addresses. `push` lowers `rsp` and stores a value; `pop` loads one and raises `rsp`.

## The instructions you must know

```text A dozen instructions carry most programs
mov  rax, 5        put 5 in rax
lea  rdi, [rbp-8]  load the address rbp-8 into rdi (not the value)
add / sub          arithmetic
cmp  rax, 10       compare, and set flags
je / jne / jle     jump if equal / not equal / less-or-equal
call  f            push the return address, jump to f
ret                pop the return address into rip and jump there
push / pop         move one value on or off the stack
syscall            ask the kernel to do something
```

`call` and `ret` are the pair that matters for security. `call` saves **where to come back to** on the stack. `ret` trusts that saved address. If you can change it, you change where the program goes.

:::worked What a call leaves on the stack
When `main` runs `call vuln`, the processor pushes the address of the instruction after the `call`. Inside `vuln`, the frame looks like this, high addresses at the bottom:

```text
rsp ->  local variables of vuln
        saved rbp              (8 bytes)
        return address         <- ret will jump here
```

`ret` pops that return address into `rip`. Overwrite it and you have told the processor where to go next.
:::

## Reading a real function

```text objdump of a tiny function
vuln:
  push rbp            ; save the old base
  mov  rbp, rsp       ; set our frame base
  sub  rsp, 0x20      ; reserve 32 bytes for name[32]
  lea  rax, [rbp-0x20]; address of name
  mov  rdi, rax       ; pass it as the first argument
  call gets           ; read input into name, no limit
  ...
  leave               ; undo the frame
  ret                 ; return to the saved address
```

`sub rsp, 0x20` is the 32-byte buffer. `call gets` fills it with no bound. The `ret` at the end is the target of the next lesson.

:::spot
When you read a function, find three things: how much space it reserves (`sub rsp, N`), where it reads input, and the `ret` at the end. The distance from the input buffer to the saved return address is the number you will need.
:::

:::fix
As a defender, you rarely change assembly. You change what the compiler emits: build with modern defaults on, use a memory-safe language for new code, and treat any function that reads input into a fixed buffer as a place to look. The next lessons show exactly what goes wrong and what the compiler can add to stop it.
:::

:::try
Install nothing new. On any Linux machine, compile a tiny function and read it: `gcc -c -O0 f.c && objdump -d f.o`. Find the `sub rsp` that reserves the locals.
:::

```quiz
Q: What does `ret` do?
- [ ] Reads the next line of input
- [x] Pops the saved return address off the stack into rip and jumps there
- [ ] Returns zero
- [ ] Clears the registers
> That is why overwriting the saved return address hands control to the attacker.

Q: Which register holds the first integer argument to a function on x86-64 Linux?
- [ ] rax
- [x] rdi
- [ ] rsp
- [ ] rip
> The order is rdi, rsi, rdx, rcx, r8, r9. rax carries the return value.

Q: `sub rsp, 0x20` at the start of a function usually means:
- [ ] The function returns 0x20
- [x] It is reserving 32 bytes of stack space for its local variables
- [ ] It subtracts 32 from an argument
- [ ] It is a security check
> 0x20 is 32 in decimal. Growing the stack down reserves room for locals.
```

:::sources Prerequisites and sources
Prerequisites: [Memory and the stack](#l-sys-memory). About 70 minutes. Sources: the Intel 64 and IA-32 Architectures Software Developer's Manual (volume 1), the System V AMD64 ABI (for the argument registers), and any GDB tutorial. You only need a reading knowledge.
:::

@@ bin-stack | Smashing the stack | 16
This is the oldest exploit in the book and still the clearest. You write past a buffer, over the saved return address, and the function returns into code you chose.

## The problem, and why it matters

A fixed-size buffer and an input with no length limit are a loaded gun. The classic paper, "Smashing the Stack for Fun and Profit" (1996), is thirty years old, and the same mistake still ships because C makes it so easy to write.

## How it works inside

From the last lesson: after the buffer come the saved base pointer and the return address. Fill the buffer, keep writing, and you reach the return address. Put a chosen address there, and `ret` jumps to it.

```text The stack frame of vuln, and what the overflow reaches
[ name[32] ][ saved rbp (8) ][ return address (8) ]
 \__ 32 __/ \_____ 8 _____/  ^ write here to take control
```

The distance from the start of the buffer to the return address is the **offset**. Here it is 32 + 8 = 40 bytes.

## The vulnerable code, line by line

```c Our toy target
void win(void) { system("echo flag{you_redirected_execution}"); }  // never called
void vuln(void) {
    char name[32];
    gets(name);                 // 1. reads with no limit
    printf("hello %s\n", name); // 2.
}
int main(void) { vuln(); }      // 3. win() is dead code... for now
```

1. `gets` writes as many bytes as it is given, straight past the 32-byte buffer.
2. The overflow has already happened by here.
3. `win` is never called in the source. We will call it anyway.

## Walkthrough on our toy target

First find `win`:

```text
$ nm vuln | grep ' T win'
00000000004011b6 T win
```

Then send 40 bytes of filler and the address of `win`, smallest byte first. Driven with pwntools:

```python
payload = b"A"*40 + p64(0x4011b6)   # 40 filler, then &win
```

```text The program's real output
name? hello AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA\xb6\x11@
win() reached: opening a shell would go here
flag{you_redirected_execution}
```

The function returned into `win`, which was never meant to run. Finding the exact offset is usually done with a cyclic pattern: send a unique sequence, see which four bytes land in `rip` when it crashes, and look up their position. Here the offset is simply 40.

## Root cause and the repair

Root cause: **a write whose length the attacker controls, into a fixed buffer.**

```c Give every read a bound tied to the real size
char name[32];
fgets(name, sizeof name, stdin);   // reads at most 31 bytes and a terminator
```

`sizeof name` is always the real size, even if someone changes `32` later. For new code, a memory-safe language removes the whole class: Rust, Go and Java check bounds for you.

:::fix
- Replace `gets`, `strcpy`, `strcat`, `sprintf` and `scanf("%s")` with bounded versions (`fgets`, `snprintf`, `strncpy` with care).
- Pass the buffer size and check lengths before copying.
- Turn on the compiler's defences (next lesson): they do not fix the bug, but they turn many exploits into mere crashes.
- Fuzz the parser with broken input to find these before an attacker does.
:::

## Detection

```text What you see
- a crash with rip at an address like 0x4141414141414141 ('AAAA...')
- AddressSanitizer reporting a stack-buffer-overflow at the exact line
- in production: repeated segfaults in one function, or a core dump
```

Build tests with the sanitizer on: `gcc -fsanitize=address,undefined`. It names the file and line the moment the overflow happens.

:::weak
A "big enough" buffer is not a fix; the attacker picks the length. Checking the input against a maximum *after* copying is too late. And overflowing into the return address is only the simplest target: the saved base pointer, other locals and function pointers are all reachable too.
:::

{{lab:stack}}

```quiz
Q: What is the offset in a stack overflow?
- [ ] The size of the program
- [x] The distance from the start of the overflowed buffer to the saved return address
- [ ] The address of main
- [ ] The number of functions
> Here it was 32 bytes of buffer plus 8 for the saved base pointer, so 40.

Q: Why must the address be written smallest byte first?
- [ ] To confuse the defender
- [x] x86-64 is little-endian, so multi-byte values are stored low byte first in memory
- [ ] To save space
- [ ] It is not; byte order does not matter
> 0x4011b6 is written as the bytes b6 11 40 00 00 00 00 00.

Q: Which line is the root-cause fix for `gets(name)`?
- [ ] Making name bigger
- [x] fgets(name, sizeof name, stdin)
- [ ] Checking strlen(name) after reading
- [ ] Printing name with %s
> fgets bounds the read to the real size of the buffer.

Q: AddressSanitizer is most useful because it:
- [ ] Makes the program faster
- [x] Reports the exact file and line of the overflow as it happens, during testing
- [ ] Encrypts the stack
- [ ] Replaces the need for fgets
> It turns a vague crash into a precise, early diagnosis.

Q: "win() was dead code, so it is safe to leave in." True?
- [ ] Yes, unused code cannot run
- [x] No, an overflow can set the return address to it, so unreachable code is still reachable to an attacker
- [ ] Yes, if it is not exported
- [ ] Only in C++
> ret2win is exactly this: redirecting execution to code the program never calls on its own.
```

:::challenge
Rebuild the target without `-fno-stack-protector`. Show that your 40-byte payload now triggers *** stack smashing detected ***. Explain in two sentences why the exploit stopped working and why the underlying bug is still there.
:::

:::sources Prerequisites and sources
Prerequisites: [Reading x86-64 assembly](#l-bin-assembly). About 90 minutes with the lab. Sources: Aleph One, "Smashing the Stack for Fun and Profit" (Phrack 49); the pwntools documentation; and pwn.college's memory-corruption modules. Practise only on binaries you compiled or on puzzles built for it.
:::

@@ bin-format | Format strings | 14
`printf` has a quiet, dangerous feature: the first argument is a tiny programming language. If a visitor's text becomes that argument, they can read memory and write to it.

## The problem, and why it matters

`printf(user)` looks harmless and compiles with at most a warning. But `%p`, `%x` and `%s` in `user` make `printf` read values the program never meant to show, and `%n` makes it **write**. It is a read-and-write primitive handed to a stranger, from one careless line.

## How it works inside

`printf` expects the format string to tell it how many further arguments to read, and from where (registers first, then the stack). If there are no real arguments, it reads whatever happens to be there.

```text The format directives that matter
%p   print the next argument as a pointer   -> leaks a stack/register value
%7$p print the 7th argument directly        -> targeted leak
%n   write the number of bytes printed so far to the address in the next argument
```

`%n` is the sharp edge: combined with field widths it can write a chosen value to a chosen address.

## The vulnerable code, line by line

```c Our toy target
char buf[128]; long secret = 0xc0ffee;
fgets(buf, sizeof buf, stdin);
printf(buf);     // BUG: user data is the format string
```

The `fgets` is safe. The `printf(buf)` is the whole bug: `buf` should be printed with `printf("%s", buf)`.

## Walkthrough on our toy target

Send a row of `%p` and watch stack words spill out. Real output from the lab:

```text
input:  AAAA.%p.%p.%p.%p.%p.%p.%p.%p
output: AAAA.0x2c39f6b1.0xfbad2088.0x7f6ea7f1b971.0x2c39f6cd.(nil).0xc000.0xc0ffee.0x2e70252e41414141
```

The seventh value, `0xc0ffee`, is the program's `secret`, printed without permission. The eighth, `0x2e70252e41414141`, is our own `AAAA.%p.` read back as bytes: proof that the format string reaches the input itself, which is how a `%n` write is aimed. A leak like this defeats [[ASLR]], because one real address tells the attacker where everything else is.

## Root cause and the repair

Root cause: **user data was used as a format string.**

```c Always supply the format yourself
printf("%s", buf);     // buf is now data, not a program
```

Why it works: with a constant format of `%s`, `printf` reads exactly one argument, `buf`, and prints it as text. Nothing in `buf` is interpreted.

:::fix
- Never pass a variable as the first argument to `printf`, `fprintf`, `snprintf`, `syslog` and friends. The format must be a literal.
- Turn on `-Wformat -Wformat-security`; the compiler flags `printf(buf)` for you.
- `-D_FORTIFY_SOURCE=2` blocks many `%n` writes at runtime.
:::

## Detection

```text What you see
- compiler warnings: "format not a string literal and no format arguments"
- strange output full of hex, (nil) and fragments of other data
- crashes when input contains %n or %s (dereferencing a bad address)
```

:::weak
Stripping `%` from input is fragile and breaks legitimate text. The fix is not to filter the data but to stop treating it as a format. Note that logging functions take format strings too, so `log.info(user_input)` has the same bug.
:::

```quiz
Q: Why is `printf(user)` dangerous but `printf("%s", user)` safe?
- [ ] The second is faster
- [x] In the first, user text is read as format directives; in the second it is just one string argument
- [ ] The second escapes HTML
- [ ] They are equally dangerous
> Directives like %p and %n only have power when they sit in the format string.

Q: What makes `%n` more dangerous than `%p`?
- [ ] It prints more
- [x] It writes to memory, turning a leak into an arbitrary write
- [ ] It is faster
- [ ] It only works on Windows
> %p reads; %n writes the byte count so far to a pointer argument.

Q: Our lab leaked 0xc0ffee at the 7th %p. Why does any leak matter so much?
- [ ] It looks impressive
- [x] A single real address reveals where memory is laid out, defeating ASLR
- [ ] It crashes the program
- [ ] It changes the secret
> Exploits often need a leak first precisely to beat address randomisation.

Q: Which compiler flag warns about this bug?
- [ ] -O2
- [x] -Wformat-security
- [ ] -static
- [ ] -g
> It flags a non-literal format string with no arguments.

Q: A developer writes `syslog(user_message)`. Is that a format-string bug?
- [ ] No, syslog is safe
- [x] Yes, syslog takes a format string, so it has the same flaw as printf
- [ ] Only if user_message is long
- [ ] Only on 32-bit systems
> Use syslog("%s", user_message).
```

:::challenge
Using the toy target, read the sixth, seventh and eighth stack words with positional specifiers (`%6$p` and so on) instead of a long chain. Then fix the line and show that `%n` no longer has any effect. Explain why a format-string write is often more powerful than a stack overflow.
:::

:::sources Prerequisites and sources
Prerequisites: [Reading x86-64 assembly](#l-bin-assembly), [Smashing the stack](#l-bin-stack). About 70 minutes. Sources: the `printf` manual page, CWE-134 (Uncontrolled Format String), and "Exploiting Format String Vulnerabilities" (scut/team teso). Test only on your own binaries.
:::

@@ bin-heap | The heap | 15
Not every bug is on the stack. The [[heap]] is the memory you ask for with `malloc` and give back with `free`, and the ways it breaks are subtler and, today, more common in real exploits.

## The problem, and why it matters

Browsers, kernels and servers allocate and free objects constantly. A pointer used after its memory is freed, or a chunk freed twice, lets an attacker control what sits at an address the program still trusts. Modern exploits lean on heap bugs because stacks are now well defended.

## How it works inside

`malloc` hands out chunks and remembers freed ones in lists so it can reuse them quickly. On modern glibc the fastest of these is the **tcache**. The key fact for attackers: **a freed chunk is handed back to the next request of the same size.** So if you still hold a pointer to the freed chunk (a [[use-after-free]]), and the attacker gets that chunk back and fills it with their data, your old pointer now reads the attacker's bytes.

```text The three classic heap bugs
use-after-free:  free(p); ... use *p    -> p now points at someone else's data
double free:     free(p); free(p)        -> corrupts the free list
heap overflow:   write past a chunk      -> overwrites the next chunk's header or data
```

## The vulnerable code, line by line

```c A user object with a function pointer
struct user { char name[16]; void (*greet)(void); };
u = malloc(sizeof *u);
u->greet = normal;
free(u);                        // 1. freed, but we keep the pointer u
note = malloc(sizeof *u);       // 2. same size: tcache returns the SAME chunk
*(void**)(note+16) = admin;     // 3. attacker writes over the old greet pointer
u->greet();                     // 4. use-after-free: calls admin()
```

1. `u` is freed but not set to `NULL`, so it still points at the chunk.
2. A same-size `malloc` gets that exact chunk back.
3. Writing into `note` overwrites the memory `u->greet` still reads.
4. Calling through the dangling pointer now jumps to the attacker's choice.

## Walkthrough on our toy target

```text The program's real output
note is at 0x55f47376f2a0, freed user was at 0x55f47376f2a0 -> SAME chunk
ADMIN PANEL: you should not be here
```

The reused chunk has the **same address** as the freed object, and overwriting the dangling function pointer called `admin()`, which the program never calls on its own.

## Root cause and the repair

Root cause: **a pointer outlived the memory it pointed at.**

```c Make the pointer unusable the instant you free it
free(u);
u = NULL;        // any later use is now an obvious null-dereference crash, not a silent takeover
```

Setting the pointer to `NULL` after `free` turns a dangerous use-after-free into a safe crash. Better still, use a language or smart pointers that track ownership, so the compiler refuses to let a freed pointer be used.

:::fix
- Set pointers to `NULL` immediately after `free`.
- Never store raw function pointers in attacker-reachable objects where you can avoid it.
- Build and test with AddressSanitizer: it catches use-after-free and double-free with the exact lines.
- For new code, prefer Rust's ownership, C++ smart pointers, or a garbage-collected language.
- Modern allocators add checks (glibc's tcache double-free detection, pointer mangling); keep your toolchain current.
:::

## Detection

```text What you see
- AddressSanitizer: "heap-use-after-free" or "double-free", with both the free and the use
- glibc at runtime: "free(): double free detected in tcache 2"
- crashes that move around, because the heap layout changes run to run
```

:::weak
Heap bugs are flaky: whether the attacker gets the right chunk back depends on allocation order, so an exploit "grooms" the heap by allocating and freeing in a careful pattern. Because of that flakiness, a heap bug that only crashes sometimes is still a real vulnerability, not a glitch to shrug off.
:::

```quiz
Q: What makes a use-after-free exploitable?
- [ ] The program runs as root
- [x] A freed chunk is reused by the next same-size allocation, so a kept pointer now reads attacker data
- [ ] The heap is encrypted
- [ ] It never is
> Our lab showed the reused chunk had the identical address to the freed object.

Q: What is the simplest defensive habit after calling free(p)?
- [ ] Call free(p) again
- [x] Set p = NULL, so any later use crashes safely instead of being hijacked
- [ ] Print p
- [ ] Nothing is needed
> A null dereference is a clean crash; a dangling pointer is a takeover.

Q: Why do heap exploits often involve "grooming"?
- [ ] To clean up memory leaks
- [x] To arrange allocations and frees so the attacker's data lands in the chunk the program will reuse
- [ ] To make the program faster
- [ ] To avoid detection by antivirus
> The attacker shapes the heap so the right chunk comes back at the right moment.

Q: A double free is dangerous because it:
- [ ] Uses twice the memory
- [x] Corrupts the allocator's free list, which can later hand the same chunk out twice
- [ ] Is always caught by the compiler
- [ ] Only wastes time
> That lets an attacker get two live pointers to one chunk.

Q: Which tool best finds these during testing?
- [ ] A spellchecker
- [x] AddressSanitizer, which reports use-after-free and double-free with the exact lines
- [ ] A linker
- [ ] strip
> Build with -fsanitize=address while testing.
```

:::challenge
Change the toy program so that instead of overwriting a function pointer, the attacker's reused chunk changes a `is_admin` flag inside the object, and the program grants admin on the strength of it. Then fix it with `u = NULL` and explain why the fix works even though the bug (reusing freed memory) is a property of the allocator, not your code.
:::

:::sources Prerequisites and sources
Prerequisites: [Smashing the stack](#l-bin-stack), [Python for small jobs](#l-code-python). About 85 minutes. Sources: the glibc malloc internals notes, the "how2heap" project by Shellphish, and CWE-416 (Use After Free) and CWE-415 (Double Free). Allocator behaviour changes between versions, so confirm against the glibc you target.
:::

@@ bin-rop | ROP and the four defences | 16
Once you can overwrite a return address, the system fights back with layers that make a chosen address useless. This lesson shows how each defence works and how attackers answer it. Understanding the back-and-forth is what tells you which defence actually matters for a given bug.

## The problem, and why it matters

If writing code into a buffer and jumping to it were still enough, exploitation would be trivial. It is not, because of [[NX]], [[ASLR]], the [[stack canary]] and control-flow integrity. But each has a known answer, so "we have mitigations" is not the same as "we are safe". You need to know what each one does and does not stop.

## NX pushes attackers to reuse code

[[NX]] marks the stack as data, not code: bytes you wrote there cannot run. The answer is **return-oriented programming**: instead of injecting code, chain together scraps of the program's own code that already end in `ret`. Each scrap is a [[gadget]].

```text A gadget is a useful fragment ending in ret
pop rdi ; ret      load the next stack value into rdi (an argument)
pop rsi ; ret      load rsi
ret                a plain return, used for alignment
syscall            ask the kernel directly
```

A real system library is full of them. In our lab's libc, `ROPgadget` found over a hundred thousand gadgets, including `pop rdi ; ret`:

```text
$ ROPgadget --binary /lib/x86_64-linux-gnu/libc.so.6 | grep ': pop rdi ; ret'
0x00000000000993d5 : pop rdi ; ret
```

Chaining `pop rdi; ret` (to set the first argument) and a call to `system("/bin/sh")` is the classic **ret2libc**. NX never stops it, because no new code runs: only existing code, in a new order.

## ASLR needs a leak

[[ASLR]] loads the program and its libraries at a different base address each run, so yesterday's gadget address is wrong today. The answer is a **leak**: any bug that prints one real address (a format string, an uninitialised read) reveals the base, and every gadget's address follows from it. This is why the format-string leak in the last lesson mattered so much. For the main program to move at all, it must be built as position-independent (PIE); a non-PIE binary stays put even with ASLR on.

## The canary guards the return address

A [[stack canary]] is a secret value placed just before the saved return address. The function checks it on the way out; if an overflow changed it, the program aborts. Our lab shows it working:

```text Same 40-byte overflow, now with -fstack-protector-all
*** stack smashing detected ***: terminated
```

The answer is either to leak the canary and write it back unchanged, or to use a bug that writes past it without going through it (some heap and format-string bugs). The canary defends the *return address on the stack*, nothing else.

## CFI checks the destination

Control-flow integrity checks, at each indirect call or return, that the target is one the program is actually allowed to reach. A shadow stack keeps a protected second copy of return addresses and compares them. This is the newest layer and it narrows ROP sharply, because most gadget chains land somewhere the program would never legitimately jump to.

{{lab:binary}}

:::worked How the layers stack up against one bug
Take a stack overflow in a modern binary:

1. Inject shellcode onto the stack and jump to it. **NX** stops this.
2. Use ROP with the program's own gadgets instead. **ASLR** means you do not know their addresses.
3. Find a second bug that leaks one address, and compute the rest. Now you need **two** bugs, not one.
4. Your overflow still has to pass the **canary** to reach the return address.
5. Even then, **CFI** may reject the target.

Each layer alone is beatable. Together they turn a five-minute exploit into weeks of work, and turn most bugs into crashes.
:::

## Root cause and the repair

The mitigations do not fix bugs; they raise the price. The repair is still to remove the memory error (previous lessons), then turn on every layer so the bugs you missed are expensive:

```bash Build with the defences on
gcc -O2 -fstack-protector-strong -D_FORTIFY_SOURCE=2 \
    -fcf-protection=full -fPIE -pie -Wl,-z,relro,-z,now app.c -o app
```

Check what a binary has with `checksec` (part of pwntools): look for `Canary found`, `NX enabled`, `PIE enabled`, `RELRO: Full`.

:::fix
- Fix the underlying memory bug. Mitigations are seat belts, not a reason to crash into walls.
- Build with canaries, NX, full RELRO, PIE and CFI; most are default now, but confirm.
- Add a sandbox and a low-privilege user, so even a full exploit gains little.
- Keep libraries current: new allocator and CFI checks arrive with updates.
:::

## Detection

```text What you see
- a crash inside a run of library code that the program never calls directly (a ROP chain)
- 'stack smashing detected' in logs (a canary catching an overflow)
- CFI violations logged by the runtime
- repeated segfaults at odd addresses: someone is probing offsets
```

:::weak
"We compile with all the mitigations" is not a vulnerability assessment. A single memory-corruption bug plus a single leak can walk through all of them, and a logic bug (like the use-after-free overwriting a function pointer) may sidestep the ones that only guard the stack. Mitigations change the cost, not the existence, of the hole.
:::

```quiz
Q: NX (a non-executable stack) forces attackers to:
- [ ] Give up
- [x] Reuse the program's existing code with ROP instead of injecting their own
- [ ] Use a longer buffer
- [ ] Attack the heap only
> No new code can run on the stack, so gadgets from existing code are chained instead.

Q: Why does ASLR usually force the attacker to find an information leak first?
- [ ] To read the source code
- [x] Because gadget and function addresses change each run, and a leak reveals the base they are offset from
- [ ] To slow the program down
- [ ] Leaks are not needed with ASLR
> One real address exposes the whole layout.

Q: What exactly does a stack canary protect?
- [ ] The whole heap
- [x] The saved return address on the stack, by detecting a change before the function returns
- [ ] All function pointers
- [ ] The network connection
> Bugs that avoid the stack return path (many heap and format-string bugs) bypass it.

Q: "Our binary has NX, ASLR and a canary, so it cannot be exploited." Best response?
- [ ] Correct, it is safe
- [x] Those raise the cost; one memory bug plus one leak can still chain through them, so the bug must still be fixed
- [ ] Only true on Windows
- [ ] Canaries make the others unnecessary
> Mitigations are defence in depth, not a cure.

Q: What does control-flow integrity add over the older three?
- [ ] It encrypts the stack
- [x] It checks that each indirect call or return goes to a target the program is allowed to reach
- [ ] It makes ASLR unnecessary
- [ ] It removes the need to fix bugs
> A shadow stack, for example, keeps a protected copy of return addresses to compare against.
```

:::challenge
Take the `pop rdi ; ret` gadget address from the lab's libc and describe, step by step, the stack layout of a ret2libc chain that would call `system("/bin/sh")`: what sits at the return address, what `pop rdi` loads, and where the `"/bin/sh"` string comes from. You do not need a working exploit; a correct diagram and explanation is the goal. Then name which single additional defence would most complicate your chain and why.
:::

:::sources Prerequisites and sources
Prerequisites: all earlier lessons in this module. About 100 minutes. Sources: "Return-oriented Programming" (Shacham et al.), the pwntools `checksec` and ROP documentation, Intel's CET (shadow stack / IBT) documentation, and the GCC hardening options manual. Build and test only on binaries you own.
:::
