# Shearline: plan and rules

A free, static cybersecurity course. This file is the plan. Tick off phases here.

## Who it is for
Beginners with some programming (about C++ level) and no security background. Many are students with 1–2 hours a week, so lessons are short and progress is saved. Plain English, short sentences, every term explained the first time. It must work on a phone and on a 4 GB laptop that cannot run virtual machines.

## Hard rules
1. **Every lab is simulated in the browser.** No lab sends traffic to any real system. No backend. The advanced modules (binary, Active Directory, forensics, cloud) also ship **local** Docker/VM labs under `range/`, for learners who can run them: these bind services to localhost only, use fictional targets, and are **never** deployed to Vercel (`range/` is in `.vercelignore`). The browser labs remain the path for a phone or a 4 GB laptop.
2. **Teach on toy targets only.** No malware, no working exploits for real products, no phishing kits, no credential-stealing pages.
3. **Every attack lab ends with a repair step.** The learner is not done until the bug is fixed.
4. Legal and ethical rules come before the first attack lesson, and the bounty section repeats them.
5. Never commit secrets. Never ask the owner to paste passwords or tokens into chat.
6. No invented testimonials, statistics or user counts. Be honest that a site alone does not make someone a professional.
7. Check facts that change (tool commands, OWASP lists, platform pricing, laws) against official sources before writing them.

## Tech
Plain HTML, CSS and JS modules. No framework and no build. Lessons in `content/`, rendered by `js/markdown.js`, which escapes HTML. Hash routes: `#learn`, `#l-web-sqli`, `#lab-terminal`, `#bounty`, `#tools`, `#glossary`, `#progress`. Progress in `localStorage` inside try/catch, with export and import as text.

`vercel.json` sets a strict CSP. `style-src 'self'` means **no `style=""` attributes in HTML**: set styles with classes or through the CSSOM. The XSS lab runs in `frames/xss.html` with `sandbox="allow-scripts"` and never `allow-same-origin`.

## Look
Locks and keys are the site's identity — the name, the pin-row meters on every module and lab, and the key on the progress page. The first page leads with a hands-on demo rather than a lock: a real login the reader breaks into by typing one quote mark (watching their text turn from data into code in the live query), then repairs with a parameterised query, with a small live panel of stats beside it. (An earlier pin-tumbler-pick hero was tried and dropped in December 2026; keep the hero a real security demo, not a lock toy.) In December 2026 the owner redirected the look (from reference images) to a calm, editorial one, which replaced the earlier garnet-and-jewels plan: a left sidebar for navigation, a ruled "sheet" of thin lines with nothing floating or shadowed, one ink-blue accent (`--accent`) for anything you can do, and blue-and-orange together for data so colour-blind readers can tell the two apart. The per-module jewel colours are gone; modules are told apart by name and number. Coral/orange marks the shear line and things that are wrong; green means right. Headlines are a heavy condensed grotesque (Instrument Sans), reading text is a serif (a trimmed Source Serif 4, family `Reading`), and code is Commit Mono. Dark by default, with a light cream theme and a Light / Dark / System switch. No hacker clichés (neon green on black, falling code, hoods).

Motion: the decorative motion (scroll reveals, sparks, the unlock overlay, the WebGL tunnel, page and theme transitions, card tilt) was removed in the December 2026 redesign; `js/motion.js`, `js/sound.js` and `js/tunnel.js` are gone. What remains answers a person's action: the login demo updating as you type, a quiz marking an answer right or wrong, a lab's win or miss panel, and hover and focus. All of it stops for reduced motion.

Body text 16–17 px, lines under 70 characters, 44 px touch targets, visible focus, reduced motion respected.

## Lessons
Foundations and intermediate lessons: idea, worked example, how to spot it, how to fix it, "try this", then 1–3 quiz questions with explanations. 350–700 words. The file format is in `README.md`.

**Advanced and expert lessons** (the zero-to-advanced rewrite, from December 2026) are deeper and run longer (roughly 450–900 words of prose, code blocks on top). Each covers, in order: (1) the problem and why it matters, with a real incident; (2) how it works inside, with a diagram; (3) vulnerable code or protocol detail; (4) a worked walkthrough against our own toy target, showing **real output captured by running it**; (5) root cause and the secure fix; (6) detection, with logs and a sample rule; (7) common mistakes / how defences weaken (a `:::weak` box); (8) a lab plus five hard quiz questions and an open `:::challenge`; (9) prerequisites, realistic time and primary sources (a `:::sources` box). Every code sample is run and every lab solved before the lesson ships; anything that cannot be run here (a live Windows domain, a cloud account) is described and clearly marked as not simulated, with a local lab pointer. Write everything in original words; link only primary sources (OWASP, PortSwigger, NIST, MITRE, RFCs, official docs); never invent a CVE, statistic or command output.

## Labs
Each lab module exports `steps` with a brief, three hints, a solution, and `answer` and `wrong` as lists of UI actions. `tests/run.mjs` plays them.

## Facts checked in December 2026
- OWASP Top 10:2025: A08 is "Software or Data Integrity Failures" and A09 is "Security Logging & Alerting Failures".
- OWASP password storage: Argon2id first (19 MiB, t=2, p=1), bcrypt only for older systems, PBKDF2-HMAC-SHA256 with 600,000 iterations.
- Juice Shop: `docker run --rm -p 127.0.0.1:3000:3000 bkimminich/juice-shop`. Keep the address. The public demo is not for practice.
- Kali pre-built images: login `kali`/`kali`; unpack the `.7z` and add the `.vbox` file.
- India: IT Act 2000, section 43 covers unauthorised access and section 66 sets the punishment. Reporting to CERT-In does not exempt anyone from the law. NCIIPC runs its own programme for critical infrastructure.

Not confirmed on the official pages, because the build machine could not reach them: links and free tiers of the practice sites, CERT-In, NCIIPC and NIST pages. Open each link before launch.

## Phases
- [x] 1. Shell, design, routing, Markdown renderer, progress
- [x] 2. Modules 1–5 with labs terminal, subnet, packets, spot
- [x] 3. Module 6 with labs sqli, xss, request
- [x] 4. Modules 7–8 with labs crypto, passwords, stack, reverse
- [x] 5. Modules 9–10 with lab logs and Chai Cart
- [x] 6. Module 12, glossary, search, cheat sheets
- [ ] 7. Full test pass, then launch

## Zero-to-advanced curriculum (December 2026)
The owner asked to turn the course from beginner-only into a serious zero-to-advanced curriculum. Foundations and intermediate modules (1–12) stay; advanced and expert modules are added, each to the deeper lesson standard above. This is content work only; the UI is not redesigned. Advanced modules bind their local labs to localhost and never deploy to Vercel.

- [x] A. Advanced band, modules 13–19, all to the full standard with verified real output, three-level browser labs (guided / hinted / blind, the blind step combining two topics), and local Docker/VM labs:
  - 13 Advanced web: the server — SSRF + cloud metadata, SSTI, deserialization, XXE
  - 14 Advanced web: protocols and state — JWT/OAuth, prototype pollution, races, request smuggling, cache poisoning, GraphQL
  - 15 Binary exploitation — assembly, stack overflow/ret2win, format strings, heap use-after-free, ROP with NX/ASLR/canary/CFI
  - 16 Reverse engineering — static (strings/objdump/Ghidra), dynamic (GDB), serial recovery and binary patching
  - 17 Active Directory — Kerberos, Kerberoasting/AS-REP, delegation and domain-takeover paths
  - 18 Cloud and containers — IAM + metadata service, container escape, Kubernetes RBAC, CI/CD supply chain
  - 19 Attacking cryptography — padding oracle, nonce reuse, length extension, weak RSA, timing
- [x] B. Expert band, modules 20–27, all to the full standard with real captured output (a real Sigma-to-query conversion and log hunt, YARA matches, a strace, an AddressSanitizer crash from a mutation fuzzer, a real Semgrep finding, a patch diff, ASLR randomisation, a code-running pickle load, fail-open vs fail-closed, and faithful Log4Shell and Heartbleed toy demos) and seven new browser labs (siem, triage, fuzzing, prompt, design, log4shell, capstone):
  - 20 Blue team — logs/SIEM/Sigma, hunting with ATT&CK, forensics, incident response
  - 21 Malware analysis — static triage, dynamic analysis, obfuscation/packing (harmless samples)
  - 22 Finding bugs at scale — fuzzing with sanitizers, Semgrep/CodeQL, patch diffing/n-day
  - 23 Kernel and browser exploitation — described/not-simulated, with local pointers and safe demos
  - 24 Security of AI systems — prompt injection, the lethal trifecta, output handling and model supply chain
  - 25 Secure architecture and zero trust — threat modelling/STRIDE, zero trust, secure-design principles
  - 26 CVE case studies — Log4Shell, Heartbleed, EternalBlue, the xz backdoor
  - 27 Capstones and the bounty track — a full methodology, capstone chains, the bug-bounty track, next steps
- [ ] C. Full test pass (the December 2026 redesign fixed the earlier failures: visible focus on the key and the lock, scroll restoration on Back, and the flaky reveal-under-load went away with the reveals themselves; the whole suite now passes), reviewer pass on technical claims, then launch.

New routes added by the advanced band: `#m-13`…`#m-19`, the lessons under them, and labs `#lab-web-server`, `#lab-web-state`, `#lab-binary`, `#lab-ad`, `#lab-cloud`, `#lab-crypto-attacks` (plus the existing `reverse`/`stack`). Local labs live in `range/`.

## Done means
- An automated browser test solves every lab step with the official solution, and wrong answers are refused.
- Every lesson renders, every quiz has exactly one right answer, and no internal link is broken.
- No console errors, no CSP violations, no sideways scrolling at 360 px, and usable with the keyboard alone.
- Text typed into any lab cannot run code outside the sandboxed frame.
- Someone other than the author of a lesson has checked its technical claims.

## Deploying
Vercel: framework preset Other, no build command, output is the root folder. Pushes to the production branch go live. Other branches get previews.
