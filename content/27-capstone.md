@@ cap-method | Putting it all together: a methodology | 15
You now have a large toolbox: Linux and networking, web and crypto attacks, binaries, Active Directory, cloud, detection, and the rest. Skills are not the same as competence. This final module is about the discipline that turns scattered techniques into a repeatable method, and about doing it legally, which comes first, always.

## The engagement loop

Real work, whether a penetration test or a bug-bounty hunt, follows the same loop. The techniques from every earlier module slot into it:

```text one engagement, start to finish
0. SCOPE & RULES   agree what you may test, and in writing. The law first.
1. RECON           map the target within scope (hosts, endpoints, versions)
2. MAP SURFACE     where does untrusted input enter? where are the boundaries?
3. FIND            apply the techniques: injection, access control, SSRF, crypto...
4. EXPLOIT & CHAIN prove impact; chain small bugs into a big one
5. ASSESS IMPACT   what could a real attacker actually do? (CVSS, business risk)
6. REPAIR          every finding comes with how to fix it
7. REPORT          clear, reproducible, actionable write-up
```

The single most important step is 0. Nothing in this course is legal to run against a system you do not own or have **written** permission to test. Scope is not a formality; it is the line between a security professional and a criminal, and the bounty module repeats why.

## Chaining is the craft

Beginners find one bug and stop. The skill this course has been building is **chaining**: a low-severity information leak plus a weak access check becomes account takeover; an SSRF plus a trusting metadata service becomes a cloud breach; a Kerberoastable account plus a shared workstation becomes Domain Admin. Impact comes from the chain, and finding chains is why breadth matters: the leak is a web skill, the pivot is a cloud skill, the escalation is a Windows skill.

## Think like both teams

Finally, hold both views at once. For every bug you find as the red team, ask the blue-team questions from module 20: what would this look like in the logs, and what one change would have stopped it? A finding that includes its detection and its fix is worth far more than one that only shows the break.

:::fix
- Always start with scope and written authorisation; without them, do not test.
- Work the loop in order; recon and surface-mapping before exploitation save enormous time.
- Chase chains, not single bugs; impact lives in the combination.
- Deliver every finding with its impact, its detection, and its fix, not just the exploit.
:::

:::weak
The two failure modes are opposite and equally bad: testing outside scope (which is illegal, however good the intent) and stopping at the first low-severity bug (which misses the chain that is the real risk). Discipline on both ends is what separates a professional from a dabbler.
:::

```quiz
Q: What is step zero of any engagement?
- [ ] Run a scanner
- [x] Agree the scope and get written authorisation; the law comes first
- [ ] Find a bug
- [ ] Write the report
> Scope is the line between a professional and a criminal.

Q: Why does breadth across modules matter for impact?
- [ ] It does not
- [x] Real impact comes from chaining bugs across domains (web leak, cloud pivot, Windows escalation)
- [ ] Only one skill is ever needed
- [ ] Breadth is for exams
> The chain is the craft.

Q: What should accompany every finding?
- [ ] Just the exploit
- [x] Its impact, its detection, and its fix
- [ ] A screenshot only
- [ ] Nothing
> A finding with its detection and fix is worth far more.

Q: Why map the attack surface before exploiting?
- [ ] To look busy
- [x] Knowing where untrusted input enters and where the boundaries are directs the search and saves time
- [ ] It is not needed
- [ ] To avoid writing a report
> Recon and mapping precede exploitation.

Q: What are the two opposite failure modes?
- [ ] Testing too fast and too slow
- [x] Testing outside scope (illegal) and stopping at the first low-severity bug (missing the chain)
- [ ] Using Linux and Windows
- [ ] Reading and writing
> Discipline on both ends marks the professional.
```

:::challenge
Take any target you are allowed to test (your own app, or a practice range) and run the loop on paper: write its scope, list what you would recon, name three techniques you would try and why, and sketch one chain two of them could form. Do not test anything you lack written permission for.
:::

:::sources Prerequisites and sources
Prerequisites: [The OWASP Top 10 as a method](#l-web-top10), [How programmes and scope work](#l-bounty-how). About 85 minutes. Sources: the Penetration Testing Execution Standard (PTES) and the OWASP Testing Guide, as methodology references.
:::

@@ cap-capstone | The capstones | 14
Reading about attacks is not the same as carrying them out end to end. These capstones ask you to combine several modules' skills into one chain, on the course's own labs and on ranges you own. Each is a small version of a real engagement: find, chain, prove impact, then repair.

## Three chains to complete

The labs across this course were built so their skills connect. Put them together:

```text capstone chains (all on simulated or owned targets)
A. Web to cloud:   SSRF in an app  ->  reach the metadata service  ->  steal the
   role's credentials  ->  show what it could reach  ->  repair (allow-list +
   IMDSv2 + least privilege).           labs: web-server, cloud
B. Break in to break out: SQL injection or an auth flaw  ->  a foothold  ->
   privilege escalation  ->  persistence  ->  repair each step.
   labs: sqli, request, stack, reverse
C. Attack to defend: run one of the above, then switch seats: find it in the
   logs, write the detection, and run the incident response.   labs: siem, triage
```

Each uses several modules at once, which is the point: a capstone is where "I learned SSRF" and "I learned cloud IAM" become "I turned a preview feature into a cloud breach and then closed it."

## The repair is still the finish

Every chain ends the same way it has all course: you are not done when you break in, you are done when you have written the fix for each link and shown it works. A capstone you cannot repair is a capstone you did not understand.

{{lab:capstone}}

```quiz
Q: What makes something a capstone rather than a single lab?
- [ ] It is longer
- [x] It combines skills from several modules into one chain
- [ ] It has no fix step
- [ ] It is easier
> Find, chain, prove impact, repair.

Q: In capstone A, what does the SSRF chain into?
- [ ] A password reset
- [x] The cloud metadata service, to steal the role's credentials
- [ ] A browser bug
- [ ] Nothing
> Web skill plus cloud skill equals a cloud breach.

Q: What does the "attack to defend" capstone add?
- [ ] More exploitation only
- [x] Switching seats: detecting your own attack in the logs and running the response
- [ ] A new password
- [ ] Nothing
> Hold both the red and blue views.

Q: When is a capstone finished?
- [ ] When you break in
- [x] When you have written and shown the fix for each link in the chain
- [ ] When you find one bug
- [ ] When you write a tweet
> The repair is the finish, as all course.

Q: Why were the labs built to connect?
- [ ] By accident
- [x] So their skills chain, mirroring how real impact is built from several bugs
- [ ] To fill space
- [ ] They do not connect
> Breadth exists to enable chains.
```

:::challenge
Complete capstone A end to end on the labs: chain the SSRF to the metadata service, state exactly what the stolen role could reach, then apply the three fixes and show the same chain now yields nothing. Write it up as if reporting it: steps, impact, fix. Then do the blue-team half: what log line would have caught you?
:::

:::sources Prerequisites and sources
Prerequisites: [The server as a weapon](#l-web-ssrf), [Cloud IAM and the metadata service](#l-cloud-metadata), [Logs, SIEM and detection as code](#l-blue-siem). About 85 minutes. Sources: the labs in this course, and practice ranges you own or are authorised to use.
:::

@@ cap-bounty | The bug-bounty track | 15
Bug bounties are where many people turn this course into real experience and sometimes income: companies invite you to find bugs in their systems, within rules, and pay for valid reports. Module 10 introduced them and the Chai Cart lab let you practise. This lesson is the expert version: how to work a programme well and stay firmly on the right side of the law.

## Scope and the law, again

A programme's scope page is your permission, and only for what it lists. Testing anything outside scope, a domain they did not list, a third party's system, is not covered by their invitation and can be a crime, exactly as the Chai Cart lab charged you for touching `pay.chaicart.example`. Read the scope, the rules and the safe-harbour statement before you send a single request, and stop the moment you have proof; do not read more records than you need to demonstrate the bug.

## Working a programme

```text from scope to payout
RECON in scope   -> enumerate only listed assets; note versions and endpoints
PICK TARGETS     -> where is untrusted input? where is money or private data?
TEST carefully   -> one request at a time; never damage data or availability
TRIAGE your find -> is it real? what is the actual impact? (not theoretical)
WRITE the report -> see below; this decides whether you are paid
```

The bugs that pay are the ones with real impact: access control and IDOR (reading or changing other users' data), authentication flaws, SSRF, injection, business-logic errors. Scanners find missing headers; people find broken logic. Duplicate and low-impact reports are the common disappointment, so aim for demonstrated impact, not a long list of trivia.

## The report is the product

You are paid for the report, not the bug. A good one lets a stranger reproduce and fix the issue without a conversation: a clear title, numbered steps with the exact requests, the concrete impact ("an attacker reads any user's order"), evidence, a severity (CVSS, as in module 10), and a suggested fix. Be precise, be calm, and never exaggerate; inflated severity burns trust. Then follow the programme's disclosure rules: give them time to fix before any public write-up, and only publish what they allow.

:::fix
- Treat the scope page as the exact limit of your permission; never test outside it, and stop at proof.
- Hunt for impact (access control, auth, SSRF, injection, logic), not scanner trivia.
- Write reports a stranger can reproduce and fix: steps, impact, evidence, severity, fix.
- Follow responsible disclosure: let them fix before you publish, and only publish what is permitted.
:::

:::weak
The two ways people ruin a promising start: going out of scope ("I'll just check this one related domain") which is illegal and gets you banned or prosecuted, and padding reports with low-impact noise, which trains programmes to ignore you. Narrow, in-scope, high-impact, well-written: that is the whole game.
:::

```quiz
Q: What is a bug-bounty scope page?
- [ ] A marketing page
- [x] Your permission, and only for the assets and tests it lists
- [ ] A list of payouts only
- [ ] Optional reading
> Testing outside it can be a crime.

Q: Which bugs tend to pay?
- [ ] Missing security headers
- [x] Real-impact bugs: access control/IDOR, auth flaws, SSRF, injection, business logic
- [ ] Spelling mistakes
- [ ] Slow pages
> Scanners find trivia; people find broken logic.

Q: What are you actually paid for?
- [ ] Finding the bug
- [x] The report: a clear, reproducible, actionable write-up with impact and severity
- [ ] The number of requests
- [ ] A screenshot
> A stranger should be able to reproduce and fix it.

Q: When should you stop testing a bug you found?
- [ ] After reading every record
- [x] As soon as you have proof; do not access more data than needed to demonstrate it
- [ ] Never
- [ ] After telling others
> Minimise impact; read one record, not all of them.

Q: What is responsible disclosure?
- [ ] Publishing immediately
- [x] Giving the programme time to fix before any public write-up, and publishing only what is permitted
- [ ] Never telling anyone
- [ ] Selling the bug
> Follow the programme's rules.
```

:::challenge
On the Chai Cart bounty in this course, work one bug end to end as if it were real: find it in scope, stop at proof, and write the report to the standard above (title, steps, impact, severity, fix). Then read a real programme's public scope and safe-harbour page and note one rule you would have to follow that the lab does not enforce.
:::

:::sources Prerequisites and sources
Prerequisites: [How programmes and scope work](#l-bounty-how), [Writing a report that works](#l-bounty-report), [Severity and CVSS](#l-bounty-cvss). About 85 minutes. Sources: the public programme policies on the major bounty platforms, and disclosure.com / the CERT guide to coordinated disclosure. Always read the specific programme's rules.
:::

@@ cap-ready | Where to go from here | 12
You have come from "what is security" to kernel chains, AI agents and the landmark CVEs. That is real breadth. This last lesson is an honest word about what it means, and what to do next.

## What this course did, and did not, do

It gave you the map: how a large range of attacks work, how to repair them, how to detect them, and how to write about them. That is genuinely a solid, broad foundation, further than most people ever get. What it did not do, because no course can, is make you an expert. Expertise is depth, and depth comes from doing: hundreds of hours on real targets, projects of your own, and bugs you find the hard way. A website that teaches you is a start, not a certificate of mastery, and this one has been honest about that from the first page.

## The plan

The practical next steps are already in this course:

- **Practise constantly.** The labs here, the Chai Cart bounty, and the external ranges in the Tools page. Capture the flag competitions build exactly the chaining skill module 27 is about.
- **Go deep on one thing.** Breadth got you here; pick the specialism that gripped you, web, binary, cloud, detection, and go deep. Module 12 is a twelve-month plan for exactly this.
- **Build and show.** Write up what you learn; a public portfolio of clear write-ups is worth more than any single certificate, and teaching something proves you understand it.

## The rule that outlasts every technique

Everything you have learned is dual-use, and the line never moves: only ever test systems you own or have written permission to test. The law (module 1 covered yours) does not care about good intentions; a brilliant finding on a system you were not authorised to touch is a crime, not a credential. The professionals who last are the ones who are trusted, and trust is built on staying inside that line, every time.

:::fix
- Keep practising on labs, ranges and in-scope bounties; depth comes only from doing.
- Specialise: go deep on the area that interested you most, using the module 12 plan.
- Build a public portfolio of clear write-ups; it beats collecting certificates.
- Never test without ownership or written permission; trust is the professional's real asset.
:::

:::weak
The trap at the end of a broad course is believing breadth is mastery, and reaching for real targets you are not authorised to test. Resist both: stay humble about the depth still ahead, and stay rigidly inside scope. The careers that end early almost always end on the wrong side of that second line.
:::

```quiz
Q: What did this course give you?
- [ ] Guaranteed expertise
- [x] A broad foundation: how attacks work, how to repair, detect and report them
- [ ] A job
- [ ] Nothing
> Breadth and a start, not mastery.

Q: Where does real expertise come from?
- [ ] Reading alone
- [x] Depth through doing: many hours on real and practice targets, and your own projects
- [ ] A certificate
- [ ] One course
> Pick a specialism and go deep.

Q: What is worth more than collecting certificates?
- [ ] Nothing
- [x] A public portfolio of clear write-ups that show you can do and explain the work
- [ ] A long CV
- [ ] More courses
> Teaching something proves you understand it.

Q: What is the rule that outlasts every technique?
- [ ] Use the newest tools
- [x] Only ever test systems you own or have written permission to test
- [ ] Always use Linux
- [ ] Publish everything
> Good intentions are not authorisation.

Q: What are the two end-of-course traps?
- [ ] Practising and specialising
- [x] Mistaking breadth for mastery, and reaching for targets you are not authorised to test
- [ ] Writing and teaching
- [ ] Using labs
> Stay humble, and stay in scope.
```

:::challenge
Write your own next-twelve-months plan in half a page: the one specialism you will go deep on, the three practice sources you will use, the first write-up you will publish, and one sentence committing to the scope rule. Keep it where you will see it.
:::

:::sources Prerequisites and sources
Prerequisites: [Law and ethics](#l-start-law), [A plan for twelve months](#l-pro-year), [Am I ready?](#l-pro-ready). About 70 minutes. Sources: the practice platforms listed in the Tools page, and your own local laws (module 1). The field moves; keep reading primary sources.
:::
