@@ adv-kernel | Kernel exploitation | 16
Everything in this course so far attacked a program. The kernel is the program that runs all the others. A bug there is not "a compromised app"; it is control of the whole machine, below every user-space defence. This lesson shows why the kernel is the ultimate target, and why attacking it is a specialism of its own. The exploitation here cannot be run safely in a browser; it is described, and pointed at a local virtual-machine lab.

## The problem, and why it matters

The kernel runs in [[ring 0]], the most privileged CPU mode: it can read and write all memory, talk to hardware, and change any process's identity. Code like yours runs in ring 3 and must ask the kernel for everything through system calls. So a memory bug *in the kernel*, reachable from an ordinary unprivileged process, lets that process rewrite the rules: set its own user ID to 0, switch off protections, or hide a rootkit.

Two famous Linux examples make it concrete. **Dirty COW** (CVE-2016-5195) was a race in copy-on-write memory that let any local user write to files they should only be able to read, a straight path to root. **Dirty Pipe** (CVE-2022-0847) was a pipe-buffer bug with the same effect years later. Both were [[privilege escalation|local privilege escalation]]: no network needed, just a normal login turned into root.

## The attack surface

The kernel is millions of lines of C reachable from unprivileged code:

- **System calls** take arguments from user space; a mistake handling one is reachable by anyone.
- **Device drivers** are the soft underbelly: huge, varied, often less reviewed, and reachable through device files and `ioctl`.
- **Filesystems and network stacks** parse untrusted data (a mounted image, an incoming packet).

The bug classes are the ones you already know, in a place where they are fatal: use-after-free, out-of-bounds read/write in a driver, integer overflow, and races (time-of-check to time-of-use), which Dirty COW was.

## The boundary, and KASLR, seen for real

A process cannot simply reach into the kernel; a `syscall` instruction crosses the boundary into ring 0. Address randomisation applies on both sides. In user space we can watch it directly: the same program maps libc at a different address every run.

```text ASLR randomises the address space each run (real output)
run 1: libc base 7f8f7c600000
run 2: libc base 7f8876400000
run 3: libc base 7f1b76400000
```

The kernel equivalent is [[KASLR]], which randomises where the kernel itself loads, so an attacker cannot hard-code kernel addresses. Its weakness is any **leak** of a kernel address. On a hardened system `kptr_restrict` hides kernel symbols from non-root (they read as zeros); where that protection is off, the real kernel base is exposed, which is exactly the leak KASLR is meant to deny:

```text a kernel symbol address, the thing KASLR tries to hide
ffffffff81000000 T  (the kernel text base; on a hardened host this reads as 0 to non-root)
```

## Mitigations

The kernel has its own defence stack: KASLR (randomise the base), SMEP and SMAP (the kernel may not execute or even read user-space pages, defeating the old trick of pointing kernel execution at attacker code in user memory), CFI (constrain indirect calls), and lockdown (limit even root's ability to touch the kernel). Each forces the attacker to find more: a leak, a way around SMAP, a chain.

:::weak
"It is only a local bug, the attacker already has a login" badly underrates kernel LPE. Every multi-user system, every container host and every phone depends on the user/kernel boundary holding; Dirty COW and Dirty Pipe turned an ordinary account into root on millions of machines.
:::

:::fix
- Keep the kernel patched; LPE bugs are fixed constantly and n-day exploited constantly.
- Reduce attack surface: restrict unneeded syscalls with seccomp, and unload or block exotic drivers and filesystems.
- Keep the mitigations on: KASLR, SMEP/SMAP, `kptr_restrict`, lockdown, and CFI where available.
- Treat container hosts as the kernel they share: one kernel bug escapes every container on the box.
:::

```quiz
Q: Why is a kernel bug so much worse than an application bug?
- [ ] It is not worse
- [x] The kernel runs in ring 0 and controls every process, so a bug there is control of the whole machine
- [ ] Kernels are small
- [ ] It only affects one app
> It sits below every user-space protection.

Q: What were Dirty COW and Dirty Pipe?
- [ ] Network worms
- [x] Local privilege-escalation bugs that turned an ordinary Linux user into root
- [ ] Browser exploits
- [ ] Phishing kits
> No network needed; a normal login became root.

Q: Which part of the kernel is often the softest target?
- [ ] The scheduler
- [x] Device drivers: large, varied, less reviewed, and reachable via device files and ioctl
- [ ] The boot loader
- [ ] The clock
> Drivers parse untrusted input from unprivileged code.

Q: What does KASLR defend, and what defeats it?
- [ ] It encrypts the kernel; nothing defeats it
- [x] It randomises where the kernel loads; any leak of a kernel address defeats it
- [ ] It is a firewall
- [ ] It blocks syscalls
> kptr_restrict exists precisely to deny that leak.

Q: Why must container hosts treat the kernel as shared?
- [ ] Containers have their own kernels
- [x] All containers share the host kernel, so one kernel bug escapes every container on the box
- [ ] Containers are always safe
- [ ] The kernel is per-container
> Kernel hardening is container security.
```

:::challenge
This is not simulated in the browser. On a throwaway virtual machine you own, read `/proc/self/maps` across several runs and confirm libc moves (ASLR). Then, using a deliberately vulnerable teaching kernel module (several exist for exactly this) in that VM, describe one bug class it exposes and which mitigation would blunt it. Never do this on a machine you rely on.
:::

:::sources Prerequisites and sources
Prerequisites: [Smashing the stack](#l-bin-stack), [ROP and the four defences](#l-bin-rop), [Linux privilege escalation](#l-sys-linpriv). About 95 minutes. Sources: the public write-ups of Dirty COW (CVE-2016-5195) and Dirty Pipe (CVE-2022-0847), the Linux kernel self-protection documentation, and the pwn.college kernel track. Exploit kernels only in a VM you own.
:::

@@ adv-browser | Browser exploitation | 15
The browser is the most-attacked program on earth. It runs untrusted code from every site you visit, millions of times a day, inside one of the largest C++ codebases in existence. Breaking it is a specialism, and a lucrative one. As with the kernel, the exploitation itself is not something to run in a browser lab; it is described here and pointed at dedicated practice ranges.

## The problem, and why it matters

Every web page ships code: JavaScript, and often WebAssembly. The browser must run all of it safely, including code written to attack it. The engine that runs JavaScript includes a [[JIT]] (just-in-time compiler) that turns hot JavaScript into native machine code for speed, and that compiler is a vast, intricate attack surface. A single bug there can hand an attacker the ability to read and write arbitrary memory in the renderer, just by getting you to open a page.

## The signature bug: type confusion

The classic browser bug is [[type confusion]]. The JIT compiles code assuming a value is one type (say, an array of numbers); an attacker arranges for it to actually be another (an array of objects) at the moment the compiled code runs. The code then treats one as the other, reading or writing memory it never should. From one type confusion, skilled attackers build a stable "read anywhere, write anywhere" primitive inside the renderer. Use-after-free bugs in the DOM and out-of-bounds in typed arrays lead to the same place.

## One bug is not enough: the sandbox

Here is the crucial design: the part of the browser that renders a page runs in a locked-down **sandbox**, a process with almost no rights, no file access and no direct system calls. So even total control of the renderer cannot read your files or run programs on its own. To do real harm the attacker needs a *second* bug to break out of the sandbox, often a bug in the operating system or a driver, the kernel work from the previous lesson. Real browser compromises, such as the ones shown at Pwn2Own, are therefore **chains**: a renderer bug for code execution, then a sandbox-escape bug to reach the system.

[[Site isolation]] adds another wall: each site gets its own renderer process, so a page that compromises its renderer still cannot read another site's data out of memory, because that data lives in a different process.

:::weak
"It is just a web page, it cannot do anything" is how drive-by compromise works. A single malicious page, opened in a vulnerable browser, is a full code-execution attempt; only the sandbox and site isolation stand between that and your machine, and those are what the attacker's second bug is for.
:::

:::fix
- Keep browsers updated the day patches ship; browser n-days are weaponised fast.
- Keep the sandbox and site isolation on; never disable them for convenience.
- Reduce surface: limit extensions (each is more trusted code), and consider disabling the JIT on high-risk devices (some browsers offer this, trading speed for a smaller attack surface).
- Treat the browser as the untrusted-code engine it is, and isolate sensitive work accordingly.
:::

```quiz
Q: Why is the browser such a large attack surface?
- [ ] It is small and simple
- [x] It runs untrusted code (JavaScript, WASM) from every site inside a huge C++ codebase
- [ ] It has no code
- [ ] Only trusted sites run code
> The JIT compiler alone is a vast target.

Q: What is a type confusion bug?
- [ ] A spelling mistake
- [x] Code assumes a value is one type while it is actually another, so it reads or writes memory it should not
- [ ] A network error
- [ ] A slow function
> From one, attackers build arbitrary read/write in the renderer.

Q: Why is a single renderer bug usually not enough?
- [ ] Renderers are unimportant
- [x] The renderer is sandboxed, so the attacker needs a second bug to escape it and reach the system
- [ ] One bug is always enough
- [ ] Browsers have no sandbox
> Real exploits are chains: renderer bug plus sandbox escape.

Q: What does site isolation protect?
- [ ] The network
- [x] It puts each site in its own process, so a compromised renderer cannot read another site's data
- [ ] The CPU
- [ ] Nothing
> Cross-site data lives in a different process.

Q: What is the right posture toward the browser?
- [ ] Disable updates for stability
- [x] Patch immediately, keep the sandbox and site isolation on, and limit extensions
- [ ] Turn off the sandbox for speed
- [ ] Trust all pages
> Browser n-days are weaponised quickly.
```

:::challenge
This is not simulated in the browser. On practice ranges built for it (CTF browser-exploitation challenges, pwn.college), work through a toy JavaScript-engine bug to understand how a type confusion becomes a read/write primitive. Then write three sentences on why the sandbox means that primitive, alone, still cannot read your files.
:::

:::sources Prerequisites and sources
Prerequisites: [The heap](#l-bin-heap), [ROP and the four defences](#l-bin-rop). About 90 minutes. Sources: the Chromium security documentation on site isolation and the sandbox, public Pwn2Own write-ups, and the V8/JavaScriptCore exploitation literature. Practise only on challenges built for it.
:::

@@ adv-chain | Mitigations and the exploit chain | 15
Across the kernel, the browser and ordinary programs, one fact now shapes real-world exploitation: a single memory bug is almost never enough. Modern targets are defended in layers, and each layer forces the attacker to find another bug. Understanding the chain is how you reason about both attack and defence.

## Why one bug stopped being enough

Walk back through the defences you have met, as an attacker meets them:

```text each mitigation forces one more requirement
no NX            -> write shellcode on the stack, done           (1 bug)
NX               -> reuse existing code with ROP                  (still need a target)
ASLR / KASLR     -> you do not know addresses: need an INFO LEAK (a 2nd bug/primitive)
stack canary     -> need to leak or avoid the canary
CFI / CET        -> your ROP targets are rejected: need a better primitive
sandbox          -> renderer control is useless: need a SANDBOX ESCAPE (a 3rd bug)
```

A modern browser or kernel exploit is therefore a [[exploit chain|chain]]: typically an [[info leak]] to defeat randomisation, a read/write primitive to take control, and, for sandboxed targets, an escape to reach anything that matters. Pwn2Own entries are often three or four bugs welded together.

## The defender's view: multiply the cost

This is the whole argument for defence in depth. You will not remove every bug. But each independent mitigation multiplies what the attacker must achieve: if finding an info leak, a write primitive and a sandbox escape are each hard and somewhat independent, needing all three at once is far harder than any one. The attacker's cost is closer to the product of the parts than the sum.

```text the ASLR half of the chain, demonstrated (real output)
without a leak, addresses are unknown: libc base was
   7f8f7c600000, then 7f8876400000, then 7f1b76400000  (different every run)
with a leak of one address, the whole library's layout is recovered at once
```

So the practical lesson cuts both ways. Attacking hardened targets is research: patient chaining of several bugs. Defending them is not about perfection but about keeping every layer on, so that the day a single bug is found, it is not, by itself, enough.

:::fix
- Keep every mitigation enabled: NX, ASLR/KASLR, stack canaries, CFI/CET, sandboxing and site isolation. A disabled layer is a free step for the attacker.
- Treat an information leak as a serious bug in its own right; it is half of most chains.
- Prefer memory-safe languages for new code in exposed components; they remove whole links of the chain.
- Assume bugs exist, and design so that no single one is sufficient (isolation, least privilege, sandboxing).
:::

:::weak
Turning off a mitigation "for performance" or "to make it work" quietly collapses the chain: it can turn a three-bug research problem back into a one-bug exploit. The layers only work when they are all on.
:::

```quiz
Q: On a modern target, how many bugs does a real exploit usually need?
- [ ] Always exactly one
- [x] Often several, chained: typically a leak, a read/write primitive, and sometimes a sandbox escape
- [ ] None
- [ ] Exactly ten
> Pwn2Own entries are frequently three or four bugs.

Q: What does ASLR force an attacker to obtain?
- [ ] A faster CPU
- [x] An information leak, because addresses differ every run
- [ ] A new password
- [ ] Nothing
> A leak of one address can recover a whole library's layout.

Q: Why does NX lead to ROP rather than stopping attacks?
- [ ] NX does nothing
- [x] NX blocks new code on the stack, so attackers reuse existing code with return-oriented programming
- [ ] ROP is unrelated
- [ ] NX requires ROP to work
> Each mitigation changes the technique, not the goal.

Q: What is the core idea of defence in depth here?
- [ ] One perfect defence
- [x] Independent layers multiply the attacker's cost, so no single bug is sufficient
- [ ] Removing all bugs
- [ ] Faster patching only
> The cost approaches the product of the parts, not the sum.

Q: What is the risk of disabling a mitigation for convenience?
- [ ] None
- [x] It can collapse a multi-bug chain back into a single-bug exploit
- [ ] It improves security
- [ ] It only affects speed
> The layers only work when they are all on.
```

:::challenge
Take one target you understand (a C program, or a browser renderer conceptually) and write out the chain an attacker would need against it with all mitigations on: what leak, what primitive, what escape. Then mark which single mitigation, if you could keep only one, you would choose, and justify it.
:::

:::sources Prerequisites and sources
Prerequisites: [ROP and the four defences](#l-bin-rop), [Kernel exploitation](#l-adv-kernel). About 90 minutes. Sources: the exploit-mitigation documentation for your platform, public Pwn2Own chain write-ups, and writing on defence in depth. The demonstrations here are safe; full chains belong on ranges you own.
:::
