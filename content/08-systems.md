@@ sys-memory | Memory and the stack | 13
In C and C++, the program manages memory itself. Nothing checks that you stay inside your own box. If you know a little C++, this lesson connects something familiar to one of the oldest attacks in computing.

## Where things live

| Area | Holds |
|---|---|
| Code | The program's instructions |
| Data | Global variables |
| Heap | Memory you ask for with `new` or `malloc` |
| Stack | Local variables and return addresses |

## The stack

Each time a function is called, it gets a **frame** on the [[stack]]. The frame holds its local variables and, close by, the **return address**: the place in the code to go back to when the function ends.

On common processors the stack grows **down**, towards lower addresses. But writing into an array goes **up**. So if you write past the end of a local array, you walk towards the return address.

:::worked Eight boxes and sixteen letters
```c
void greet(const char *input) {
    char name[8];
    strcpy(name, input);   // copies until it meets a zero byte
}
```

```text
low addresses
  name[8]          <- writing starts here
  saved pointer    8 bytes
  return address   8 bytes
high addresses
```

Seven letters and the closing zero fit. Sixteen letters fill `name` and the saved pointer, and the closing zero already spills onto the first byte of the return address. A few more letters overwrite it in full. When `greet` ends, the processor jumps to whatever is written there. If it is nonsense, the program crashes. If someone chose it with care, the program goes where they want.

This is a [[buffer overflow]]. (A real compiler may leave gaps between the parts.)
:::

## Relatives

- **Off by one:** the loop runs `<=` where it should be `<`, and writes one byte too many.
- **Use after free:** memory is given back, but a pointer still uses it. Someone else's data now sits there.
- **Integer overflow:** `count * size` gets too big and wraps round to a small number. The program reserves too little.
- **Reading too far:** nothing is changed, but the program sends out memory it should not. Heartbleed, in 2014, was this.

:::spot
Look for `strcpy`, `strcat`, `sprintf`, `gets` and `scanf("%s")`. Look at every `memcpy` and ask who chose the length. Look at loops over arrays, and at arithmetic that works out a size.

Tools do much of this for you. Compile with checks on while you test:

```bash
gcc -g -Wall -Wextra -fsanitize=address,undefined demo.c -o demo
```
:::

:::fix
- In C++, use `std::string`, `std::vector` and smart pointers. Remember that `v[i]` does not check, and `v.at(i)` does.
- In C, always pass the size, and check the length **before** copying.

```c
if (snprintf(name, sizeof name, "%s", input) >= (int)sizeof name) return -1;
```

- For new projects, think about a memory-safe language such as Rust, Go or Java.
- Test with random broken input. This is called [[fuzzing]].
:::

:::try
The [Stack lab](#lab-stack) shows each byte landing. It is a simulation, so nothing on your computer is at risk.
:::

```quiz
Q: Why can a local array overflow reach the return address?
- [x] Array writes go towards higher addresses, where the return address sits
- [ ] The return address is stored inside the array
- [ ] The heap and the stack are the same thing
> The stack grows down, but arrays are filled upwards.

Q: Which is safest for joining text in C++?
- [ ] strcat into a large array
- [x] std::string
- [ ] memcpy with a guessed length
> std::string grows as needed. A "large enough" array is a guess, and guesses get broken.
```

@@ sys-mitig | Mitigations | 11
People have made memory mistakes for fifty years and will go on making them. So systems add barriers that make a mistake harder to use. They do not remove the bug. They raise the price.

## The four you should know

| Name | What it does | What gets round it |
|---|---|---|
| [[Stack canary]] | Puts a secret value before the return address, and checks it when the function ends | A leak that reveals the value, or a write that skips over it |
| [[NX]] (DEP) | Memory with data in it cannot run as code | Using pieces of code that are already there |
| [[ASLR]] | Puts program parts at random addresses | A leak that reveals one address |
| CFI, shadow stack | Checks that jumps and returns go to allowed places | Attacks on data only |

:::worked How the layers push back
1. An attacker overflows a buffer and writes code into it, then jumps there. **NX** stops this: the stack may not run.
2. So they jump to code that already exists, in a library. This is called return-oriented programming, or **ROP**. **ASLR** stops this: they do not know where the library is.
3. So they look for another bug that prints an address. Now they need **two** bugs.
4. And the **canary** still has to be passed before the return address is ever used.

Each layer alone can be beaten. Together they turn an afternoon into weeks, and many bugs become crashes and nothing more.
:::

## A crash is still a problem

When a canary is wrong, the program stops itself. That is much better than control by an attacker, but the service is down. Availability is one of the three goals too.

:::spot
Check which barriers a program was built with. On Kali:

```bash
checksec --file=./demo
```

Look for `No canary found`, `NX disabled` and `No PIE`. PIE lets the main program move with ASLR. On Linux, `cat /proc/sys/kernel/randomize_va_space` should print `2`.
:::

:::fix
Most compilers switch on some of these by default. Be explicit for anything that handles outside data:

```bash
gcc -O2 -fstack-protector-strong -D_FORTIFY_SOURCE=2 \
    -fPIE -pie -Wl,-z,relro,-z,now demo.c -o demo
```

Then fix the bug as well. A mitigation is a seat belt. It is not a reason to drive into walls. Add a sandbox and a low-privilege user, so that even a full success gains little.
:::

:::try
Do the Stack lab. First without protection, then with a canary, and finally with the real repair.
:::

{{lab:stack}}

```quiz
Q: What does NX prevent?
- [ ] Writing past the end of a buffer
- [x] Running code from memory meant for data
- [ ] Reading a file without permission
> The overflow still happens. The injected bytes just cannot run.

Q: Why do attackers often need a leak first?
- [ ] To find the user's name
- [ ] To make the program faster
- [x] Because ASLR hides where things are in memory
> Without an address, a jump goes to a random place, and the program crashes.
```

@@ sys-reverse | Reverse engineering | 12
[[Reverse engineering]] means finding out what a program does when you do not have its source. Defenders use it to understand malware. Testers use it to check what an app really stores. Others use it to keep old software alive.

:::law
Licences and laws limit what you may take apart, and they differ between countries. Practise on programs you wrote yourself, or on "crackme" puzzles made for the purpose. Do not run unknown programs outside a lab.
:::

## From C to machine

The compiler turns your code into small steps for the processor. **Assembly** is the readable form. Values live in **registers**, which are tiny named boxes inside the processor.

| Instruction | Meaning |
|---|---|
| `mov eax, 5` | Put 5 in `eax` |
| `add eax, ebx` | Add `ebx` to `eax` |
| `xor eax, 0x37` | Flip the bits of `eax` that are set in 0x37 |
| `cmp eax, 10` | Compare, and remember the result |
| `jne 0x40` | Jump if they were not equal |
| `call check` | Call a function |

An `if` is a compare followed by a jump. A loop is a jump backwards. Once you see those two, you can read a surprising amount.

:::worked A tiny check
```text
  cmp  eax, 5       ; is the length 5?
  jne  fail
  mov  al, [input]
  xor  al, 0x20
  cmp  al, 0x6b     ; first letter?
  jne  fail
```

Work backwards. After the XOR, the value must be `0x6b`. XOR undoes itself, so the letter is `0x6b xor 0x20 = 0x4b`, which is `K`. You did not guess. You turned the check round.
:::

## Two ways to look

**Static:** read without running. Start with `file demo` and `strings demo`. You will be surprised what people leave in plain text. Then open it in Ghidra, a free tool that turns machine code back into something like C.

**Dynamic:** run it and watch. A debugger such as `gdb` lets you stop at any step and look at registers. `strace` lists what the program asks of the system.

Go back and forth. Static tells you what *could* happen, dynamic tells you what *did*.

:::spot
Start from the end you can see. Find the message "Wrong password", see who uses it, and look at the jump just before. The check is right there. Look also for keys and addresses among the strings.
:::

:::fix
For people who build software: **anything you ship can be read**. A key inside an app is public. A licence check in the program can be removed. Making code hard to read slows people down, but it does not stop them. Keep secrets and final decisions on a server that you control.
:::

:::try
The lab gives you a small serial check written in assembly, with a step button and registers.
:::

{{lab:reverse}}

```quiz
Q: A mobile app contains a secret API key, slightly scrambled. Is it safe?
- [ ] Yes, users cannot read apps
- [ ] Yes, if the app store checks it
- [x] No, anyone with the app can recover it
> The app has to unscramble the key to use it, so everything needed is inside the app.

Q: What does "cmp eax, 3" followed by "jne fail" mean?
- [x] Go to fail if eax is not 3
- [ ] Set eax to 3 and then fail
- [ ] Go to fail if eax is 3
> cmp compares, and jne jumps if the two were not equal.
```

@@ sys-linpriv | Linux privilege escalation | 12
An attacker who gets into a server usually arrives as a weak user, such as `www-data`. **Privilege escalation** is the step from there to root. As a defender, you want that step not to exist.

Nearly every path has the same shape: **something runs as root, and a weaker user can influence it.**

:::law
Run these checks on your own machines, or where your written permission covers them. A bug bounty scope for a website almost never includes going further into the server.
:::

## The usual roads

| Road | Check | The problem |
|---|---|---|
| sudo rules | `sudo -l` | An allowed program can start a shell |
| [[SUID]] files | `find / -perm -4000 -type f 2>/dev/null` | A flexible program runs as root |
| Cron jobs | `cat /etc/crontab`, `ls -l /etc/cron.d` | Root runs a script that others can edit |
| Services | `systemctl cat name` | The program file or its settings can be changed |
| Secrets | Settings files, `.bash_history`, backups | A root password lies around |
| Groups | `id` | Membership of `docker` or `disk` is as good as root |
| Old kernel | `uname -r` | A known bug with no patch |

:::worked A path inside a script
Root's cron runs this every five minutes:

```bash
#!/bin/bash
cd /srv/site
tar czf /backup/site.tar.gz *
```

The script itself is locked. But the web user can create files in `/srv/site`. The shell replaces `*` with the names of the files there, and a file **name** that starts with two dashes looks like an **option** to `tar`. Some options of `tar` run commands.

So the right to create a file became the right to run commands as root. The repair is one word: `tar czf /backup/site.tar.gz -- *`. Better still, name the folder: `tar czf /backup/site.tar.gz -C /srv site`. And do not run the backup as root at all.
:::

:::spot
For everything that runs as root, ask:

1. Can a weaker user change the program?
2. Can they change its **folder**? Whoever controls the folder can replace the file.
3. Can they change something it reads, such as settings, input or environment variables?
4. Does it call other programs by short name, so that `PATH` decides which one runs?

Scripts such as LinPEAS collect all this quickly. They also produce much noise, so understand each finding before you report it.
:::

:::fix
- Give each service its own user, and only the access it needs.
- Files that root runs must belong to root and be writable only by root, and the same goes for each folder above them.
- Review sudo rules and SUID files after each change, and compare with a known good list.
- Use full paths in scripts, and quotes around variables.
- Install security updates automatically.
- Add limits in the service file: `NoNewPrivileges=yes`, `ProtectSystem=strict`, `User=appuser`.
:::

:::try
On a Linux machine that you own, run `sudo -l` and the SUID search. For each SUID program, write one line on why it needs the mark. You may find one that does not.
:::

```quiz
Q: A script is owned by root with mode 755, but its folder has mode 777. Root's cron runs it. Is this safe?
- [ ] Yes, nobody else can write to the script
- [x] No, anyone can rename it and put another file in its place
> Renaming and replacing are rights on the folder, not on the file. Always check both.

Q: Why does it matter that a user is in the docker group?
- [ ] They can use more memory
- [ ] They can read only their own containers
- [x] They can start a container that has the whole host disk in it, as root
> That is the same as root on the host, so treat the group like a list of admins.
```

@@ sys-windows | Windows and Active Directory | 12
Most offices run on Windows, joined together by [[Active Directory]]. It is one big address book of users, computers and rules. If you control it, you control the company. That makes it the main target in many serious break-ins.

## The parts

- **Domain:** the group of users and computers that are managed together.
- **Domain controller:** the server that holds the address book and checks logins.
- **Group Policy:** settings pushed to every machine.
- **Domain Admins:** the people who may do anything, anywhere.

## Kerberos in one minute

Windows domains log you in with [[Kerberos]]. It works like a fair:

1. You show your password at the entrance once and get a **wristband** (a ticket-granting ticket).
2. At each ride you show the wristband and get a **ride ticket** (a service ticket).
3. The ride accepts the ticket. It never sees your password.

Tickets are encrypted with keys made from passwords. Hold on to that.

:::worked Kerberoasting, and why long passwords win
Any normal user may ask for a ticket to any service. That is by design. Part of the ticket is encrypted with a key made from the **service account's** password.

So an attacker with one ordinary account asks for such a ticket, takes it home, and guesses the password offline. No lockout sees it. If the service account has the password `Summer2024`, it falls quickly. If the password is 25 random characters or more, or is managed by Windows itself, it does not fall.
:::

## How a small break-in grows

An attacker lands on one laptop. An admin once logged in there to help, and their credentials may still be in memory. The attacker uses them on the next machine, and the next. This is [[lateral movement]]. If every laptop has the same local admin password, one laptop is all of them.

:::spot
Logs worth knowing by number:

| Event | Meaning |
|---|---|
| 4624, 4625 | Login worked, login failed |
| 4672 | Someone logged in with special rights |
| 4720 | A user was created |
| 4728, 4732 | Someone was added to a security group |
| 4769 | A Kerberos service ticket was requested |

One user asking for many different service tickets in a minute deserves a look. So does an admin login on an ordinary laptop.
:::

:::fix
- **Separate the levels.** Domain admins log in only to domain controllers, never to laptops.
- **Windows LAPS** gives each computer its own local admin password and changes it.
- **Managed service accounts** (gMSA) have very long passwords that Windows changes by itself.
- Require [[MFA]] for remote and admin access.
- Keep very few Domain Admins, and check the list each month.
- Turn off old protocols such as SMBv1, and reduce NTLM.
- Test a restore of Active Directory **before** you need it.
:::

:::try
If you have a Windows computer, open Event Viewer, then Windows Logs, Security. You need to run it as administrator. Find your own last login (4624), and a failed one after typing a wrong password on purpose.
:::

```quiz
Q: What is the best defence against Kerberoasting?
- [ ] Locking accounts after five failed logins
- [x] Very long random passwords for service accounts, such as gMSA
- [ ] Hiding the names of services
> The guessing happens offline, so a lockout never triggers. Only a password that cannot be guessed helps.

Q: Why should a domain admin never log in to a normal laptop?
- [ ] It is too slow
- [ ] Laptops cannot use Kerberos
- [x] Their credentials may stay behind for whoever controls that laptop
> One infected laptop could then lead to the whole domain.
```

@@ sys-cloud | Cloud and containers | 12
In the cloud you rent parts of someone else's computers. The provider takes care of buildings, hardware and the base system. You take care of what you put on it and **how you set it up**. This is the shared responsibility model, and most cloud incidents happen on the customer's side of it.

## Identity is the new wall

In an office, the network was the border. In the cloud, nearly everything is an API call, and what counts is **who** is asking. The system that decides is [[IAM]]: identity and access management.

:::worked One star too many
```json
{
  "Effect": "Allow",
  "Action": "s3:*",
  "Resource": "*"
}
```

This rule was written for an app that needs to **read pictures** from one bucket. It lets the app read, change and delete **every** bucket in the account. If the app has one SSRF bug, an attacker gets all of that.

What it needed:

```json
{
  "Effect": "Allow",
  "Action": "s3:GetObject",
  "Resource": "arn:aws:s3:::shop-pictures/*"
}
```
:::

## The usual mistakes

- Storage open to the whole internet.
- Access keys in a public Git repository. Bots find them within minutes.
- Databases with a public address.
- Old keys that nobody remembers and nobody has removed.
- Logging switched off, so nobody can say what happened.

## Containers

A [[container]] is not a small virtual machine. It is a normal process with walls around it, and it **shares the kernel** with the host. So:

- Root in a container is closer to root on the host than you would like.
- `--privileged` takes most of the walls down.
- Mounting `/var/run/docker.sock` into a container gives it control over the host.
- An image is a pile of other people's software, and old images have old bugs.

:::spot
Ask of each cloud account: who can do everything? Which keys are older than 90 days? What can be reached from the internet? In a Dockerfile, look for a missing `USER`, a tag such as `latest`, and secrets in `ENV` or `COPY`. A secret in one layer stays in the image, even if a later layer deletes it.
:::

:::fix
- Start from nothing and add single rights. Avoid `*`.
- Use **roles** that hand out short-lived credentials, not long-lived keys.
- Protect the root or owner account with a hardware key or passkey, and do not use it daily.
- Block public storage for the whole account.
- For containers: run as a normal user, use a small base image, set the file system to read-only, drop capabilities, and scan images.

```bash
docker run --rm --read-only --cap-drop ALL \
  --security-opt no-new-privileges --user 1000:1000 my-app
```

- Turn on audit logs, and send them where an attacker cannot delete them.
- Set a **billing alert**. Strange costs are often the first sign.
:::

:::try
Look at the Docker command for Juice Shop in [Practice targets](#l-lab-targets). Which of the limits above does it use, and which could you add? A practice target needs fewer, but the thinking is the same.
:::

```quiz
Q: You find that an access key was pushed to a public repository ten minutes ago. What is the first step?
- [ ] Delete the file and push again
- [ ] Make the repository private
- [x] Switch the key off and replace it
> Assume that it has been copied. The key stays in the Git history, and bots watch public pushes.

Q: How is a container different from a virtual machine?
- [x] It shares the kernel with the host
- [ ] It has its own hardware
- [ ] It cannot use a network
> That makes it light, and it also makes the wall between container and host thinner.
```
