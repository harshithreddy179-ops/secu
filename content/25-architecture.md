@@ arch-threat | Threat modelling | 15
Every bug in this course is cheaper to prevent in design than to patch in production. Threat modelling is how you find the problems before you write the code: look at what you are building, ask what can go wrong, and decide what to do about it. It needs no tools, only a diagram and some disciplined pessimism.

## The four questions

Adam Shostack frames [[threat modelling]] as four questions, asked together:

```text the four questions
1. What are we building?        -> draw it: a data-flow diagram
2. What can go wrong?           -> enumerate threats (STRIDE)
3. What are we going to do?     -> mitigations, or accept the risk
4. Did we do a good job?        -> review, and revisit when the design changes
```

The first step is a picture. Draw the system as data flowing between parts, and mark the [[trust boundary|trust boundaries]]: the lines where data crosses from something you control to something you do not, or from less trusted to more. Every boundary is where validation and authentication belong.

```text a simple data-flow diagram with its trust boundary
[ browser ] --request--> | boundary | --> [ API ] --> [ database ]
   untrusted                                trusted
```

## STRIDE: what can go wrong

[[STRIDE]] is a checklist of threat types, one letter at a time, applied at each boundary and element:

| Letter | Threat | Example | Counter |
|---|---|---|---|
| S | Spoofing identity | pretending to be another user | authentication |
| T | Tampering | changing data in transit or at rest | integrity checks, TLS |
| R | Repudiation | denying an action you took | logging, signed audit trails |
| I | Information disclosure | reading data you should not | encryption, access control |
| D | Denial of service | making it unavailable | rate limits, quotas |
| E | Elevation of privilege | gaining rights you should not have | least privilege, authorisation |

Walk each data flow and ask the six questions. Where a threat is real and unmitigated, you have found work to do before it ships.

## Attack trees

For a specific goal ("read another user's messages"), an [[attack tree]] breaks it into the ways to achieve it (IDOR, SQL injection, stealing a session, compromising the database), and those into sub-steps. It shows you the cheapest path an attacker would take, which is where to spend your defence.

:::fix
- Threat-model in design, not after a breach; the four questions take an afternoon and save months.
- Draw the system and mark every trust boundary; put validation and authentication on those lines.
- Apply STRIDE at each boundary and element; record each threat as mitigated or accepted, explicitly.
- Revisit the model when the design changes; a stale threat model protects nothing.
:::

:::weak
Skipping the diagram is the usual failure: teams argue about threats to a system nobody has drawn, and miss the boundary where untrusted data quietly becomes trusted. The picture is not bureaucracy; it is where the bugs hide.
:::

```quiz
Q: What are the four threat-modelling questions?
- [ ] Who, what, when, where
- [x] What are we building, what can go wrong, what will we do, did we do a good job
- [ ] Buy, build, test, ship
- [ ] A password policy
> Asked together, in design.

Q: What is a trust boundary?
- [ ] A firewall brand
- [x] A line where data crosses from less trusted to more trusted, or from outside your control to inside
- [ ] The edge of the screen
- [ ] A password field
> Validation and authentication belong on those lines.

Q: What does the "E" in STRIDE stand for?
- [ ] Encryption
- [x] Elevation of privilege: gaining rights you should not have
- [ ] Email
- [ ] Entropy
> Countered by least privilege and authorisation.

Q: What does an attack tree show?
- [ ] The org chart
- [x] The different paths to a goal, broken into steps, revealing the cheapest route an attacker would take
- [ ] The network cables
- [ ] The release schedule
> Spend defence where the cheap path is.

Q: Why revisit a threat model?
- [ ] To fill time
- [x] A design change can add new boundaries and threats; a stale model protects nothing
- [ ] It never needs revisiting
- [ ] Only auditors care
> Threat modelling is continuous, not one-off.
```

:::challenge
Draw a data-flow diagram for something you have built or use (a login, an upload, an API). Mark every trust boundary, then apply STRIDE to one boundary and list one concrete threat per letter that applies. Decide, for each, whether you would mitigate or accept it.
:::

:::sources Prerequisites and sources
Prerequisites: [Threat modelling](#l-def-threat), [The OWASP Top 10 as a method](#l-web-top10). About 85 minutes. Sources: Adam Shostack's "Threat Modeling," the Microsoft STRIDE material, and the OWASP Threat Modeling cheat sheet.
:::

@@ arch-zerotrust | Zero trust | 15
The old model put a hard wall around the network: outside was dangerous, inside was trusted. It failed, repeatedly, because once an attacker got in, through a phished laptop or one weak service, everything inside trusted them. [[Zero trust]] throws out the idea of a trusted inside. Every request proves who it is and what it may do, no matter where it comes from.

## Never trust the network

The core rule: **location is not identity.** Being "on the corporate network" or "inside the cluster" grants nothing. Each request to each service must carry a verified identity and be authorised for that specific action, exactly as if it came from the open internet. Google's BeyondCorp rebuilt their internal access this way: employees reach internal apps over the public internet, authenticated per request, with no privileged VPN "inside."

```text perimeter model vs zero trust
perimeter: [ wall ] inside = trusted  -> one breach inside trusts everything
zero trust: every request -> authenticate identity + authorise action, everywhere
```

## What it looks like in practice

- **Strong identity for everything**, not just people: services get identities too, and prove them to each other (commonly with mutual TLS).
- **Authorise per request**, by identity and context (which user, which device, what are they asking for), not by network position.
- **Microsegmentation**: the network is carved into small zones with explicit allow-rules between them, so a compromised service cannot freely reach the rest, the opposite of a flat internal network where one foothold reaches everything.
- **Assume breach**: design as though an attacker is already inside, because eventually one is. That assumption is what makes you authenticate the "internal" call.

## Why it matters

Most of the lateral movement in this course, Kerberoasting to Domain Admin, a compromised web app reaching the database, a container escaping to the node, depends on the flat, trusting inside. Zero trust attacks that directly: if every hop must re-prove identity and authorisation, a single foothold stops being a skeleton key.

:::fix
- Treat network location as worthless for trust; authenticate and authorise every request by identity.
- Give services strong identities and have them prove them to each other (mutual TLS).
- Microsegment: default-deny between zones, with explicit, minimal allow-rules.
- Design assuming the attacker is already inside, so that one foothold does not grant the whole estate.
:::

:::weak
"It is an internal service, so it does not need authentication" is the assumption zero trust exists to kill. Flat, trusting internal networks are why one phished laptop so often becomes a full breach; the inside is not safe.
:::

```quiz
Q: What is the core rule of zero trust?
- [ ] Trust the internal network
- [x] Location is not identity: authenticate and authorise every request, wherever it comes from
- [ ] Use one big firewall
- [ ] Trust all services
> Being "inside" grants nothing.

Q: What does microsegmentation do?
- [ ] Speeds up the network
- [x] Carves the network into small default-deny zones so a compromised service cannot freely reach the rest
- [ ] Encrypts disks
- [ ] Removes authentication
> The opposite of a flat, trusting network.

Q: How do services prove identity to each other under zero trust?
- [ ] By IP address alone
- [x] With strong identities they present to each other, commonly mutual TLS
- [ ] By being on the same subnet
- [ ] They do not need to
> Identity, not network position.

Q: What does "assume breach" mean for design?
- [ ] Give up
- [x] Design as though an attacker is already inside, so each hop must re-prove identity and authorisation
- [ ] Add more firewalls only
- [ ] Trust the inside
> That assumption is what makes you authenticate internal calls.

Q: Why does zero trust blunt lateral movement?
- [ ] It does not
- [x] If every hop re-proves identity and authorisation, one foothold is no longer a skeleton key to the estate
- [ ] It blocks the internet
- [ ] It encrypts everything
> It attacks the flat, trusting inside those attacks rely on.
```

:::challenge
Take a system with an "internal, so trusted" service (a database, an admin API, a metrics endpoint). Describe how an attacker who compromised one web server would reach it today, then redesign it under zero trust: what identity would the caller present, and what would be denied by default.
:::

:::sources Prerequisites and sources
Prerequisites: [Access control](#l-web-access), [Active Directory attacks](#l-ad-paths). About 85 minutes. Sources: NIST SP 800-207 (Zero Trust Architecture) and Google's BeyondCorp papers.
:::

@@ arch-design | Secure design and defence in depth | 15
Threat modelling finds the problems and zero trust removes a big class of them. This lesson is the set of design principles that make a system safe by default, most of them from Saltzer and Schroeder's 1975 paper, still the foundation fifty years on. They are simple to state and easy to violate under deadline.

## The principles that matter most

- **Least privilege.** Every component gets the minimum access it needs, no more. The web server's database account can read the products table, not drop it. This one principle shrinks the blast radius of every bug in the course.
- **Fail closed.** When something breaks, deny, do not allow. A broken permission check must refuse access, not wave everyone through.
- **Secure defaults.** The out-of-the-box configuration is the safe one; security should not depend on the user turning something on.
- **Defence in depth.** Layer independent controls so no single failure is fatal, the mitigation-chain idea from the exploitation module, applied to whole systems.
- **Minimise attack surface.** Every feature, port, endpoint and dependency is something to attack; the smallest system is the easiest to secure.
- **Economy of mechanism.** Keep the security-critical parts small and simple enough to review; complexity hides bugs.

## Fail closed, seen for real

The difference between failing open and failing closed is one line, and it decides what happens on the worst day, when a dependency is down:

```text when the permission check throws, what does each do? (real output)
fail-open    delete-all-records -> ALLOWED
fail-closed  delete-all-records -> denied
```

The fail-open version, "do not block users if the check breaks," hands a dangerous action to anyone the moment the permissions service wobbles. The fail-closed version denies when unsure. Under pressure the fail-open choice is tempting because it keeps the product working; it is also how outages become breaches.

## Build it in, do not bolt it on

Security added at the end is a layer of checks bolted onto a design that assumed trust everywhere. Security designed in is least privilege, fail-closed, small trusted cores and layered defences, chosen before the code exists. The earlier lessons gave you the attacks; these principles are how you build something that survives them.

:::fix
- Default to least privilege for every account, service and token; grant more only with a reason.
- Fail closed: on error or doubt, deny. Test the failure path, not just the happy path.
- Ship secure defaults, so safety does not depend on the operator remembering a setting.
- Layer independent controls (defence in depth) and keep the security-critical code small enough to review.
- Minimise attack surface: remove features, ports, endpoints and dependencies you do not need.
:::

:::weak
The deadline version of every principle is its opposite: one admin credential "to save time," fail-open "so it never blocks anyone," a feature left on "just in case." Each is a quiet decision to trade a breach later for convenience now.
:::

```quiz
Q: What does least privilege do for security?
- [ ] Nothing
- [x] It shrinks the blast radius of every bug by giving each component only the access it needs
- [ ] It speeds up the code
- [ ] It replaces authentication
> The web server can read, not drop, the table.

Q: What does "fail closed" mean?
- [ ] Shut the program down
- [x] When a check errors or is unsure, deny access rather than allow it
- [ ] Close the network port
- [ ] Log the user out
> The real demo showed fail-open allowing a dangerous action on error.

Q: Why prefer secure defaults?
- [ ] They look nicer
- [x] Security should not depend on the user turning something on; the default should already be safe
- [ ] They are faster
- [ ] They need no code
> Most people never change defaults.

Q: What is defence in depth at the system level?
- [ ] One strong wall
- [x] Layering independent controls so no single failure is fatal
- [ ] Encrypting everything twice
- [ ] A bigger firewall
> The mitigation-chain idea applied to whole systems.

Q: Why minimise attack surface?
- [ ] To save money only
- [x] Every feature, port, endpoint and dependency is something to attack; the smallest system is easiest to secure
- [ ] Users prefer fewer features
- [ ] It has no security effect
> Remove what you do not need.
```

:::challenge
Take one service you know and apply three principles: write the least-privilege database account it should use, find one place it could fail open and change it to fail closed, and name one feature or endpoint you could remove to shrink its attack surface. State the risk each change removes.
:::

:::sources Prerequisites and sources
Prerequisites: [Threat modelling](#l-arch-threat), [Zero trust](#l-arch-zerotrust). About 85 minutes. Sources: Saltzer and Schroeder, "The Protection of Information in Computer Systems" (1975), and the OWASP secure design principles and cheat sheets.
:::
