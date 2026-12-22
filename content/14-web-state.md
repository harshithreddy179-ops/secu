@@ web-jwt | JWT and OAuth attacks | 16
A [[JWT]] is a signed pass the client carries. OAuth is how one site lets you log in with another. Both decide who you are, so both are worth attacking, and both fail in ways you can learn to spot.

## The problem, and why it matters

You met JWT in the auth lesson: three dot-separated parts, the first two only encoded, the signature proving nobody changed them. The classic failures are letting the token choose how it is checked, and keys weak enough to guess. In 2015 Tim McLean's write-up "Critical vulnerabilities in JSON Web Token libraries" showed that many libraries would accept `alg: none` or could be tricked into verifying an RS256 token as HS256. The pattern still appears.

## How it works inside

A server should **fix** the algorithm it accepts. The bugs come from not doing so:

```text The two classic JWT failures
alg: none        the token says "no signature needed", and a careless server agrees
weak HS256 key   the secret is short or a dictionary word, so it is cracked offline
```

## Walkthrough on our toy tokens

A normal token is readable by anyone:

```text header and payload, just base64
header:  {'alg': 'HS256', 'typ': 'JWT'}
payload: {'user': 'asha', 'role': 'user'}
```

**alg none.** Forge a header of `{"alg":"none"}`, set `role` to `admin`, drop the signature, keep the trailing dot. A server that honours the token's own `alg` reads it as valid:

```text The forged token, and what a careless server accepts
eyJhbGciOiAibm9uZSIsICJ0eXAiOiAiSldUIn0.eyJ1c2VyIjogImFzaGEiLCAicm9sZSI6ICJhZG1pbiJ9.
a careless server reads: {'user': 'asha', 'role': 'admin'}
```

**Weak secret.** If the key is `secret123`, a short wordlist finds it, and now you can sign anything:

```text Cracked offline, then re-forged
cracked! secret = secret123
forged admin token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyIjoiYXNoYSIsInJvbGUiOiJhZG1pbiJ9.8JD3s-BL...
```

No signature was broken by force. The server simply trusted a header or a weak key.

## OAuth, in one breath

OAuth lets a user grant one app limited access to their account on another, using a `redirect_uri` to send an authorization code back. The common attacks are about **where the code goes**:

- A loose `redirect_uri` check (`example.com` matching `example.com.evil.com`, or an open redirect on the site) sends the code to the attacker.
- A missing or reused `state` value lets an attacker bolt their session onto yours (login CSRF).
- Treating an access token as proof of identity, when it only proves access, lets a token minted for another app log you in.

## Root cause and the repair

Root cause for JWT: **the verifier let untrusted input choose the rules.** Pin everything on the server.

```javascript Fix the algorithm, use a strong key, check the claims
jwt.verify(token, key, { algorithms: ["HS256"] });  // never read alg from the token
// key: 32+ random bytes, from a secret store, not a word
// also check exp, iss and aud
```

For OAuth: exact-match the `redirect_uri` against a registered allow-list, require and verify `state`, and never use an access token as an identity assertion (use OpenID Connect's `id_token`, with its audience checked).

:::fix
- JWT: fix `algorithms` in code; reject `none`; use a long random key, or RS256 with the public key pinned; check `exp`, `iss`, `aud`; keep lifetimes short.
- Put no secret in the payload; it is only encoded.
- OAuth: allow-list exact redirect URIs, require `state`, use PKCE for public clients, and separate "can access" from "is this person".
:::

## Detection

```text What the logs show
- tokens with "alg":"none" or an algorithm the server does not issue
- a sudden privilege jump with a validly formatted token
- OAuth callbacks to redirect URIs that are not registered
- many callbacks with missing or repeated state values
```

:::weak
Blocking the literal string `none` misses `None`, `nOnE` and RS256-to-HS256 confusion. Checking the redirect URI only "starts with" your domain is bypassed by `yourdomain.attacker.com`. Match algorithms and URIs exactly, from an allow-list.
:::

{{lab:web-state}}

```quiz
Q: Why can a user read the payload of a signed JWT?
- [ ] They cannot
- [x] The payload is only base64-encoded; the signature prevents changes, not reading
- [ ] Only admins can
- [ ] It is encrypted with the user's password
> Never put secrets in a JWT payload.

Q: What is the fix for the alg:none attack?
- [ ] Reject tokens over 1 KB
- [x] Specify the accepted algorithm(s) in the verify call and never trust the token's own alg header
- [ ] Use longer payloads
- [ ] Base64 the signature twice
> The verifier, not the attacker, must choose how the token is checked.

Q: An HS256 token uses the secret "secret123". Why is that dangerous even though HMAC is sound?
- [ ] HMAC is broken
- [x] A short or dictionary secret is cracked offline, after which the attacker can sign any token
- [ ] HS256 cannot be used for auth
- [ ] It only works over HTTP
> The maths is fine; the key choice is not.

Q: In OAuth, a loose redirect_uri check mainly lets an attacker:
- [ ] Slow the server
- [x] Receive the authorization code or token meant for the real app
- [ ] Read the database
- [ ] Change the client secret
> Exact-match the redirect URI against a registered allow-list.

Q: Why should an access token not be used to prove who the user is?
- [ ] It is too long
- [x] It proves what the holder may access, not identity; a token minted for another app could then log someone in
- [ ] It expires too fast
- [ ] It is not signed
> Use an id_token (OpenID Connect) with its audience checked for identity.
```

:::challenge
On the lab, forge an `alg:none` admin token, then switch the lab to "strong key, fixed algorithm" and show that both the `none` token and a guessed-secret token are now rejected. Write two sentences on why pinning the algorithm closes the RS256-to-HS256 confusion as well.
:::

:::sources Prerequisites and sources
Prerequisites: [Login, sessions and JWT](#l-web-auth). About 90 minutes. Sources: RFC 7519 (JWT) and RFC 8725 (JWT Best Current Practices), Tim McLean's 2015 JWT library write-up, the OAuth 2.0 Security Best Current Practice (RFC 9700), and PortSwigger's JWT and OAuth labs. Verify library-specific verify options against current docs.
:::

@@ web-proto | Prototype pollution | 14
In JavaScript, almost every object shares a parent called its prototype. Change the parent, and you change **every** object at once. [[Prototype pollution]] is the trick of reaching that parent through untrusted input.

## The problem, and why it matters

A single careless merge of user data can add a property to `Object.prototype`, which every object inherits. That can flip an `isAdmin` check, inject a default that changes how code runs, or, combined with other code, lead to command execution on the server. Olivier Arteau named the class in 2018, and widely used libraries have shipped it: lodash's `merge` had a prototype-pollution flaw tracked as CVE-2019-10744, affecting a huge number of projects.

## How it works inside

The magic key is `__proto__` (and `constructor.prototype`). If a merge copies a key called `__proto__` onto an object, it is really writing to that object's parent.

```text The attacker's JSON
{"__proto__": {"isAdmin": true}}
```

A deep-merge that walks into `__proto__` writes `isAdmin: true` onto the shared prototype, so **every** object now appears to have it.

## The vulnerable code, line by line

```javascript A naive deep merge
function merge(target, src) {
  for (const k in src) {                 // 1. k can be "__proto__"
    if (typeof src[k] === 'object' && src[k] !== null) {
      if (!target[k]) target[k] = {};
      merge(target[k], src[k]);          // 2. recurses into __proto__
    } else target[k] = src[k];           // 3. writes onto the prototype
  }
  return target;
}
```

1. `for...in` happily yields `__proto__`.
2. Recursing into it means `target.__proto__`, the shared parent.
3. The assignment lands on every object.

## Walkthrough on our toy code

```text The real output
merge({}, JSON.parse('{"__proto__":{"isAdmin":true}}'));
a new object now reports isAdmin = true
so does an empty object literal: true
```

A brand-new, unrelated `{}` now claims `isAdmin`. Any code that reads `user.isAdmin` without the user ever having it is now fooled.

## Root cause and the repair

Root cause: **untrusted keys were allowed to reach the prototype.**

```javascript Guard the dangerous keys, and after the fix:
if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
// real output after the safe merge: a new object isAdmin = undefined
```

Better still, avoid the problem by design: use `Map` for untrusted key-value data, create objects with `Object.create(null)` (no prototype to pollute), or freeze `Object.prototype`. Validate input against a schema so unexpected keys never reach a merge at all.

:::fix
- Reject or skip `__proto__`, `constructor` and `prototype` keys in any merge or property-setting from input.
- Use `Map`, or `Object.create(null)`, for data whose keys come from outside.
- Validate request bodies against a strict schema (allowed keys only).
- Keep libraries patched; the bug is often in a dependency's merge or set-by-path helper.
:::

## Detection

```text What the logs show
- request bodies or query strings containing __proto__, constructor or prototype
- objects suddenly carrying properties nobody set
- a dependency audit flagging a known prototype-pollution CVE
```

```yaml Sigma-style idea
title: Prototype-pollution keys in a request
detection:
  sel:
    body|contains:
      - '__proto__'
      - 'constructor":{"prototype'
  condition: sel
level: medium
```

:::weak
Deleting the string `__proto__` is not enough: nested forms, `constructor.prototype`, and URL-encoded variants slip past. The reliable fixes are prototype-less objects, `Map`, and schema validation, not string filtering.
:::

```quiz
Q: Why does setting one property via __proto__ affect every object?
- [ ] Objects are copied
- [x] __proto__ points at the shared prototype, which all objects inherit from
- [ ] JavaScript has no private fields
- [ ] It only affects the one object
> Writing to the prototype changes what every object inherits.

Q: Which is the most robust fix for merging untrusted key-value data?
- [ ] Removing the word "proto"
- [x] Using a Map or Object.create(null), and validating keys against a schema
- [ ] Making the merge faster
- [ ] Logging the keys
> Prototype-less storage and strict schemas stop the class, not just one payload.

Q: Prototype pollution can escalate to remote code execution when:
- [ ] Never; it only changes flags
- [x] A polluted property feeds into a sink like a template option or child_process, changing what runs
- [ ] The server uses HTTPS
- [ ] The object is frozen
> The pollution sets a default that other code later trusts, which can reach a dangerous sink.

Q: CVE-2019-10744 is notable because:
- [ ] It was in a browser
- [x] It was prototype pollution in lodash's merge, a dependency of a vast number of projects
- [ ] It only affected one website
- [ ] It was a hardware bug
> A flaw in a hugely popular library propagates everywhere it is used.

Q: Why is a strict request schema a good defence here?
- [ ] It speeds up parsing
- [x] Unexpected keys such as __proto__ are rejected before they ever reach a merge
- [ ] It encrypts the body
- [ ] It replaces authentication
> If only known keys are accepted, the dangerous ones never arrive.
```

:::challenge
Extend the toy merge so that a polluted property (`{"__proto__":{"shell":"/bin/sh"}}`) would be read later as a default option by another function, and describe how that becomes code execution. Then apply both the key guard and `Object.create(null)` and show the pollution no longer takes.
:::

:::sources Prerequisites and sources
Prerequisites: [Reading code from source to sink](#l-code-reading), [Cross-site scripting](#l-web-xss). About 70 minutes. Sources: Olivier Arteau's 2018 prototype-pollution research, the lodash CVE-2019-10744 advisory, and PortSwigger's prototype-pollution material. Node and library behaviour changes between versions, so test against yours.
:::

@@ web-race | Race conditions and state | 14
A [[race condition]] is a gap between checking something and acting on it. You met the idea in the web APIs lesson; here you make it concrete and see how far it reaches.

## The problem, and why it matters

Many rules are "once only": one use of a voucher, one withdrawal of a balance, one accepted invitation. If two requests arrive close enough together, both can pass the check before either does the update. James Kettle's 2023 research "Smashing the state machine" showed how to land dozens of requests within the same millisecond (the single-packet attack), making races that once needed luck reliable. Real bounty reports have turned one-use gift cards into many.

## How it works inside

```text Two requests, no lock
A: check uses_left (1 > 0) ok
B: check uses_left (1 > 0) ok      <- B checked before A updated
A: uses_left = 0, grant
B: uses_left = 0, grant            <- granted twice from one use
```

The window is between the check and the update. Speed only widens or narrows it; the bug is the gap itself.

## Walkthrough on our toy code

Twenty parallel "redeem" requests on a one-use voucher, first with no lock, then with the check and update made atomic:

```text The real output
NO lock:   one-use voucher redeemed 20 times by 20 parallel requests
WITH lock: one-use voucher redeemed 1 times
```

Without protection, all twenty slipped through. The fix made the check and the update a single step that only one request at a time can run.

## Root cause and the repair

Root cause: **check and act were two steps, so another request fitted between them.** Join them.

```sql Let the database decide, in one statement
UPDATE vouchers SET uses_left = uses_left - 1
WHERE id = ? AND uses_left > 0;
-- then look at the affected-row count: 0 means it was already used
```

The database applies this atomically and refuses the second request. Equivalent tools: a unique constraint (so a second insert fails), a row lock (`SELECT ... FOR UPDATE`), or an application lock where there is truly one process.

:::fix
- Make "check and change" a single atomic operation: a conditional `UPDATE`, a unique constraint, or `SELECT ... FOR UPDATE`.
- Count affected rows; zero means refused.
- Design idempotent operations with a client-supplied key, so a repeat is a no-op.
- Write the strange cases as tests: fire many parallel requests and assert the rule held.
:::

## Detection

```text What the logs show
- many identical requests within a few milliseconds from one session
- a resource used more times than its limit allows
- balances or stock going negative
```

:::weak
A check in application code with a gap before the write is the whole problem; moving the check "earlier" does not close it. Adding a cache in front can make races worse by serving the same stale value to many requests. Only atomicity at the point of change is reliable. Test races on your own systems or where a programme allows it; flooding a live service can harm it.
:::

```quiz
Q: What is the root of a race condition?
- [ ] A slow network
- [x] A gap between checking a condition and acting on it, during which another request slips in
- [ ] Too many servers
- [ ] A weak password
> Our lab granted a one-use voucher 20 times because every request checked before any updated.

Q: Which fix is reliable for a one-use voucher?
- [ ] Checking twice in application code
- [x] A single atomic UPDATE ... WHERE uses_left > 0, then inspecting the affected-row count
- [ ] Adding a cache
- [ ] A longer timeout
> One statement that both checks and decrements leaves no gap.

Q: Why did the single-packet attack matter for races?
- [ ] It encrypted requests
- [x] It made many requests arrive within the same instant, turning unreliable races into reliable ones
- [ ] It slowed the server
- [ ] It bypassed TLS
> Reliability turned a theoretical window into a practical exploit.

Q: A unique database constraint helps because:
- [ ] It makes queries faster
- [x] The database refuses the second insert, so "only once" is enforced regardless of timing
- [ ] It encrypts the row
- [ ] It hides the table
> The guarantee lives in the database, not in racing application code.

Q: Why can a cache in front of a check make races worse?
- [ ] It uses more memory
- [x] It can serve the same stale "still available" value to many requests at once
- [ ] It encrypts the response
- [ ] It never does
> The atomic decision must happen at the point of change, not be read from a cache.
```

:::challenge
Add a second rule to the toy code: "a user may hold at most one active voucher." Show a race that grants two, then fix it with a unique constraint on `(user_id, active)` and explain why the constraint holds even under the single-packet attack.
:::

:::sources Prerequisites and sources
Prerequisites: [APIs, business logic and races](#l-web-api), [SQL in one lesson](#l-code-sql). About 70 minutes. Sources: James Kettle's "Smashing the state machine" (2023), PortSwigger's race-condition labs, and your database's documentation on isolation levels and locking. Behaviour depends on the isolation level, so confirm against your database.
:::

@@ web-smuggling | HTTP request smuggling | 15
When a front-end server and a back-end server disagree about where one request ends and the next begins, an attacker can smuggle part of a request into the start of someone else's. This one is subtle, so read slowly.

## The problem, and why it matters

Big sites put a front-end (a load balancer or cache) in front of many back-ends, reusing one connection for many requests. Both must agree on each request's length. If they measure it differently, the leftover bytes of your request become a prefix on the next person's. James Kettle's "HTTP Desync Attacks" (Black Hat 2019) turned this into a practical way to bypass controls, poison responses and capture other users' requests.

## How it works inside

Two headers can state a body's length: `Content-Length` (a byte count) and `Transfer-Encoding: chunked` (end marked by a zero-size chunk). The rules say if both are present, use chunked. When one server obeys and the other does not, they disagree.

```text CL.TE: front-end uses Content-Length, back-end uses Transfer-Encoding
POST / HTTP/1.1
Content-Length: 6
Transfer-Encoding: chunked

0

GPREFIX
```

The front-end thinks the body is 6 bytes (`0\r\n\r\nG`) and forwards it all. The back-end sees the chunked `0` as the end, so `GPREFIX` is left in the buffer and glued to the **next** request on that connection. The next visitor's request becomes `GPREFIXGET /...`.

## Why it is hard to show locally

A real smuggle needs two servers that disagree, sharing a connection. We do not ship a vulnerable pair, because a misconfigured one is dangerous to run. Treat the walkthrough above as the mechanism, and use PortSwigger's Academy, which gives each learner an isolated vulnerable system, to see it live. This is the honest limit of a browser-only lab.

## Root cause and the repair

Root cause: **two servers measured the same request differently.**

:::fix
- Make the whole chain speak HTTP/2 end to end, where length is unambiguous, and avoid downgrading to HTTP/1.1 on the back-end.
- Configure the front-end to reject requests that carry both `Content-Length` and `Transfer-Encoding`, or to normalise them.
- Use one server software and version throughout where you can, so parsing matches.
- Do not reuse back-end connections across different users if you cannot guarantee agreement.
:::

## Detection

```text What the logs show
- requests with both Content-Length and Transfer-Encoding headers
- a back-end request line that begins with the tail of another request
- users receiving responses meant for someone else
- odd 4xx errors on the request immediately after a crafted one
```

:::weak
Request smuggling defeats front-end security checks precisely because the dangerous bytes are hidden inside a body the front-end thought it understood. A web application firewall at the front does not help if the smuggled prefix is only assembled at the back-end.
:::

```quiz
Q: Request smuggling happens because:
- [ ] The server is too slow
- [x] A front-end and back-end disagree about where a request ends, so leftover bytes prefix the next request
- [ ] The password is weak
- [ ] HTTPS is missing
> The disagreement is usually between Content-Length and Transfer-Encoding.

Q: When both Content-Length and Transfer-Encoding: chunked are present, the standard says to:
- [ ] Use Content-Length
- [x] Use chunked and ideally reject the ambiguous request
- [ ] Use the larger value
- [ ] Pick at random
> Disagreement about this rule is exactly what CL.TE and TE.CL exploit.

Q: Why is a front-end web application firewall not enough against smuggling?
- [ ] It is too slow
- [x] The malicious prefix is only assembled at the back-end, after the front-end has inspected the request
- [ ] Firewalls cannot read HTTP
- [ ] It is enough
> The front-end sees a request it believes is well formed.

Q: A strong structural fix is to:
- [ ] Add more back-ends
- [x] Use HTTP/2 end to end and avoid downgrades, so request length is unambiguous
- [ ] Increase the timeout
- [ ] Use longer URLs
> HTTP/2 frames length unambiguously, removing the disagreement.

Q: Why does this course not ship a runnable smuggling target?
- [ ] It is illegal to write
- [x] A real one needs a disagreeing server pair that is dangerous to run, so an isolated external lab is the honest way to practise
- [ ] It cannot be simulated at all
- [ ] It only affects old browsers
> Some techniques are safer learned on a per-user isolated platform.
```

:::challenge
On PortSwigger's Academy (or your own deliberately mismatched pair in an isolated VM), complete one CL.TE lab. Write up, in your own words, exactly which bytes each server counted and where the smuggled prefix ended up. Then state the one configuration change that would have stopped it.
:::

:::sources Prerequisites and sources
Prerequisites: [DNS, HTTP and TLS](#l-net-web), [The browser, and the tool in the middle](#l-web-browser). About 75 minutes. Sources: James Kettle, "HTTP Desync Attacks" (2019) and PortSwigger's request-smuggling labs, RFC 9112 (HTTP/1.1 message syntax) on Content-Length and Transfer-Encoding. Practise only on isolated systems built for it.
:::

@@ web-cache | Cache poisoning and GraphQL | 15
Two advanced topics that both reward reading responses carefully: making a cache store a harmful response for everyone, and asking a GraphQL API for more than it meant to give.

## Cache poisoning: the problem

A cache stores a response under a **key**, usually the path and a few headers, and serves it to everyone whose request has the same key. If the response depends on an input that is **not** part of the key, an attacker can send one request that bakes their payload into the cached copy, and every later visitor gets it. James Kettle's "Practical Web Cache Poisoning" (2018) showed this across major sites.

```text An unkeyed header changes the response but not the cache key
GET /home HTTP/1.1
Host: shop.example
X-Forwarded-Host: evil.example      <- reflected into a <script src> but not in the key

-> the cache stores a page pointing at evil.example for everyone
```

## Cache deception: the mirror image

Here the attacker tricks the cache into storing a **private** page. If `/account` is dynamic but the cache stores anything ending in `.css`, a request to `/account/foo.css` may be served by the app as the account page and then cached, where the attacker can read it.

:::fix Repair caching bugs
- Include every input that changes the response in the cache key (or stop reflecting unkeyed headers).
- Cache only truly static, non-personalised responses; never cache pages that depend on a session.
- Decide what is cacheable by content type on the origin, not by URL suffix at the cache.
- Set `Cache-Control: no-store` on anything personal.
:::

## GraphQL: one endpoint, many questions

[[GraphQL]] exposes one endpoint where the client asks for exactly the fields it wants. That flexibility is the risk.

- **Introspection** lets anyone ask the API to describe its whole schema, including fields the UI never shows. Turn it off in production, or expect it to be read.
- **Object access** is still your job: asking for `user(id: 1042)` must check that you may see 1042. GraphQL does not add authorisation; missing checks are [[IDOR]] again.
- **Batching** lets one request carry many queries, which can turn a login or a one-time-code check into a brute-force run that slips past per-request limits.
- **Cost**: a deeply nested query can ask the server to do enormous work from a tiny request.

```text A batched brute force in one request
[ {"query":"mutation{login(code:\"0001\")}"},
  {"query":"mutation{login(code:\"0002\")}"}, ...many more... ]
```

:::fix Repair GraphQL bugs
- Turn off introspection and field suggestions in production.
- Check authorisation on every field that returns data, per object, not just at login.
- Limit query depth and cost, and rate-limit by operation, counting batched operations individually.
- Disable or bound batching where it is not needed.
:::

## Detection

```text What the logs show
- cache hits serving a response that contains an unexpected host or script
- many GraphQL operations in one request, or deep nested queries
- introspection queries (__schema, __type) from the internet
- one client reading many object ids in sequence
```

:::weak
Caching: a page that is "usually the same" is not safe to cache if any header or cookie can change it. GraphQL: turning off introspection hides the schema but does not add a single authorisation check; attackers guess field names, and tools reconstruct schemas from error messages.
:::

```quiz
Q: What makes a response vulnerable to cache poisoning?
- [ ] It is served over HTTPS
- [x] It varies on an input that is not part of the cache key, so a crafted request is stored and served to all
- [ ] It is too large
- [ ] It has no cookies
> Every input that changes the response must be in the key, or not reflected at all.

Q: Web cache deception tricks the cache into:
- [ ] Deleting itself
- [x] Storing a private, personalised page so the attacker can read it
- [ ] Encrypting responses
- [ ] Blocking the user
> Often by making a dynamic page look like a static file to the cache.

Q: Why is turning off GraphQL introspection not a full fix?
- [ ] It breaks the API
- [x] It hides the schema but adds no authorisation; object-level access must still be checked
- [ ] Introspection is required
- [ ] It slows queries
> Hiding field names is not the same as checking who may read each field.

Q: How does GraphQL batching help an attacker?
- [ ] It encrypts queries
- [x] Many operations in one request can brute-force a code while slipping past per-request rate limits
- [ ] It makes queries slower
- [ ] It reveals the database password
> Count batched operations individually for rate limiting.

Q: A deeply nested GraphQL query is a risk because:
- [ ] It is hard to read
- [x] A tiny request can force the server into enormous work (a denial of service)
- [ ] It cannot be cached
- [ ] It bypasses HTTPS
> Limit query depth and cost.
```

:::challenge
Pick cache poisoning or GraphQL. For caching: find a header your target reflects into a response, and reason about whether it is in the cache key (do this only on a target you own or a programme allows). For GraphQL: run an introspection query against a GraphQL target you control, list three fields the UI never shows, and write the authorisation check each of those fields needs.
:::

:::sources Prerequisites and sources
Prerequisites: [Access control](#l-web-access), [APIs, business logic and races](#l-web-api). About 80 minutes. Sources: James Kettle, "Practical Web Cache Poisoning" (2018); the GraphQL specification and OWASP's GraphQL Cheat Sheet; PortSwigger's cache-poisoning and GraphQL labs. Test only within scope.
:::
