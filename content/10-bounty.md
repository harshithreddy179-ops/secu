@@ bounty-how | How programmes and scope work | 12
In a [[bug bounty]] programme, a company invites people to look for weaknesses and pays for useful reports. A [[vulnerability disclosure policy]] (VDP) gives the same invitation without money. Both give you something precious: **permission, in writing.**

:::law The rules once more
The invitation covers only what it lists. Outside the scope, the same action can be an offence. In India, the IT Act applies as before: section 43 covers access without permission, and section 66 sets the punishment. A company that has **no** policy has given you **no** permission, however kind you plan to be.
:::

## Read the policy like a contract

| Part | Look for |
|---|---|
| In scope | Exact names. `*.shop.example` covers subdomains. `shop.example` alone may not |
| Out of scope | Hosts of other companies, test systems, some kinds of bug |
| Forbidden methods | Often: denial of service, mass scanning, social engineering, physical access |
| Data | Stop when you see other people's data. Do not download it |
| Safe harbour | A promise not to take legal action if you follow the rules |
| Disclosure | Whether and when you may publish |

Out of scope wins. If a host appears in both lists, leave it alone and ask.

:::worked Is this allowed?
Scope: `*.chai.example`. Out of scope: `pay.chai.example`, and "any third-party service". No automated scanning above 5 requests a second.

- `api.chai.example`: **yes**.
- `pay.chai.example`: **no**. It is named.
- `chai-help.supportdesk.example`: **no**. It belongs to another company, even with Chai's logo on it.
- `chai.example`: **ask**. The star may or may not include the bare name.
- Trying 10,000 passwords on `api`: **no**. It breaks the limit, and it probably locks real customers out.
:::

## What to expect

Be honest with yourself about money. Many people look at the same targets. Beginners often go weeks without a valid report, and many good reports turn out to be **duplicates**, already sent by someone else. Treat bounties as practice with a chance of pay, not as a salary.

Programmes without payment are often a better start. Fewer people compete there, and you learn the same things.

:::spot A bad programme
No clear scope, no answer for months, rules that change after you report, or demands that you sign away your rights before you may speak. Look at how fast a programme answers before you give it your weekends.
:::

:::fix Your own checklist
Before the first request: save a copy of the policy with today's date. Write the scope at the top of your notes. Make test accounts with the address the programme asks for. Set your tools to the scope, so that they **cannot** wander off.
:::

:::try
Read the public policies of two real programmes. For each, find one host or method that is **not** allowed. Read only. Do not test yet.
:::

```quiz
Q: The scope lists *.shop.example. You find a serious bug on a payment page run by another company for the shop. What do you do?
- [ ] Test it, because customers of the shop use it
- [x] Do not test it, and check whether that company has its own policy
- [ ] Test it at night
> The shop cannot give permission for somebody else's system.

Q: A small company has no disclosure policy. May you test its site to help it?
- [ ] Yes, if you tell them afterwards
- [ ] Yes, if you change nothing
- [x] No, you have no permission
> Good intentions are not permission. You may ask first, or pick a company that invites you.
```

@@ bounty-recon | Recon within scope | 11
[[Reconnaissance]], or recon, means finding out what is there before you test. A forgotten test server from 2019 is often weaker than the main site that everybody looks at.

:::law
Recon also has limits. Check each host that you find against the scope **before** you send it a single request. A tool that follows links does not know the law.
:::

## Passive and active

**Passive** recon uses what is already public, and does not touch the target. **Active** recon sends requests to it.

| Passive | Active |
|---|---|
| Certificate logs, which list names that got a certificate | Resolving names, opening pages |
| Search engines | Port scans, **if** the policy allows them |
| The company's public code and documents | Guessing folders and file names |
| Old pages in the Wayback Machine | Calling the API |

Start passive. It is quiet, and it keeps you away from systems that you should not touch.

:::worked From one name to a short list
Scope: `*.chai.example`.

1. Certificate logs show `www`, `api`, `pay`, `old-admin` and `status`.
2. Compare with the policy: `pay` is out. **Cross it out in your notes now.**
3. `status` points to another company's service. Out.
4. Open `www`, `api` and `old-admin` by hand, in a browser, with the proxy on.
5. `old-admin` shows a login page with a copyright date of 2019. Interesting.
6. The JavaScript on `www` mentions `/api/v1/export`. The current app uses `v2`. Also interesting.

Three hosts and two leads. That is better than a list of 4,000 addresses that you never look at.
:::

## Understand it before you break it

The people who find good bugs are often simply the ones who **used** the product the most. Sign up. Buy something small, if that is allowed. Read the help pages. Make a table: which roles exist, what each may do, and where money or private data moves.

:::spot Good places to look
- New features. New code has new bugs.
- Things behind a paywall or a long sign-up, because fewer people go there.
- Import, export, invitations, sharing, refunds. Anything with several steps.
- Differences: the website checks something, and the mobile API does not.
:::

:::fix Tools on a leash
- Set the scope in your proxy, so that other hosts are ignored.
- Limit the speed. If the policy names no limit, stay at a few requests a second.
- Put your bounty name in a header, if the programme asks for it.
- Keep a log of what you sent and when. If the site has trouble that day, you can show that it was not you.
:::

:::try
Take the map of an app you know. Write down its roles and its three most valuable actions. For each action, write "what if I am not allowed to?" and "what if I do it twice?".
:::

```quiz
Q: Your tool finds 60 new subdomains. What is next?
- [ ] Scan all of them quickly
- [x] Compare each with the scope before you send anything
- [ ] Report the list as a finding
> Some may belong to other companies or be excluded. And a list of names is not a vulnerability.

Q: Which of these is passive recon?
- [ ] Guessing file names on the server
- [ ] Scanning ports slowly
- [x] Searching public certificate logs
> You ask a public database, and the target never sees a request.
```

@@ bounty-cvss | Severity and CVSS | 12
You found something. How bad is it? If everyone calls their own bug critical, the word means nothing. [[CVSS]] is a shared way to turn the answer into a number from 0 to 10.

## The eight questions of version 3.1

**How hard is it to use?**

| Metric | Question | Values, worst first |
|---|---|---|
| AV | From where? | Network, Adjacent, Local, Physical |
| AC | Does it need special conditions? | Low, High |
| PR | Do I need an account? | None, Low, High |
| UI | Must a victim do something? | None, Required |

**What happens?**

| Metric | Question | Values, worst first |
|---|---|---|
| S | Does it reach beyond the broken part? | Changed, Unchanged |
| C, I, A | How much secrecy, integrity, availability is lost? | High, Low, None |

The result has a name: 0.1–3.9 low, 4.0–6.9 medium, 7.0–8.9 high, 9.0–10 critical.

Version 4.0 came out in 2023 and is in use too. Many programmes still ask for 3.1, so this course uses that one. Look at what your programme wants.

:::worked Reading other people's orders
Any customer can open any order by changing the number, and sees name, address and phone.

- **AV: Network.** It is on the internet.
- **AC: Low.** You change a number.
- **PR: Low.** You need a normal account.
- **UI: None.** The victim does nothing.
- **S: Unchanged.**
- **C: High.** All customers' private data.
- **I: None**, **A: None.** You can only read.

```text
CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N   ->  6.5 Medium
```

Many people expect "critical" here. The number says medium, because nothing can be changed or stopped. The company may still treat it as urgent, and that is fine. **CVSS measures the bug, not the business.**
:::

:::spot Scores that are too high
- PR: None, although you were logged in.
- C: High for one harmless piece of data.
- Everything on High "because an attacker could then…". Score what you have **shown**, and describe the rest in words.
- Scope: Changed, only because it raises the number.
:::

:::fix
Score honestly, and give one sentence of reason for each choice that could be argued. Then describe the **impact** in plain words: who is hurt, how many, and what they lose. That paragraph persuades more than the number. People who triage reports remember who exaggerates.
:::

:::try
Open the CVSS calculator in [Tools](#tools). Score this: a comment field with stored XSS that needs a normal account, and runs when another user opens the page. Then change UI from Required to None, and watch what happens.
:::

```quiz
Q: A bug needs a normal customer account. Which value does PR get?
- [ ] None
- [x] Low
- [ ] High
> Low means ordinary user rights. High means admin or similar.

Q: Your bug scores 6.5, but it exposes medical records. How do you handle this?
- [ ] Change the metrics until it says 9
- [ ] Leave out the score
- [x] Keep the honest score, and explain the impact in words
> The score follows its rules. The text is the place for what it means to people.
```

@@ bounty-report | Writing a report that works | 13
Your report is the product. A brilliant bug with a confusing report gets closed. A modest bug with a clear report gets fixed and remembered. The reader is busy, has 40 reports open, and does not know you.

## The parts

1. **Title:** what, where, result. One line.
2. **Summary:** two or three sentences.
3. **Steps:** numbered, exact, starting from nothing.
4. **Proof:** the request and the response, or a screenshot. With private data covered.
5. **Impact:** what a real attacker gains, and who is hurt.
6. **Severity:** the score, with your reasons.
7. **Repair:** a suggestion, not an order.

:::worked Two titles, one bug
**Weak:** `IDOR vulnerability found!!! CRITICAL`

**Strong:** `Any customer can read other customers' orders by changing the id in /api/orders/{id}`

The second one tells the reader what to open, whom to call and how worried to be, before they read another word.

And the steps:

```text
1. Create two customer accounts, A and B.
2. As B, place an order. Note its number, for example 1057.
3. Log in as A.
4. Send: GET /api/orders/1057 with A's session cookie.
5. The response is 200 and contains B's name, address and phone.
Expected: 403 or 404.
```

Both accounts belong to you, so no real customer was touched. Say so in the report.
:::

## Impact, not drama

"This is very dangerous and hackers could destroy the company" says nothing. "A customer with a free account can read the name, address and phone number of every customer, by counting up from 1" says everything.

:::spot Why reports get closed
- Output pasted from a scanner, with no proof that it matters.
- Steps that only work on your computer, because you left out that you were logged in as an admin.
- Missing headers or a version number, with no real effect shown.
- Out of scope, or a duplicate.
- Text written by an AI that nobody checked, describing a bug that does not exist. Programmes see many of these, and some ban for it.
:::

:::fix Before you press send
- Follow your own steps in a fresh browser profile. **Every one of them.**
- Ask: could a tired person do this without asking me anything?
- Cover private data. Attach only what is needed.
- One bug, one report.
- Then be patient and polite. If the answer is "not a risk", ask once, with a new argument or a better demonstration. If the answer stays no, let it go.

**Never** publish or threaten to publish in order to get paid. And do not test further while you wait, unless they ask you to.
:::

:::try
Take the order bug above and write the impact paragraph yourself, in three sentences. Then try [Chai Cart](#bounty), where your report is graded on a rubric you can read in advance.
:::

```quiz
Q: Which title is best?
- [ ] XSS on your website
- [x] Stored XSS in product reviews runs script for every visitor of the product page
- [ ] URGENT security problem, please read
> It names the type, the place and who is affected.

Q: You can prove an order bug with a stranger's order or with your own second account. Which do you use?
- [x] My own second account
- [ ] The stranger's order, because it is more convincing
- [ ] Both, to be sure
> The proof is just as strong, and nobody's private data is touched.
```

@@ bounty-play | Your playbook | 10
People who find bugs regularly are rarely geniuses. They have a routine, and they come back tomorrow. Here is one to start with. Change it as you learn.

## A session of two hours

1. **10 minutes. Rules.** Read the scope again. Yes, again. It may have changed.
2. **20 minutes. Use it.** Click through one feature like a customer, with the proxy recording.
3. **15 minutes. Map it.** Write down roles, steps, and every id, price, role and address that you see in requests.
4. **60 minutes. Ask questions.** Take **one** feature and go through the list below.
5. **15 minutes. Write.** What did I test? What was strange? What is next?

## Questions for every feature

- **Whose?** Swap ids between my two accounts.
- **Who?** Repeat an admin's request as a normal user, and once with no login at all.
- **What if?** Negative, zero, huge, empty, a list in place of a number.
- **Again?** Send it twice. Skip a step. Go backwards.
- **Where does it show up?** A name with `<b>` in it: on the page, in the email, in the PDF, in the admin's view.
- **What else came back?** Read the full response, not only the page.
- **Where does it go?** Any address that the server fetches for me.

:::worked Go deep, not wide
Two people have ten hours each. One runs a scanner over 300 hosts. The other spends all ten on "share a document with a colleague".

The second learns that a share link still works after the share was removed. No scanner knows what "removed" should mean. That is a real finding, and it came from understanding the feature.
:::

:::spot When to stop
- You see real people's data. **Stop, note it, report it.**
- The site becomes slow or shows errors after your tests. Stop, and tell them.
- You are tired and start to guess. Most rule-breaking happens late at night.
- Three evenings with no idea left. Change the feature, or the programme.
:::

:::fix Learn from "no"
Keep a table: date, programme, bug, result, lesson. Read public reports on bug types you know, and ask: at which step would I have missed it? A duplicate is good news in disguise. You found a real bug, only later than someone else.
:::

## Look after yourself

It is easy to spend every evening on this and feel like a failure. Set your hours. Do not count on the money. Pay tax on it when it comes. Talk with other people who do this.

:::try
Now do the whole thing once. Chai Cart is a pretend shop with a policy, six bugs, a host you must not touch, and a report form that is graded. Read the scope first.
:::

{{lab:bounty}}

```quiz
Q: During a test you suddenly see real customers' records. What do you do?
- [ ] Download a few hundred as proof
- [ ] Look for more, so that the report is stronger
- [x] Stop, save as little as possible, and report at once
> One covered-up example is enough. Collecting more turns a finding into a data breach.

Q: Which plan is more likely to teach a beginner something?
- [ ] Run a scanner on as many sites as possible
- [x] Study one feature of one app in depth
- [ ] Send the same report to ten programmes
> Depth builds understanding, and understanding finds the bugs that scanners miss.
```
