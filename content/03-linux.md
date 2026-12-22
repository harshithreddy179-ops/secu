@@ linux-files | Files and folders | 11
Most servers run Linux, and most security tools expect it. You do not need to love the command line, but you do need to stop being afraid of it. It is a conversation: you type a short sentence, and the computer answers.

## The shape of a command

```bash
ls -l /etc
```

The first word is the program. Words that start with a dash are options, which change how it behaves. The rest says what to work on. Here: list, in long form, the folder `/etc`.

The program that reads your line is called the [[shell]].

## One tree

Linux has one tree of folders, and it starts at `/`.

| Folder | What lives there |
|---|---|
| `/home/you` | Your own files. The short name is `~` |
| `/etc` | Settings for the system |
| `/var/log` | Logs |
| `/tmp` | Temporary files. Everyone can write here |
| `/usr/bin` | Programs |
| `/root` | The home of the [[root]] user |

A path that starts with `/` is **absolute**: it means the same thing from anywhere. Any other path is **relative** to where you are. `.` is here and `..` is one folder up.

:::worked Looking around a new machine
```bash
pwd                 # where am I?
ls -la              # what is here, with hidden files
cd /var/log         # go to the logs
ls -lt | head       # newest first, only the top lines
less syslog         # read a long file. Press q to leave
cd -                # go back to where I was
```
:::

## Hidden is not protected

A file whose name starts with a dot does not show in a plain `ls`. That is only tidiness. `ls -a` shows it. Settings live in such files, and sometimes secrets do too: `.bash_history` keeps the commands you typed, and `.ssh` holds your login keys.

:::spot
On a machine you own or may test, these places often hold something that should not be there:

- `.bash_history`, when someone typed a password as part of a command.
- `/tmp` and `/var/backups`, for forgotten copies.
- Files ending in `.bak`, `.old` or `.env`.
- `find / -name '*.env' -type f 2>/dev/null` searches everywhere. The last part hides error messages.
:::

:::fix
Do not type secrets as part of a command. Let the program ask you, or read them from a file that only its user can open. Delete old copies. Remember that a secret which was ever in a shared place should be **changed**, not only deleted. You cannot know who copied it.
:::

:::try
Start the [Terminal lab](#lab-terminal) and solve the first two steps. They need only `ls`, `cd` and `cat`.
:::

```quiz
Q: You are in /home/asha/notes. Where does "cd ../.." take you?
- [x] /home
- [ ] /home/asha
- [ ] /
> Each .. goes up one folder: first to /home/asha, then to /home.

Q: What does a dot at the start of a file name do?
- [ ] It encrypts the file
- [ ] It stops other users from reading it
- [x] It hides the file from a plain ls
> It is only a display habit. Permissions decide who can read a file.
```

@@ linux-perms | Permissions, sudo and SUID | 13
Linux decides who may do what with a very small set of rules. A single wrong letter in those rules is behind a great many break-ins.

## Reading the line

```text
-rw-r----- 1 asha staff 812 Mar 14 09:20 budget.txt
```

Take the first part in pieces: `-` `rw-` `r--` `---`.

- The first character is the type. `-` is a file and `d` is a folder.
- `rw-` is for the **owner**, asha: read and write.
- `r--` is for the **group**, staff: read only.
- `---` is for **others**: nothing.

On a folder, `x` means you may enter it, `r` means you may list it, and `w` means you may add and delete files inside.

## The numbers

Read is 4, write is 2, run is 1. Add them for each group of people.

| Mode | Letters | Use |
|---|---|---|
| `600` | `rw-------` | Private keys and secrets |
| `644` | `rw-r--r--` | Ordinary files |
| `700` | `rwx------` | A private folder or script |
| `755` | `rwxr-xr-x` | Programs and public folders |
| `777` | `rwxrwxrwx` | Almost always a mistake |

## Root and sudo

[[Root]] can do anything. `sudo` lets a normal user run chosen commands as root. The list of who may run what lives in `/etc/sudoers`. Run `sudo -l` to see your own list.

## SUID

Some programs need more power than the person who starts them. `passwd` must change a file that only root may write. So it has a special mark called [[SUID]]: it runs as its **owner**, whoever starts it. You see it as an `s`:

```text
-rwsr-xr-x 1 root root 68208 /usr/bin/passwd
```

A careful program with SUID is fine. A flexible one is a gift to an attacker, because anyone who runs it borrows root's power.

:::worked One line too generous
An admin wants the web team to edit one configuration file as root, and writes this in the sudo rules:

```text
webteam ALL=(root) NOPASSWD: /usr/bin/vim /etc/nginx/nginx.conf
```

It looks narrow: one editor, one file. But `vim` can start a shell from inside itself. That shell runs as root. The rule gives away the whole machine. The safer way is `sudoedit`, which edits a copy with your own rights.
:::

:::spot
On a machine you own or may test:

```bash
find / -perm -4000 -type f 2>/dev/null   # SUID programs
find / -perm -0002 -type f 2>/dev/null   # files anyone can change
sudo -l                                  # what may I run as root?
```

Compare the SUID list with a fresh install. An editor, a scripting language or a home-made program on that list deserves a hard look.
:::

:::fix
- Remove the mark: `chmod u-s /path/to/program`.
- Close files down: `chmod 640 file`, and set the right owner with `chown`.
- In sudo rules, allow exact commands that cannot start other programs. Never allow editors, pagers or languages.
- Never "solve" a permission error with `777`. Find out who needs access, and give it to them.
:::

:::try
Work out by hand: what is the number for `rwxr-x---`? What do the letters look like for `640`? Then do step 5 of the [Terminal lab](#lab-terminal).
:::

```quiz
Q: What is the right mode for a private SSH key?
- [ ] 644
- [x] 600
- [ ] 777
> Only the owner should read or write it. SSH refuses to use a key that others can read.

Q: A program owned by root has the SUID mark. You start it as a normal user. Whose power does it run with?
- [x] Root's
- [ ] Yours
- [ ] The group's
> SUID means "run as the owner". That is why every such program must be careful with its input.
```

@@ linux-text | Pipes and text tools | 12
Security work is full of long text: logs, lists of addresses, output from tools. Linux gives you small programs that each do one thing, and a way to join them. That is often faster than writing a script.

## The pipe

The `|` sign sends the output of one program into the next.

```bash
cat access.log | grep 404 | wc -l
```

Read it left to right: show the file, keep lines with 404, count them.

## The tools you will use every week

| Tool | Job | Example |
|---|---|---|
| `grep` | Keep matching lines | `grep -i error app.log` |
| `grep -v` | Drop matching lines | `grep -v 'robot' access.log` |
| `awk` | Pick columns | `awk '{print $1}'` |
| `cut` | Pick columns by a separator | `cut -d: -f1 /etc/passwd` |
| `sort` | Put in order | `sort -n` for numbers |
| `uniq -c` | Count repeats | Needs sorted input |
| `head`, `tail` | First or last lines | `tail -f` follows a live log |
| `sed` | Replace text | `sed 's/old/new/'` |

:::worked Who is making all this noise?
A web log starts each line with an address. You want the busiest visitors.

```bash
awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -5
```

1. `awk` keeps the first column, the address.
2. `sort` puts equal addresses next to each other.
3. `uniq -c` merges neighbours and counts them. Without `sort` it would miss repeats that are far apart.
4. `sort -rn` puts the biggest count first.
5. `head -5` keeps five.

Build it one piece at a time and look at the output after each. Nobody writes the whole line at once.
:::

## Output has two channels

Normal output and error messages travel apart. `2>/dev/null` throws away the errors. `> file` writes the output to a file and **replaces** what was there. `>>` adds to the end. Mixing up the last two has deleted many people's notes.

:::spot A shell that reads too much
The shell gives meaning to characters such as `;`, `|`, `$`, `*` and backquotes. If a program builds a shell command from something a visitor typed, the visitor can add their own command. A file named `notes; rm -rf ~` is a legal file name. You will meet this again as command injection in module 6.
:::

:::fix
In your own scripts, put quotes around variables: `"$file"`, not `$file`. Put `--` before file names, so that a name starting with a dash is not read as an option. In a program, start other programs with a list of arguments, not with one long string.
:::

:::try
Finish the Terminal lab. Step 6 is the pipeline above, on a log with one very loud visitor.
:::

{{lab:terminal}}

```quiz
Q: Why does "uniq -c" usually come after "sort"?
- [ ] sort removes empty lines
- [x] uniq only merges lines that are next to each other
- [ ] uniq cannot read files
> Sorting brings equal lines together, so that they can be counted.

Q: You run "echo test > notes.txt" on a file with a month of notes. What happens?
- [ ] "test" is added at the end
- [ ] Nothing, the file is protected
- [x] Your notes are replaced by one word
> A single > empties the file first. Use >> to add to it.
```

@@ linux-proc | Processes, cron and SSH | 12
A server is a set of programs that never stop. To defend one, you need to know what is running, what starts by itself, and how people get in.

## Processes

Each running program is a process with a number, the PID, and an owner.

```bash
ps aux              # everything that is running
ps aux | grep nginx # only one program
top                 # live view. Press q to leave
kill 4312           # ask process 4312 to stop
kill -9 4312        # stop it by force, as a last resort
```

The owner matters. A web server that runs as root gives an attacker root on the day it breaks. One that runs as `www-data` gives far less.

## What is listening?

```bash
sudo ss -tlnp
```

This lists each TCP [[port]] that waits for connections, with the program behind it. `127.0.0.1:5432` is only for this machine. `0.0.0.0:5432` is open to every network the machine is on.

## Things that start by themselves

**Services** are run by systemd: `systemctl list-units --type=service`. **Cron** runs commands on a timer. Your own list is `crontab -l`. The system's lists are in `/etc/crontab` and `/etc/cron.d/`.

```text
# minute hour day month weekday  user  command
  0      2    *   *     *        root  /opt/backup.sh
```

:::worked A backup that anyone can edit
The line above runs `/opt/backup.sh` as root at 2 in the morning. You look at the file:

```text
-rwxrwxrwx 1 root root 214 /opt/backup.sh
```

Everyone can change it. So any user can add a line, and root will run it tonight. The timer is fine and the script is fine. The permission is the bug. The repair is `chmod 700 /opt/backup.sh`, plus a check that its folder is not open to everyone either.
:::

## SSH

[[SSH]] gives you a shell on another machine through an encrypted connection. You can log in with a password, but a **key pair** is better. The private key stays with you. The public key goes on the server.

```bash
ssh-keygen -t ed25519          # make a key pair. Give it a passphrase
ssh-copy-id kali@192.168.56.101  # put the public key on your lab machine
ssh kali@192.168.56.101
```

The first time you connect, SSH shows a fingerprint of the server and asks if you trust it. If that fingerprint changes later, SSH warns you loudly. Do not ignore it. Either the server was rebuilt or someone is standing in the middle.

:::spot
Signs of trouble on a server: a program running from `/tmp`, a cron line you did not write, a new key in `~/.ssh/authorized_keys`, a listening port nobody can explain, or many `Failed password` lines in the log.
:::

:::fix
- Run each service as its own user with few rights.
- Stop what you do not need: `sudo systemctl disable --now name`.
- In `/etc/ssh/sshd_config` set `PasswordAuthentication no` and `PermitRootLogin no`. Test your key in a **second** window before you close the first one, or you may lock yourself out.
:::

:::try
On any Linux machine you own, run `sudo ss -tlnp`. For each line, answer: what is it, who needs it, and should the whole network reach it?
:::

```quiz
Q: A database listens on 0.0.0.0:5432, but only programs on the same machine use it. What is the best change?
- [x] Make it listen on 127.0.0.1
- [ ] Move it to port 5433
- [ ] Give it a longer name
> If only local programs need it, nobody else should be able to reach it. A new port number hides nothing.

Q: SSH warns that a server's fingerprint has changed. What should you do?
- [ ] Type yes and carry on
- [ ] Delete your private key
- [x] Find out why before you connect
> It may be a rebuilt server, or someone between you and it. Ask the owner first.
```
