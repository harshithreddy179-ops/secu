@@ pro-paths | Choosing a direction | 10
"Cybersecurity" is not one job. It is a town with many workshops. You do not need to choose for life. You need to choose what to practise for the next six months.

## What people do all day

| Role | Most of the day | You may like it if |
|---|---|---|
| Security analyst (SOC) | Looks at alerts, decides what is real, investigates | You like puzzles, calm under pressure, and shifts are fine |
| Penetration tester | Tests systems with permission, then **writes reports** | You like breaking things and explaining them |
| Application security | Works with developers, reviews code and designs | You like programming |
| Cloud security | Rules, identities, automation | You like building systems |
| Detection engineer | Writes the rules that find attackers | You like data and logs |
| Incident responder | Finds out what happened, and ends it | You stay clear when others panic |
| Governance, risk, compliance | Policies, audits, risk decisions | You like language, structure and people |
| Malware analyst | Takes hostile programs apart | You enjoy assembly and patience |

Two things surprise beginners. Most jobs are in **defence**, not attack. And in every role you **write** a lot.

:::worked From lab to job
Which labs here did you enjoy most?

- Packet detective and Log hunt: look at analyst and detection work.
- Request editor, SQL and XSS: application security or testing.
- Stack and Reverse a checker: low-level work and malware analysis.
- Spot the bug: application security.
- The repair steps, more than the attacks: you may be a born defender or engineer.
:::

## The first step in

Few people start as a penetration tester. Many come from IT support, system administration, networks, testing or programming. These are not detours. Someone who has run servers knows where the bodies are buried. If you already have a job in technology, look for the security part of **that** job first.

:::spot Offers to be careful with
"Become an ethical hacker in 30 days." "Guaranteed job." "Pay for this certificate first and we will hire you." Real employers do not ask you for money. Large promises usually pay the person who makes them.
:::

:::fix Decide with evidence
Read 20 job adverts for a role in your city or for remote work. Count which skills come up again and again. Learn the top five. This beats any "roadmap" picture, because it is about the jobs that exist where you are.
:::

:::try
Choose one role from the table. Find five current adverts and make a small list of the skills that appear in at least three of them. Tick those you already have.
:::

```quiz
Q: Which task is part of almost every security job?
- [ ] Writing exploits
- [x] Explaining findings clearly in writing
- [ ] Working at night
> Testers, analysts, engineers and auditors all have to make others understand and act.

Q: You have two years of experience in IT support. What is a sensible view of it?
- [ ] It does not count
- [ ] You must start again from zero
- [x] It is useful ground for an analyst or system security role
> Knowing how real systems and real users behave is worth a great deal.
```

@@ pro-ctf | Capture the flag and practice sites | 10
A [[CTF]] (capture the flag) is a competition with puzzles. Each hides a piece of text, the flag, and you hand it in for points. It is legal, it is friendly, and it is the best way to practise under a little pressure.

## Two forms

- **Jeopardy:** a board of tasks in categories such as web, crypto, forensics, reversing and pwn (memory bugs). Best for beginners.
- **Attack and defence:** each team has a server to protect while it attacks the others. Good for later.

## Where to practise for free

| Site | Good for |
|---|---|
| [PortSwigger Web Security Academy](https://portswigger.net/web-security) | Web security, with a private target for each lab |
| [OverTheWire](https://overthewire.org/wargames/) | The Linux command line. Start with Bandit |
| [picoCTF](https://picoctf.org/) | First CTF tasks, made for students |
| [pwn.college](https://pwn.college/) | Programs, memory and systems |
| [TryHackMe](https://tryhackme.com/) | Guided rooms. Part of it is free |
| [Hack The Box](https://www.hackthebox.com/) | Harder machines. A limited part is free |

Free offers change, so check before you plan around one. Read the rules of each site: attack only the machines they give you, never the site itself or other players.

:::worked An order that works
1. **OverTheWire Bandit**, up to level 15 or so, for Linux.
2. **picoCTF**, the easy tasks, for variety.
3. **PortSwigger**, the apprentice labs, for web security.
4. **One real CTF** on a weekend. Solve one task, and be proud of it.
5. After that, whatever you enjoyed most.
:::

## Write it down

After each solved task, write half a page: what I saw, what I tried, **what did not work**, what worked, what I learned. This is a **write-up**. It fixes the knowledge in your head, and it becomes part of your portfolio. Publish only when the rules allow it. Many sites ask you not to share solutions for current tasks.

:::spot CTFs are not the job
CTF tasks have an answer, and someone put it there. Real systems often have none. CTFs rarely ask you to repair, to explain or to respect a scope. They train your curiosity and your tools. The rest you learn elsewhere.
:::

:::fix When you are stuck in a CTF
Read the task again, every word. The name is often a hint. Say what you know and what you have not tried. Go to another task for half an hour. After the event, read other people's write-ups for the tasks you **almost** solved. That is where you learn the most.
:::

:::try
Create an account on one of the sites above, with a password you use nowhere else. Solve one task this week, and write five lines about it.
:::

```quiz
Q: When do you learn most from someone else's write-up?
- [ ] Before you have tried
- [x] After you have tried hard and got close
- [ ] When the task is far beyond you
> Then you know exactly which step was missing, and it stays with you.

Q: May you attack the website of a practice platform itself?
- [ ] Yes, they teach hacking
- [ ] Yes, if you find a real bug
- [x] No, only the targets it gives you, unless its own disclosure policy says otherwise
> The rule from module 1 holds here too: permission covers what it names.
```

@@ pro-port | Portfolio and certifications | 11
An employer has one question about a beginner: can this person really do it? A certificate says "probably". Showing your work says "look, here".

## What to show

- **Write-ups** of labs and CTF tasks, where publishing is allowed.
- **A home lab,** with a drawing, what you built and what broke.
- **A small tool.** The log counter from module 5 with a good README is a real start.
- **A repair.** Find a beginner-friendly open-source project and improve something.
- **A sample report,** for example on Juice Shop or Chai Cart, with title, steps, impact and repair.

Three good pieces are better than thirty copied ones. Write in your own words, name your sources, and be ready to explain every line. In an interview, someone will ask.

:::worked A project page that works
**Finding password spraying in web logs**
*What:* a Python script of 60 lines that reads a log and reports addresses which fail for many users.
*Why:* a lockout per account misses this.
*Test:* I made logs with 3 attacks and 2 normal busy offices. It found all 3 attacks, and wrongly reported 1 office.
*Limits:* slow attacks from many addresses are not found. Next step: count by time of day.

It is honest about a mistake, and that makes it believable. No statement like "advanced hacker toolkit" could do the same.
:::

## Certifications

They can help to pass the first filter, mostly at larger companies. They do not replace skill.

| Level | Examples | Comment |
|---|---|---|
| Entry | CompTIA Security+, ISC2 CC | Broad basics |
| Practical start | eJPT, PNPT, BTL1 | You do things in a lab |
| Harder and practical | OSCP, Burp Suite Certified Practitioner | Well known for testing roles |
| For experienced people | CISSP | Needs years of work experience |

Prices, content and rules change often. Look at the official page before you pay, and ask about student prices. **Never** take a loan for a certificate that promises a job.

:::spot
Is a certificate worth it for you? Look at the 20 adverts from the first lesson of this module. If it appears in many of them, perhaps. If it appears in two, put the money and the 100 hours into practice.
:::

:::fix Common portfolio mistakes
- Real targets or real people's data in the write-up. Never do this without permission.
- Keys and passwords in the repository. Check before you publish.
- "Expert in Kali Linux". Name what you did, not the tool's name.
- Copied text. It is easy to notice, and it ends the conversation.
:::

:::try
Write the project page for something you have already done in this course. Use the five parts from the example: what, why, test, limits, next step. Half a page is enough.
:::

```quiz
Q: What makes a small project convincing?
- [ ] A dramatic name
- [x] A clear description of how you tested it and where it fails
- [ ] A large number of files
> Anyone can claim that a tool works. Showing its limits proves that you understand it.

Q: You found a bug in a company's site without permission. Should it go in your portfolio?
- [x] No, it shows that you ignore permission
- [ ] Yes, it is the best proof of skill
- [ ] Yes, without the company's name
> Employers give you access to everything they have. Judgement matters more to them than skill.
```

@@ pro-year | A plan for twelve months | 10
This plan is for someone with about 5 hours a week. With 1 to 2 hours, it takes two years or more, and that is completely fine. The order matters more than the speed.

| Months | Focus | Done when you can |
|---|---|---|
| 1–2 | Modules 1 to 4: lab, Linux, networks | Work in a terminal without fear, and read a small capture |
| 3 | Module 5: Python and SQL | Write a 40-line script on your own |
| 4–6 | Module 6, plus PortSwigger's apprentice labs | Explain and repair the main web bugs |
| 7 | Modules 7 and 8 | Read a short program, and say why ECB is bad |
| 8 | Module 9 | Threat-model a feature, and write a detection rule |
| 9 | Module 10 and Chai Cart | Write a report that needs no questions |
| 10–11 | Your direction: deeper practice for one role | Show two portfolio pieces |
| 12 | Applications, a first programme, or a first CTF with a team | Have shown your work to other people |

## Every week

- [ ] One lesson, or a repeat of an old one
- [ ] One hour of hands-on practice
- [ ] Three lines in the security log
- [ ] One question asked, or one answer given to somebody else

:::worked Asha's week, with 5 hours
- **Tuesday, 1 hour:** the lesson on access control, with notes.
- **Thursday, 1 hour:** two steps of the Request editor.
- **Saturday, 2 hours:** three PortSwigger labs on the same subject.
- **Sunday, 1 hour:** a short write-up, and a plan for next week.

One subject for the whole week, seen from four sides. That works better than four subjects.
:::

## Find people

Alone it is hard. Look for a local group: OWASP and null have chapters in many Indian cities, and there are BSides events around the world. A study partner who asks "did you do it?" on Sunday is worth more than any app.

:::spot The warning signs
You collect courses and finish none. You compare yourself with people who have done this for ten years. You study five hours on Sunday and nothing for two weeks. All of this is normal, and all of it is a sign to **make the plan smaller**, not to stop.
:::

:::fix When you fall behind
Do not try to catch up. Take the plan from where you are and move the dates. Do ten minutes today. If two weeks in a row were too much, halve the hours. A plan you follow at half speed beats a perfect one in a drawer.
:::

## Keep up, but not with everything

Things change quickly, and you cannot follow it all. Choose one newsletter or podcast and one hour a week. The basics in this course change slowly, and they are what lets you understand the news.

:::try
Copy the table into your notes and put real dates in the first column. Then put next week's hours in your calendar, as if they were an appointment with a doctor.
:::

```quiz
Q: You missed three weeks. What is the best way back?
- [ ] Do four weeks of work this weekend
- [x] Start again today with a small step, and move the dates
- [ ] Start the whole course from the beginning
> Catching up in one go leads straight to the next break.

Q: Why study one subject from several sides in the same week?
- [ ] It is required for certificates
- [ ] It saves electricity
- [x] Reading, doing and writing about the same thing strengthen each other
> Each one shows you a gap that the others hide.
```

@@ pro-ready | Am I ready? | 8
Nobody ever feels ready. So do not ask your feelings. Ask for evidence. Tick only what you could do **today**, on an empty screen, without looking it up in this course.

## Foundations

- [ ] Find my way around an unknown Linux machine, and say what is listening on it
- [ ] Work out the network and broadcast address for a /26
- [ ] Explain what happens between typing an address and seeing the page
- [ ] Write a script that reads a log and counts something

## Attack and repair

- [ ] Explain SQL injection, XSS and IDOR to a friend, with no notes
- [ ] Repair each of them, and say why the quick fix fails
- [ ] Read 50 lines of unknown code and follow the input to the sink
- [ ] Choose the right way to store a password, and give the reason

## Defend

- [ ] Draw a threat model for one feature in an hour
- [ ] Find a break-in in a log, and write a rule that would catch it
- [ ] Say what I would do in the first hour of an incident

## Work like a professional

- [ ] Read a scope, and say which hosts I may not touch
- [ ] Write a report that someone else could follow without asking me
- [ ] Show two pieces of my own work
- [ ] Say "I do not know, but this is how I would find out"

:::worked What the number means
**Fewer than 7:** go back to the lessons behind the empty boxes. This is a map, not a grade.
**7 to 11:** you have a solid base. Practise on other sites, and build your portfolio.
**12 or more:** start to apply for junior roles, internships or programmes. The rest you will learn there.

These limits are our own rule of thumb, not an official standard. Nobody hires by this list. Its use is to show you what to do next.
:::

:::spot A trap
If you ticked everything in ten minutes, choose three boxes at random and really do them now, with a clock running. Most people untick one.
:::

:::fix From empty box to ticked box
Take **one** empty box. Find its lesson with the search (press `/`). Do the lab. Then explain it to someone, or to an empty chair. Tick the box next week, not today.
:::

## The last honest word

A website cannot make you a professional. This one has given you a base, a way of thinking and some practice in safe surroundings. What comes next needs real systems, real colleagues and time. You will be a beginner again on your first day at work, and so was everybody else in the room.

Take the rule from the first module with you: **permission first**. Everything else can be learned.

:::try
Write a short letter to yourself, to be opened in six months: what can I do today, what do I want to be able to do by then, and what is the one next step? Put the date in your calendar.
:::

```quiz
Q: What is the best use of this list?
- [ ] As a certificate for employers
- [x] As a way to choose what to practise next
- [ ] As a test you must pass once
> The empty boxes are the useful ones.
```
