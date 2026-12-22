@@ web-browser | The browser, and the tool in the middle | 12
The most important idea in web security is short: **the browser belongs to the user**. Every button you grey out, every hidden field and every check in JavaScript runs on a machine that you do not control.

:::law Before the first attack
From here on you learn how attacks work. Use them only on the labs here, on your own machines, or inside a programme's written scope. If you skipped [Law and ethics](#l-start-law), read it now.
:::

## What the browser does protect

The browser keeps websites apart from each other. The rule is the [[same-origin policy]]. An **origin** is the scheme, the host and the port together.

| Compared with `https://shop.example` | Same origin? |
|---|---|
| `https://shop.example/cart` | Yes, only the path differs |
| `http://shop.example` | No, another scheme |
| `https://api.shop.example` | No, another host |
| `https://shop.example:8443` | No, another port |

A page may **send** requests to other origins. It usually may not **read** the answers. Hold on to that difference, because CSRF lives in the gap.

A server can loosen the rule with [[CORS]] headers. `Access-Control-Allow-Origin` says who may read.

## Standing in the middle

A [[proxy]] such as Burp Suite or OWASP ZAP sits between your browser and the site. It shows each request and lets you stop it, change it and send it again. This is the main tool of web testing.

:::worked Change what the page would never send
A form has a drop-down with quantities from 1 to 5. The browser sends:

```text
POST /cart HTTP/1.1
Host: shop.example
Content-Type: application/json

{"item": 7, "qty": 2}
```

You repeat it with `"qty": -2`. The page would never do that. The server has to decide for itself. If the total goes **down**, you have found a bug that no amount of JavaScript could have prevented.
:::

:::spot
For each request, ask about every value in it: where did it come from, what would the server do if it were missing, negative, enormous, somebody else's, or of another type? Look at paths, query strings, headers, cookies and bodies. Do not forget the requests that the page makes in the background.
:::

:::fix
Do every check **on the server**, even if the page does it too. The check in the page is there to help honest users quickly. The check on the server is there for security. Accept only what you expect, and refuse everything else.
:::

:::try
Open the developer tools (F12) on any site you use. Watch the Network tab while you click around. Count how many requests one click causes. Only watch, do not change anything.
:::

```quiz
Q: A price is checked by JavaScript before a form is sent. Is that enough?
- [ ] Yes, if the script is minified
- [ ] Yes, on HTTPS
- [x] No, anyone can send the request without running the script
> The user controls the browser. Only the server's own check counts.

Q: Are https://a.example and https://b.a.example the same origin?
- [ ] Yes, b belongs to a
- [x] No, the host is different
> Scheme, host and port must all match exactly.
```

@@ web-sqli | SQL injection | 13
[[SQL injection]] happens when text from a visitor becomes part of a database command. It is more than 25 years old, it is easy to prevent, and it still turns up. If you understand this one, you understand a whole family.

## The moment it goes wrong

```javascript
const q = "SELECT * FROM users WHERE name = '" + name + "'";
```

The programmer pictures `name` as a word. The database sees only one long text and has no idea who wrote which part. Type a single quote and you close the text early. Everything after it is read as **command**.

:::worked Logging in with no password
The query checks two things:

```sql
SELECT * FROM users WHERE name = 'INPUT' AND pass = 'INPUT'
```

You type `admin' --` as the name. The database receives:

```sql
SELECT * FROM users WHERE name = 'admin' --' AND pass = ''
```

The quote ends the name. The `--` turns the rest into a comment, so the password check is gone. The row for admin comes back, and the site logs you in.
:::

## What an attacker can do with it

- **Skip a check**, as above.
- **Read other tables** by adding `UNION SELECT` with the same number of columns.
- **Ask yes or no questions** when no data is shown. If `' AND 1=1 --` and `' AND 1=2 --` give different pages, one bit leaks each time. This is **blind** injection.
- **Measure time**, when even the page stays the same.
- **Change or delete data**, if the database account may do that.

:::spot
**From outside:** send one quote. An error, a missing result or a changed page is a clue. Then send two quotes. If the problem goes away, you are inside a text value.

**In code:** any SQL built with `+`, with an f-string, or with a template that contains `${...}`. Look at sorting and table names too, because people forget those.
:::

:::fix
Use a [[parameterised query]]. The command goes first, the values follow separately, and the database never reads a value as command.

```javascript
db.query("SELECT * FROM users WHERE name = ?", [name]);
```

Column and table names cannot be sent as parameters. For sorting, compare the input with a fixed list of allowed names.

Then add layers: a database account with few rights, error messages that show nothing to visitors, and real password hashing, so that a leaked table is worth less.

**What does not work:** removing quotes, blocking the word `SELECT`, or escaping by hand. Numbers need no quotes, and there is always one more way to write a word.
:::

:::try
The lab shows the query while you type, with your text in brass and the part that became command in red. The last step is the repair.
:::

{{lab:sqli}}

```quiz
Q: Why does a parameterised query stop SQL injection?
- [ ] It deletes dangerous words
- [x] The value is sent apart from the command, so it is never read as command
- [ ] It encrypts the input
> Nothing is filtered. A quote is simply a character inside a value.

Q: You need "ORDER BY" with a column that the user picks. What is safe?
- [ ] Put the input in quotes
- [ ] Remove spaces from the input
- [x] Allow only names from a fixed list
> Column names cannot be parameters, so compare the input with the few names you accept.
```

@@ web-xss | Cross-site scripting | 13
In [[XSS]], text from one person runs as code in another person's browser. The name is old and unhelpful. Think of it as **HTML injection that can run script**.

## Why it matters

Script in a page can do whatever the page can do. It can read what is on the screen, send requests as the user, change what they see, and record what they type. The browser cannot tell the shop's script from the attacker's. Both came from the shop.

## Three kinds

| Kind | Where the text waits | Example |
|---|---|---|
| Stored | In the database | A review with script in it, seen by everyone |
| Reflected | In the link itself | A search page that repeats your words |
| DOM-based | Never reaches the server | Script on the page writes part of the address into the page |

Stored is usually the worst, because nobody has to click a strange link.

:::worked A search page that repeats you
The server builds this:

```html
<p>Results for <b>INPUT</b></p>
```

You search for `<i>hi</i>`, and *hi* appears in italics. Your text became part of the page. Now this:

```html
<img src=x onerror="alert(1)">
```

The picture does not exist, so the browser runs the `onerror` code. A small alert box is the usual proof. It shows that script runs, and it harms nobody. **Stop there.** You never need to take a real user's session to prove the point.
:::

## Context decides everything

The same text is harmless in one place and dangerous in another. Between tags, `<` is the danger. Inside an attribute, it is the quote. In a link, it is `javascript:`. This is why no single filter works everywhere.

:::spot
**From outside:** put a rare word such as `zq7<"'>` in each field. Then search the page source for `zq7` and see which characters came back unchanged, and where.

**In code:** `innerHTML`, `document.write`, `insertAdjacentHTML`, `dangerouslySetInnerHTML`, `v-html`, and templates with "raw" or "safe" next to user data.
:::

:::fix
1. **Encode on output, for the place it goes.** `<` becomes `&lt;` in HTML. Template engines and frameworks do this for you, unless you switch it off.
2. **Use `textContent`**, not `innerHTML`, to show text.
3. **If users may write rich text**, clean it with a maintained library such as DOMPurify.
4. **Check links:** allow only `https:` and `http:`.
5. **Add a [[CSP]].** With `script-src 'self'` and no `unsafe-inline`, most injected script will not run. It is a second lock, not a replacement for the first. This site uses one.
6. **Set `HttpOnly`** on session cookies, so that script cannot read them.
:::

:::try
The lab runs your text in a sealed frame. The frame cannot touch this site or the network.
:::

{{lab:xss}}

```quiz
Q: Where should user text be made safe for HTML?
- [ ] When it is saved, once and for all
- [x] When it is written into the page, for that exact place
- [ ] In the browser before it is sent
> Only at output do you know the context. The same text may go into HTML, a link and an email.

Q: What does HttpOnly do for a site that has XSS?
- [ ] It removes the XSS
- [ ] It stops scripts from running
- [x] It keeps the script from reading the cookie, but the script can still act as the user
> It limits the damage. The hole is still there and must be fixed.
```

@@ web-access | Access control | 12
Broken access control is number one on the [[OWASP Top 10]]. It needs no clever characters. You ask for something that is not yours, and the server hands it over.

## Two questions

- **Authentication:** who are you?
- **Authorisation:** are you allowed to do *this*, to *this thing*?

Most sites get the first one right on most pages. The second has to be asked again on every request, for every record, and one forgotten place is enough.

:::worked One number higher
Asha looks at her order:

```text
GET /api/orders/1042
Cookie: session=asha...
```

She changes it to `1041` and gets Ben's order, with his address and phone number. The server checked that she was logged in. It never checked whose order it was. This is called [[IDOR]].
:::

## The shapes it takes

- **Sideways:** another user's data at the same level.
- **Upwards:** a normal user calls an admin function. Often the admin button is only *hidden*.
- **Another method:** `GET` is checked and `DELETE` is not.
- **Extra fields:** you add `"role": "admin"` to your profile update, and the server saves whatever it gets. This is **mass assignment**.
- **Skipped steps:** you jump to `/checkout/done` without paying.

:::spot
Make **two** test accounts of your own, plus one with a higher role if you can. Do something as A. Send the same request with B's session. If B can read or change A's things, you have it. Use only your own accounts, so that you never touch a real person's data.

In code, look for a lookup by id with no owner in it:

```javascript
const order = await Order.findById(req.params.id);   // whose?
```
:::

:::fix
Put the owner into the lookup itself:

```javascript
const order = await Order.findOne({ id: req.params.id, userId: req.user.id });
if (!order) return res.sendStatus(404);
```

- **Refuse by default.** A new page should be closed until someone opens it on purpose.
- Do the check in one shared place, not by hand in 80 handlers.
- List the fields a user may change, and ignore the rest.
- Write tests: "B asks for A's order and gets 404".
- Long random ids make guessing harder, but they are **not** a check. Ids leak through links, logs and screenshots.
:::

:::try
Steps 1 and 2 of the [Request editor](#lab-request) use a small pretend shop. Look for the number you can change, and then for the field you can add.
:::

```quiz
Q: The admin button is hidden for normal users. Is the admin function protected?
- [x] No, the server must check the role on each request
- [ ] Yes, nobody can click it
- [ ] Yes, if the address is hard to guess
> Hiding is a matter of looks. Anyone can send the request directly.

Q: A site replaces order numbers with long random ids. Is the IDOR fixed?
- [ ] Yes, nobody can guess them
- [x] No, whoever gets an id can still open someone else's order
> Guessing is harder now, and that helps. But the missing check is still missing.
```

@@ web-auth | Login, sessions and JWT | 14
A login turns a secret into a session. After that, the session **is** the user. So there are two things to attack: the way in, and the pass you get.

## The way in

- **Guessing.** With no limit, a script tries the top thousand passwords against one user.
- **[[Credential stuffing]].** Pairs of email and password leaked from one site are tried on another. This works because people reuse passwords.
- **Telling too much.** "No such user" and "wrong password" together let someone build a list of your customers. Reset pages do this too.
- **Weak reset.** A six-digit code with unlimited tries, or a link that never expires.

## The pass

After login, the server sends a [[session]] id in a cookie. It must be long, random, and **new at each login**. If the id stays the same before and after login, someone could plant one in advance. That is session fixation. Logging out must end the session **on the server**, not only delete the cookie.

## JWT

A [[JWT]] carries the data inside the pass itself, in three parts joined by dots:

```text
header . payload . signature
```

The first two parts are Base64url. **They are not encrypted.** Anyone can read them. The signature proves that nobody changed them, but only if the server checks it.

:::worked The pass that signs itself
A server reads the algorithm from the token's own header. You decode the token, change `"role":"user"` to `"role":"admin"`, set `"alg":"none"`, and remove the signature, but keep the last dot.

The server reads "none", decides there is nothing to check, and lets you in. The mistake was to let the visitor choose the rules.

Other JWT mistakes: a signing secret such as `secret123` that can be guessed offline, no expiry date, and private data in the payload.
:::

:::spot
- Does the 50th wrong password behave like the first?
- Do wrong name and wrong password give the same text, in about the same time?
- Does the session id change after login? Does an old one work after logout, or after a password change?
- Do cookies have `Secure`, `HttpOnly` and `SameSite`?
- Is the token readable, and what happens if you change one letter in it?
:::

:::fix
- Limit attempts by account **and** by address, and slow down step by step.
- Offer [[MFA]], best of all [[passkey|passkeys]]. A passkey is tied to the real site's name, so a fake site cannot use it.
- Give the same answer for every failed login.
- Use your framework's session system. Do not write your own.
- For JWT, fix the algorithm in the server's code, use a long random key, check the expiry, and keep the lifetime short.

```javascript
jwt.verify(token, key, { algorithms: ["HS256"] });
```
:::

:::try
Step 5 of the [Request editor](#lab-request) gives you a token and a server that trusts it too much.
:::

```quiz
Q: Can a user read the payload of a normal signed JWT?
- [ ] No, it is encrypted
- [ ] Only with the server's key
- [x] Yes, it is only encoded
> The signature stops changes, not reading. Never put secrets in there.

Q: What protects best against reused passwords that leaked elsewhere?
- [ ] Changing passwords every 30 days
- [x] A second factor or a passkey
- [ ] Hiding the login page
> The password is correct, so only something beyond the password can stop it.
```

@@ web-csrf | CSRF and SSRF | 13
The names look alike and both contain "request forgery", but they are different. In one, the attacker borrows a **user's browser**. In the other, the attacker borrows **your server**.

## CSRF: a request the user did not mean

Browsers attach cookies to requests by themselves. If you are logged in to a site, another page can make your browser send a request there, with your cookie on it.

:::worked A page with a hidden form
The toy site changes an email address with a plain form:

```text
POST /account/email
Cookie: session=asha...

email=asha@mail.example
```

Another page contains the same form, already filled in with a different address, and submits it when it loads. Asha visits the page, and her browser sends the request with her cookie. The other page cannot *read* the answer, but it does not need to. The email address has changed.
:::

This works when three things are true: the action changes something, the cookie is enough to approve it, and the attacker can predict every field.

:::fix Repair CSRF
- Add a random [[CSRF token]] to each form, tied to the session, and check it on the server. Most frameworks do this for you.
- Set `SameSite=Lax` or `Strict` on session cookies. Chrome treats cookies without the setting as Lax, but not every browser does. Set it yourself.
- Never change anything with `GET`.
- Ask for the password again before the most serious actions.
:::

## SSRF: your server as a messenger

In [[SSRF]], the application fetches an address that a user gives it: a picture by link, a preview, a webhook. The request comes **from inside your network**, where many things trust each other.

An attacker gives an address that only the server can reach:

- `http://127.0.0.1:8080/admin`, a tool that thinks only local people can call it.
- `http://10.0.0.12:9200/`, an internal database.
- `http://169.254.169.254/`, the address where cloud machines ask for their own settings and sometimes keys.

:::spot
Look for any feature that takes an address: `url=`, `image=`, `callback=`, "import from link", PDF makers, link previews. In code, find `fetch(` or `requests.get(` with a value from outside.
:::

:::fix Repair SSRF
- If you can, take an **id** from a list and not an address.
- If you need addresses, allow a fixed list of hosts, and only `https`.
- If any address must work, look the name up, refuse private and local ranges, then connect to **that same IP**. Check again after every redirect. Otherwise a name can point to a good address during the check and a bad one a moment later.
- Block outgoing traffic from the server to internal systems at the network level. On AWS, require IMDSv2.

Blocking the word `localhost` is not enough. There are many ways to write the same address.
:::

:::try
Step 4 of the [Request editor](#lab-request) has a feature that fetches addresses and is a little too helpful.
:::

```quiz
Q: In CSRF, why does the server accept the request?
- [ ] The attacker stole the password
- [x] The user's browser attached their cookie to it
- [ ] The attacker is on the same network
> To the server it looks like a real request from the user. The token proves that it started on your own page.

Q: Why is 169.254.169.254 interesting in SSRF?
- [ ] It is the address of a public DNS server
- [ ] It is always the database
- [x] Cloud machines use it to get their own settings and credentials
> It can only be reached from the machine itself, which is exactly the position SSRF gives you.
```

@@ web-files | Files and commands | 12
Applications save files, read files and start other programs. Each of these takes a name or a path, and names from strangers are dangerous.

## Path traversal

The code joins a folder and a name:

```python
path = "/srv/files/" + name
```

With `name` set to `../../etc/passwd`, the path climbs out of the folder. This is [[path traversal]]. The attacker reads settings, keys and source code.

## Command injection

```python
os.system("ping -c 1 " + host)
```

With `host` set to `127.0.0.1; id`, the shell runs two commands. This is [[command injection]], and it often means control of the whole server. The characters `;`, `|`, `&`, `$( )`, backquotes and new lines all have a meaning in a shell.

## Uploads

A profile picture is a file chosen by a stranger. Three things can go wrong:

- The server **runs** it, because it ended in `.php` and landed in the web folder.
- The browser **runs** it, because it was HTML or SVG with script inside.
- It **fills or breaks** things: a huge file, a zip that unpacks to terabytes, a name that overwrites another file.

:::worked A check that looks right
```python
if file.content_type.startswith("image/"):
    file.save("static/uploads/" + file.filename)
```

The type comes from the **visitor's browser**, so the visitor can write anything there. The name comes from the visitor too, and may contain `../` or end in `.html`. The folder is public. That is three problems in two lines.
:::

:::spot
Look for parameters such as `file=`, `page=`, `template=` and `download=`. In code, look for `open(`, `sendFile(`, `os.system`, `exec`, `shell=True` and `child_process.exec` near outside data. For uploads, ask: who picks the name, who picks the type, and where does it land?
:::

:::fix
**Paths.** Use an id, and look the real name up yourself. If you must take a name, resolve the full path and check that it is still inside the folder:

```python
base = Path("/srv/files").resolve()
full = (base / name).resolve()
if not full.is_relative_to(base):
    abort(404)
```

**Commands.** Use a library instead of a program where you can. If not, pass a list, with no shell: `subprocess.run(["ping", "-c", "1", "--", host])`. Check first that `host` really is an address.

**Uploads.** Make up your own random name. Allow a short list of types and check the content, not the label. Best of all, decode the picture and save it again. Store files outside the web folder, serve them from another domain, send `X-Content-Type-Options: nosniff`, and limit the size.
:::

:::try
Step 3 of the [Request editor](#lab-request) has a file parameter that can climb out of its folder. Then look for the file and command bugs in [Spot the bug](#lab-spot).
:::

```quiz
Q: The code removes "../" from the name once. Is it safe?
- [ ] Yes
- [x] No, "....//" becomes "../" after the removal
> Removing bad pieces is a game you lose. Resolve the final path and check where it ended up.

Q: What is the safest name for an uploaded file on your disk?
- [ ] The original name in lower case
- [ ] The original name without spaces
- [x] A random name that you make up
> Keep the original name as text in the database if you want to show it. Never use it as a path.
```

@@ web-api | APIs, business logic and races | 13
Scanners find missing headers. People find broken logic. This lesson is about bugs where every line of code does what it says and the result is still wrong.

## APIs

Phone apps and modern pages talk to an [[API]]. The same bugs live there, often with less protection, because "nobody sees it".

- **Too much data.** The page shows a name, but the answer also contains the phone number and an internal note. Read the raw response.
- **Old versions.** `/api/v2/` is checked, and `/api/v1/` is still running.
- **No limits.** `?limit=1000000`, or a login code you may try forever.
- **Missing checks per object**, as in the access control lesson. This is the first entry in the OWASP API list.

## Business logic

Here you need to understand what the shop *wants*. Then you ask what it forgot.

- Can I use a coupon twice? Two coupons together?
- What does a quantity of -1 do? What about 0.0001?
- Can I change the basket after the price was fixed?
- Can I ask for a refund and keep the goods?
- Can I skip step 3?

## Race conditions

A [[race condition]] appears when two requests arrive so close together that both pass the same check.

:::worked Spending 100 twice
```text
Request A: read balance   -> 100   enough? yes
Request B: read balance   -> 100   enough? yes
Request A: write balance  -> 0
Request B: write balance  -> 0
```

Two gift cards were bought with one balance. Each request alone was correct. The gap between *check* and *change* was the bug.
:::

:::spot
Draw the steps of the process and mark every rule: "once per user", "only if paid", "not more than the balance". For each rule, ask three things. Where is it checked? Can I arrive by another road? What if I do it twice at the same moment?

Test races only on your own lab, or where a programme allows it. Sending many requests at once can hurt a live system.
:::

:::fix
- Write the rules down and test them like any other feature, including the strange cases.
- Work out prices and totals on the server, from its own data.
- Make check and change **one step** in the database:

```sql
UPDATE accounts SET balance = balance - 100
WHERE id = 7 AND balance >= 100;
```

Then look at how many rows changed. Zero means refused.

- For "only once", add a unique rule in the database, for example on `(user_id, coupon_id)`. The database then refuses the second one, however fast it arrives.
- In APIs, choose the fields you return. Do not send the whole record.
:::

:::try
The Request editor has six steps: someone else's id, an extra field, a path that climbs, a server that fetches for you, a weak token, and then the repairs.
:::

{{lab:request}}

```quiz
Q: What is the root of a race condition?
- [ ] The server is too slow
- [x] There is a gap between checking something and acting on it
- [ ] The user has two accounts
> Speed only makes the gap larger or smaller. Joining check and change closes it.

Q: Why do scanners rarely find business logic bugs?
- [ ] The bugs are encrypted
- [ ] They only appear at night
- [x] The scanner does not know what the business wants
> A negative quantity is a perfectly good number. You need to understand the shop to see that it is wrong.
```

@@ web-top10 | The OWASP Top 10 as a method | 11
[[OWASP]] is a non-profit group that publishes free security material. Its Top 10 lists the most serious kinds of web risk. Many people treat it as a list to memorise. It works better as a set of questions.

## The 2025 list

| | Category | Ask |
|---|---|---|
| A01 | Broken Access Control | Can I reach something that is not mine? SSRF is counted here too |
| A02 | Security Misconfiguration | Are there default passwords, open panels, or detailed errors? |
| A03 | Software Supply Chain Failures | What do we use that others wrote, and how would we know if it went bad? |
| A04 | Cryptographic Failures | Is anything secret sent or stored badly? |
| A05 | Injection | Where does input meet a command, a query or a page? |
| A06 | Insecure Design | Would it be wrong even if the code were perfect? |
| A07 | Authentication Failures | Can I become someone else? |
| A08 | Software or Data Integrity Failures | Do we trust updates or data without checking where they came from? |
| A09 | Security Logging & Alerting Failures | If someone did this today, who would notice? |
| A10 | Mishandling of Exceptional Conditions | What happens when something fails halfway? |

A10 is new in this edition. An example: the permission service does not answer, so the code catches the error and carries on **as if it said yes**. This is called failing open.

:::worked One feature, ten questions
Feature: "invite a friend by email".

- **A01:** can I see who other people invited?
- **A05:** what happens if the friend's name contains `<b>`?
- **A06:** can I send 10,000 invitations and use you as a spam machine?
- **A07:** does the link log someone in, and can it be guessed?
- **A09:** would anyone notice the 10,000 emails?
- **A10:** if the mail server is down, do I get an error page that shows its address?

Six real test ideas in five minutes, and no tool was involved.
:::

:::spot
The list has limits. It describes **groups**, not single bugs, and it does not cover everything. "We tested for the OWASP Top 10" says little unless someone can show what they tried. For a full list of requirements, OWASP has the ASVS. For how to test each one, it has the Web Security Testing Guide.
:::

:::fix
Turn the questions into habits. Use them in the design meeting, when a repair is cheap. Add a few to your code review. Keep a list of the libraries you use, and update them. Decide what should be logged **before** launch. And make every error path say no:

```javascript
let allowed = false;
try { allowed = await canEdit(user, doc); } catch (e) { log(e); }
if (!allowed) return res.sendStatus(403);
```
:::

:::try
Choose one feature of an app you know well, such as "reset password" or "share a file". Write one question for each of the ten lines. Do not test. Only write. This list is how testers begin their work.
:::

```quiz
Q: A permission check throws an error, and the code goes on as if the user were allowed. What is this called?
- [ ] Failing closed
- [x] Failing open
- [ ] A race condition
> When something breaks, a safe system refuses. This falls under A10 in the 2025 list.

Q: What is the best use of the Top 10?
- [ ] As proof that a site is secure
- [ ] As a complete list of all bugs
- [x] As a starting set of questions
> It covers common risks. It cannot tell you that nothing else is wrong.
```
