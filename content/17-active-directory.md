@@ ad-kerberos | How Active Directory and Kerberos work | 15
Most companies run their Windows network on [[Active Directory]] (AD): one database of users, computers and groups, with a protocol called [[Kerberos]] deciding who may use what. Attackers love it because one weak account can often lead, step by step, to control of the whole domain. To attack or defend it, you must first see how it is meant to work.

## The problem, and why it matters

AD is the backbone of most corporate networks, so it is the prize in most real intrusions. The 2017 NotPetya outbreak and countless ransomware cases spread by abusing AD trust. The attacks are rarely "exploits" in the buffer-overflow sense; they are **misuses of features working exactly as designed**. That is why understanding the design is the whole game.

## How Kerberos works inside

Kerberos avoids sending passwords around by handing out time-limited tickets. There are three parties: the client, the Key Distribution Center (the KDC, which runs on a Domain Controller), and the service you want to reach.

```text The Kerberos dance
1. AS-REQ/REP:  client proves it knows its password, gets a TGT
                (Ticket Granting Ticket), encrypted with the KDC's key
2. TGS-REQ/REP: client presents the TGT, asks for a ticket to a service
                (an SPN). The KDC returns a service ticket encrypted with
                the SERVICE ACCOUNT's key
3. AP-REQ:      client sends the service ticket to the service, which
                decrypts it with its own key and trusts what is inside
```

The crucial design fact, the one the next lesson attacks: **a service ticket is encrypted with the service account's password-derived key.** Anyone who can request one can try to crack that password offline.

## The words you will meet

- **SPN** (Service Principal Name): the name of a service, like `MSSQL/db01`. Accounts that run services have SPNs.
- **TGT**: your "I am logged in" ticket.
- **Domain Controller (DC)**: the server running AD and the KDC.
- **Domain Admin**: the group that effectively owns the domain.
- **NTLM hash**: an older password representation still used as a key; weak passwords behind it are crackable.

:::note Why this is not "just hacking Windows"
Everything above is normal, correct behaviour. An attacker with any valid domain account can request tickets, read the directory, and map who can reach what. The skill is turning that ordinary access into a path to Domain Admin, and the defence is removing the paths.
:::

:::local Practising AD safely
A real AD lab needs a Windows Domain Controller, so it is a local VM lab, not a browser one. The standard free options are the "Game of Active Directory" (GOAD) project and Microsoft's evaluation Windows Server VMs, run in an isolated virtual network with no route to anything real. We cannot run Windows here, so the walkthroughs that need a live domain are described and clearly marked; the cryptographic core of the next lesson is run for real.
:::

{{lab:ad}}

```quiz
Q: What is a service ticket encrypted with?
- [ ] The client's password
- [x] The service account's password-derived key
- [ ] The domain administrator's password
- [ ] Nothing; it is plaintext
> This is exactly why Kerberoasting works.

Q: What does the KDC run on?
- [ ] Every workstation
- [x] A Domain Controller
- [ ] The client
- [ ] The service only
> The DC holds AD and the Key Distribution Center.

Q: Why are AD attacks described as "feature misuse"?
- [ ] They use zero-days
- [x] They abuse normal, designed behaviour (requesting tickets, reading the directory) rather than software bugs
- [ ] They need physical access
- [ ] They only work on old Windows
> The defence is removing paths and hardening configuration, not just patching.

Q: What is an SPN?
- [ ] A password
- [x] A Service Principal Name: the identifier of a service, tied to the account that runs it
- [ ] A type of firewall
- [ ] A domain controller
> Accounts with SPNs are the targets of Kerberoasting.

Q: What can any valid domain account do by default?
- [ ] Nothing
- [x] Request tickets and read much of the directory, which is enough to start mapping attack paths
- [ ] Reset any password
- [ ] Read all files
> Low privilege is still a foothold for enumeration.
```

:::sources Prerequisites and sources
Prerequisites: [Login, sessions and JWT](#l-web-auth), [DNS, HTTP and TLS](#l-net-web). About 80 minutes. Sources: the MIT Kerberos documentation, Microsoft's Active Directory security documentation, and the GOAD lab project. Confirm protocol details against RFC 4120 (Kerberos v5).
:::

@@ ad-roast | Kerberoasting and AS-REP roasting | 16
Two attacks fall straight out of the Kerberos design: both let any domain user collect crackable password material for other accounts, with no special rights. [[Kerberoasting]] targets service accounts; AS-REP roasting targets accounts with one risky setting.

## The problem, and why it matters

A service ticket is encrypted with the service account's key. So any domain user can **request** a ticket for any service, then take the encrypted ticket offline and brute-force the service account's password. Service accounts often have old, human-chosen passwords and high privileges, which is the worst combination. AS-REP roasting is the cousin: accounts set to "do not require Kerberos pre-authentication" hand out crackable material to anyone who merely asks.

## How it works inside

```text Kerberoasting
1. Ask AD for all accounts that have an SPN (one LDAP query)
2. Request a service ticket (TGS) for each
3. The ticket is encrypted with the service account's key -> crack offline
4. A cracked service-account password is a real set of credentials
```

The weak link is the encryption type. If the ticket uses **RC4-HMAC** (etype 23), cracking is fast; modern AES tickets are far slower but still crackable with a weak password.

## Walkthrough: the crackable core, run for real

We cannot run a live DC here, but the heart of the attack is pure cryptography, and that we can run. We built an RC4-HMAC service ticket with a weak service password and recovered it from a small wordlist, exactly as a cracker does offline:

```text Real output
captured TGS-REP (hex head): a296f906a52a26cdd90c3eb8
CRACKED service password: Summer2023!
```

No Domain Controller was touched. The ticket's encryption, with a guessable password behind it, is the whole weakness. On a real engagement the ticket comes from the DC and the cracking runs in hashcat (mode 13100 for RC4, 19700 for AES).

## Root cause and the repair

Root cause: **service-account tickets are encrypted with a human-chosen, often weak and privileged password, and any user can request them.**

:::fix
- Use group Managed Service Accounts (gMSA) or long random passwords (25+ characters) for service accounts; these are not practically crackable.
- Force AES and disable RC4 for Kerberos where possible.
- Do not put service accounts in high-privilege groups; give them only what the service needs.
- For AS-REP roasting: never set "do not require pre-authentication" unless truly required.
- Monitor for mass SPN queries and ticket requests.
:::

## Detection

```text What the logs show
- Event 4769 (service ticket requested), especially many at once or with RC4 (0x17)
- Event 4768 with pre-auth not required (AS-REP roasting)
- one account requesting tickets for many services in a short time
```

```text A detection idea (Sigma-style, simplified)
title: Possible Kerberoasting
detection:
  sel: {EventID: 4769, TicketEncryptionType: '0x17'}
  condition: sel | count by Account > 10 in 1h
level: medium
```

:::weak
RC4 tickets crack in seconds, so "we have long passwords" fails if an attacker can downgrade to RC4. Disabling RC4 matters as much as password length. And a single weak service account is enough; averages do not protect you.
:::

```quiz
Q: Why can any domain user Kerberoast?
- [ ] They are admins
- [x] Any user may request a service ticket, which is encrypted with the service account's crackable key
- [ ] Kerberos is broken
- [ ] The DC is misconfigured by default
> No special privilege is needed to request tickets.

Q: What made our cracked ticket fast to break?
- [ ] AES-256
- [x] RC4-HMAC encryption with a weak, guessable service password
- [ ] A long random password
- [ ] A gMSA
> RC4 tickets with human passwords crack quickly.

Q: What is the strongest fix for service accounts?
- [ ] Rename them
- [x] Use gMSA or 25+ character random passwords, and disable RC4
- [ ] Hide their SPNs
- [ ] Put them in Domain Admins
> gMSA passwords are machine-generated and not practically crackable.

Q: AS-REP roasting targets accounts that:
- [ ] Have long passwords
- [x] Do not require Kerberos pre-authentication
- [ ] Are disabled
- [ ] Have no SPN
> That setting hands crackable material to any requester.

Q: Which event most indicates Kerberoasting?
- [ ] 4624 logon
- [x] Many 4769 service-ticket requests, especially with RC4 (0x17)
- [ ] 4634 logoff
- [ ] 4688 process creation
> A burst of ticket requests from one account is the signature.
```

:::challenge
In an isolated GOAD or test domain, request a service ticket for a roastable account and crack it with hashcat. Then create a gMSA, move the service to it, and show that the new ticket cannot be cracked with your wordlist. Write two sentences on why gMSA closes the attack.
:::

:::sources Prerequisites and sources
Prerequisites: [How Active Directory and Kerberos work](#l-ad-kerberos), [Attacking cryptography](#l-crypto-padding). About 90 minutes. Sources: the original Kerberoasting research by Tim Medin, the hashcat mode list (13100/19700), and Microsoft's guidance on service accounts and gMSA. Practise only in an isolated lab domain.
:::

@@ ad-paths | Delegation, attack paths and domain takeover | 16
Individually, AD accounts may look harmless. The danger is in the **paths**: "this user can reset that user's password, who is a local admin on that server, where a Domain Admin logged in." Attackers map these chains; defenders cut them. This lesson is about the graph, and about delegation, the feature most often abused to shorten it.

## The problem, and why it matters

AD is a web of permissions. A path from a low account to Domain Admin almost always exists through a series of individually "normal" rights. Tools like BloodHound turn the whole directory into a graph and find the shortest path automatically. Real intrusions lean on this: the attacker rarely needs a software exploit, just the right sequence of permissions.

## Delegation, the shortcut

Delegation lets a service act **on behalf of** a user, so a web server can reach a database as you. Misconfigured, it is a direct route to impersonation:

```text Three kinds, worst first
Unconstrained delegation: a server can impersonate ANY user who connects to it.
  If a Domain Admin ever touches it, their ticket can be captured and reused.
Constrained delegation:   a server may impersonate users to specific services.
  Abusable if you control the server account.
Resource-based constrained delegation (RBCD): if you can edit a computer
  object's attributes, you can grant yourself the right to impersonate on it.
```

## How a takeover chains together

```text A typical path (each step is a normal right)
low user -> can reset HelpDesk's password
HelpDesk -> is local admin on WKSTN-7
WKSTN-7  -> a Domain Admin logged in, leaving a reusable ticket/credential
=> Domain Admin, then DCSync to pull every password hash
```

**DCSync** is the finish: with the right to replicate the directory (held by Domain Admins and some misconfigured accounts), an attacker asks a DC for everyone's password hashes, including `krbtgt`. With the `krbtgt` hash they can forge a "golden ticket", a TGT for anyone, valid until `krbtgt` is reset twice.

:::note Run this in a lab
These steps need a live domain and are described here, not run, because we cannot host Windows. Reproduce them in GOAD: run BloodHound to see the graph, perform a constrained-delegation abuse, and simulate DCSync with the standard tooling, all in an isolated network.
:::

## Root cause and the repair

Root cause: **too many standing permissions and risky delegation settings create short paths to Domain Admin.**

:::fix
- Remove unconstrained delegation everywhere you can; use constrained or RBCD with care, and mark sensitive accounts "cannot be delegated".
- Use a tiered admin model: Domain Admins never log in to workstations, so their credentials never land where a low account can reach.
- Run BloodHound yourself and cut the paths it finds; that is the single highest-value AD defence.
- Protect and monitor the `krbtgt` account; rotate it (twice) on a schedule and after any compromise.
- Use the Protected Users group and LAPS (unique local admin passwords per machine).
:::

## Detection

```text What the logs show
- Event 4662 with the replication GUIDs (possible DCSync) from a non-DC account
- unusual TGT lifetimes or tickets for accounts that never log in (golden ticket)
- a workstation account suddenly able to impersonate (RBCD edit)
- BloodHound-style LDAP enumeration: many directory reads in a burst
```

:::weak
"We patch everything" does not help here, because nothing is unpatched; the paths are configuration. A single workstation where a Domain Admin logged in, plus one account that is local admin there, can be the whole breach. Tiering and path-cutting are the defence, not patches.
:::

```quiz
Q: What is the real target an attacker maps in AD?
- [ ] Open ports
- [x] Paths: chains of individually normal permissions leading to Domain Admin
- [ ] Unpatched software
- [ ] Weak TLS
> Tools like BloodHound find the shortest such path automatically.

Q: Why is unconstrained delegation so dangerous?
- [ ] It is slow
- [x] A server with it can impersonate any user who connects, including a Domain Admin whose ticket it captures
- [ ] It disables Kerberos
- [ ] It encrypts nothing
> It turns one risky server into a domain-wide risk.

Q: What does DCSync achieve?
- [ ] It reboots the DC
- [x] It asks a Domain Controller to replicate password hashes, including krbtgt
- [ ] It resets all passwords
- [ ] It deletes logs
> The krbtgt hash then enables golden tickets.

Q: What is the highest-value AD defence mentioned?
- [ ] Longer passwords only
- [x] Running BloodHound yourself and cutting the attack paths it reveals, with a tiered admin model
- [ ] Disabling Kerberos
- [ ] More antivirus
> You remove the paths rather than chase individual rights.

Q: Why does "we patch everything" not protect AD paths?
- [ ] Patching is impossible
- [x] The paths are configuration and normal permissions, not unpatched bugs
- [ ] Patches break AD
- [ ] AD has no patches
> Tiering, delegation hygiene and path-cutting are the fixes.
```

:::challenge
In GOAD, use BloodHound to find a path from a low user to Domain Admin. Cut it by changing exactly one permission or delegation setting, re-run BloodHound, and show the path is gone. Explain which tier-model rule your change enforced.
:::

:::sources Prerequisites and sources
Prerequisites: [Kerberoasting and AS-REP roasting](#l-ad-roast). About 95 minutes. Sources: the BloodHound documentation, Microsoft's "Securing Privileged Access" tiered model, and the SpecterOps delegation research. Reproduce every step only in an isolated lab domain you own.
:::
