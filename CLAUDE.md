# Shearline: plan and rules

A free, static cybersecurity course. This file is the plan. Tick off phases here.

## Who it is for
Beginners with some programming (about C++ level) and no security background. Many are students with 1–2 hours a week, so lessons are short and progress is saved. Plain English, short sentences, every term explained the first time. It must work on a phone and on a 4 GB laptop that cannot run virtual machines.

## Hard rules
1. **Every lab is simulated in the browser.** No lab sends traffic to any real system. No backend.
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
Locks and keys. The first page is a working pin-tumbler lock. The owner asked for dark, rich colours and strong animation (December 2026), which replaced the first brass-yellow plan. The ground is near-black garnet. Each module owns a jewel colour, set by `data-m` in `css/site.css`: Linux emerald, Networking sapphire, Web ruby, Crypto amber, Systems amethyst, and so on. Coral red is only for the shear line and for things that are wrong; jade means right. Dark by default, with a light theme. No hacker clichés (black with neon green, falling code, hoods). 

Motion: things open along the shear line (`js/motion.js`), sparks answer a right answer, and the lock opens onto a WebGL tunnel (`js/tunnel.js`). No fade-up on every section. All of it stops for reduced motion.

Body text 16–17 px, lines under 70 characters, 44 px touch targets, visible focus, reduced motion respected.

## Lessons
Idea, worked example, how to spot it, how to fix it, "try this", then 1–3 quiz questions with explanations. 350–700 words. The file format is in `README.md`.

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

## Done means
- An automated browser test solves every lab step with the official solution, and wrong answers are refused.
- Every lesson renders, every quiz has exactly one right answer, and no internal link is broken.
- No console errors, no CSP violations, no sideways scrolling at 360 px, and usable with the keyboard alone.
- Text typed into any lab cannot run code outside the sandboxed frame.
- Someone other than the author of a lesson has checked its technical claims.

## Deploying
Vercel: framework preset Other, no build command, output is the root folder. Pushes to the production branch go live. Other branches get previews.
