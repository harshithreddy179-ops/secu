@@ start-what | What security is | 10
Security is the work of making sure a system does what it should, even when someone wants it to do something else. That last part is what makes it different. A bridge has to survive wind. A website has to survive people who read its code looking for a way in.

## Three things worth protecting

Most security goals fit into three words, often shortened to [[CIA]].

- **Confidentiality.** Only the right people can read it. Your medical record stays between you and your doctor.
- **Integrity.** Only the right people can change it. Your bank balance goes up when you are paid, not when a stranger edits a number.
- **Availability.** It works when you need it. A hospital system that is down can hurt people, even if nothing was stolen.

When you hear about an incident, ask which of the three was broken. Often it is more than one.

## Four words people mix up

| Word | Meaning | With a house |
|---|---|---|
| Asset | Something worth protecting | Your laptop on the desk |
| Threat | Someone or something that could cause harm | A thief on the street |
| Vulnerability | A weakness | A window that does not lock |
| Risk | How likely harm is, and how bad it would be | High on the ground floor, low on the tenth |

A [[vulnerability]] with no threat and no asset behind it is only a curiosity. This is why a good report always explains what someone could *do* with a bug.

:::worked A shop that trusts the browser
A shop sends the price of an item to your browser, and your browser sends it back when you buy. You change 540 to 1 before it goes back.

- **Asset:** the shop's money.
- **Threat:** any customer who knows how to edit a request.
- **Vulnerability:** the server believes a price it received from outside.
- **Broken goal:** integrity.
:::

:::spot
Look for **trust**. Every system trusts something: a password, a network, a file, a library. Ask three questions. What does this part believe without checking? Who can influence that? What happens if it is wrong?

You will use those questions in every module of this course.
:::

:::fix
No single wall is enough, so defenders use several layers. This is called [[defence in depth]]. The shop above should look the price up on its server, log strange orders, and check payments before sending goods. If one layer fails, another one catches it.

The other habit is [[least privilege]]: give each person and program only the access it needs. A stolen key then opens one door, not the whole building.
:::

:::try
Pick one app you used today. Write down one asset it holds, one person who would want it, and one thing the app has to trust. Three lines are enough. You have just started a [[threat model]].
:::

```quiz
Q: A company's website is flooded with traffic and nobody can load it. No data was read or changed. Which goal was broken?
- [ ] Confidentiality
- [ ] Integrity
- [x] Availability
> Nothing leaked and nothing was altered, but the site could not be used. That is availability.

Q: Which of these is a vulnerability?
- [ ] A criminal group that attacks hospitals
- [x] A login page that allows unlimited password guesses
- [ ] The customer database
> The group is a threat and the database is an asset. The missing limit is the weakness.
```

@@ start-law | Law and ethics | 12
The same request can be a day's paid work or a crime. The difference is permission. Learn this before you learn a single attack, because "I was only testing" is not a defence.

## The one rule

**Only test systems you own, or that you have clear written permission to test.** Permission has to come from someone who has the right to give it. It must say which systems, which methods and which dates. This is the [[scope]].

That includes your school, your employer, your friend's router and a small shop with an obvious bug. Seeing an open door does not allow you to walk in.

:::law India
The Information Technology Act, 2000 covers this directly. **Section 43** lists acts done without the permission of the owner, such as accessing a computer, copying data or causing damage. **Section 66** makes those acts a criminal offence when done dishonestly or fraudulently, with prison, a fine or both.

CERT-In, the national response team, accepts reports of weaknesses and helps to coordinate fixes. Reporting to CERT-In **does not exempt you** from the law. NCIIPC runs a separate programme for critical infrastructure, such as power and banking.
:::

Most countries have a similar law. Examples are the Computer Misuse Act 1990 in the United Kingdom and the Computer Fraud and Abuse Act in the United States. If your target, its server and you are in different countries, more than one law can apply. This lesson is a guide, not legal advice.

## Where you are allowed to practise

- Every lab on this site. They run inside your own browser.
- Virtual machines and containers on your own computer. Module 2 shows you how.
- Sites built for practice, such as the ones on the [Tools](#tools) page, within their rules.
- Companies with a [[bug bounty]] or disclosure programme, inside the published scope. Module 10 covers this.

:::worked You find a bug by accident
You are paying a bill. The address ends in `?bill=1041`. You mistype it as `1042` and see a stranger's bill.

1. **Stop.** Do not try 1043 to make sure. One accident is easy to explain. A series is not.
2. **Do not keep or share the data.** Do not post a screenshot.
3. **Write down** what happened, with the time.
4. **Look for a way to report it**: a `/.well-known/security.txt` file, a disclosure page, or a support address.
5. **Report it plainly.** Say what you saw and how. Do not ask for money or set threats. That can turn a helpful message into something that looks like extortion.
:::

## Ethics go further than the law

Some things are legal and still wrong. Do not read more private data than you need to prove a point. Do not publish a working attack before people have had a fair chance to fix it. Do not use skills to frighten someone. You will be trusted with things that others cannot see, and that trust is most of the job.

:::try
Find the disclosure policy of a company you know. Search its name with "vulnerability disclosure" or "security.txt". Read which systems are in scope and which are not. Do not test anything. Only read.
:::

```quiz
Q: Your friend asks you to test their company's website. They work there as a designer. Can you start?
- [ ] Yes, an employee gave permission
- [ ] Yes, as long as you break nothing
- [x] No, you need written permission from someone with the authority to give it
> A designer usually cannot allow this. Ask for written permission that names the systems and dates, from the person responsible for them.

Q: In India, does reporting a bug to CERT-In protect you if you broke in to find it?
- [x] No, the law still applies to how you found it
- [ ] Yes, reporters are exempt
- [ ] Yes, if you report within 24 hours
> The policy helps to coordinate fixes. It does not remove liability under the IT Act.
```

@@ start-learn | How to learn this | 9
Security feels endless because it touches everything. You do not need everything. You need the basics in the right order, and then a lot of practice. This course gives you the order.

## How the course fits together

Modules 2 to 5 are the ground: a safe lab, Linux, networks and a little code. Skipping them is tempting, and it is the most common reason people get stuck later. Modules 6 to 8 are about how things break. Modules 9 and 10 are about defending and reporting. Modules 11 and 12 are practice and what comes next.

Each lesson has the same parts: an idea, a worked example, how to spot the problem, how to fix it, something to try, and a short check. When you finish a lesson, the key on your [progress page](#progress) is cut a little deeper.

## Pick a pace you can keep

| Pace | Hours a week | What it looks like |
|---|---|---|
| Light | 1 to 2 | Two lessons, or one lab |
| Steady | 4 to 6 | A few lessons, one lab, and notes |
| Intense | 10 or more | A lesson a day, labs, and practice on other sites |

All three work. A light pace that you keep for a year beats an intense one that you drop in three weeks.

:::worked One good hour
- **10 minutes:** close your notes and write what you remember from last time.
- **25 minutes:** read one lesson and type out its commands yourself.
- **20 minutes:** do a lab step without opening the hints.
- **5 minutes:** write three lines: what I did, what confused me, what I will try next.
:::

:::spot When you are only watching
Reading and watching feel like learning, and often are not. Ask yourself: could I do this with an empty screen in front of me? If you copied a command and cannot say what each part does, go back one step. It takes a minute now and saves an hour later.
:::

:::fix When you are stuck
Being stuck is most of this job, so practise doing it well.

1. Read the error message slowly. It usually names the problem.
2. Say out loud what you expected and what happened.
3. Make the problem smaller. Remove parts until it works, then add them back.
4. Set a timer for 20 minutes. When it rings, take one hint.
5. After you solve it, write down what you missed.
:::

## Keep notes from the first day

Use any tool you like. For each topic write what it is, the command, one example and one mistake you made. In six months these notes will be worth more than any book, and they become the start of your portfolio.

## An honest word

This site will not make you a professional by itself. Nothing you only read will. It can take you to a solid junior level, where you understand common attacks, can repair them, and can explain them. The last module helps you with what comes after.

:::try
Open a new note called "Security log". Write today's date, the pace you have chosen, and the days and times you will study this week. Then start the next module.
:::

```quiz
Q: You have been stuck on a lab step for 25 minutes. What is the best next move?
- [ ] Open the full solution and copy it
- [x] Take one hint, then try again
- [ ] Skip the lab and never come back
> A hint moves you forward and leaves the thinking to you. Read the solution later, to compare it with your own.

Q: Which habit helps you remember the most?
- [ ] Reading each lesson twice
- [ ] Watching a video at double speed
- [x] Writing what you remember before you look at your notes
> Pulling something out of memory strengthens it far more than seeing it again.
```
