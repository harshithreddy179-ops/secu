@@ lab-design | Design a safe lab | 11
A lab is a place where you can break things and nobody gets hurt. Before you install anything, decide what may talk to what. That is the whole design.

If your laptop has 4 GB of memory, you can skip the installing in this module. The labs on this site need only a browser. Read these lessons for the ideas, and come back when you have a bigger machine.

## Virtual machines

A [[virtual machine]] is a full computer that runs as a program inside yours. The program that runs it is a [[hypervisor]], such as VirtualBox. Your real computer is the **host**. The virtual one is the **guest**.

A guest has its own disk and its own memory. If you break it, you delete it or go back to a saved state. That makes it a good place for attack tools and for targets full of holes.

## Four ways to wire the network

This choice matters more than any other. In VirtualBox you set it for each network card of a machine.

| Mode | Guest reaches the internet | Your home network reaches the guest | Use it for |
|---|---|---|---|
| NAT | Yes | No, unless you forward a port | Updates and downloads |
| Host-only | No | No. Only your computer and other guests on it | Vulnerable targets |
| Internal | No | No. Not even your own computer | Fully closed exercises |
| Bridged | Yes | **Yes**, like another device in the house | Almost never in a lab |

:::worked A simple and safe layout
- **Kali**, your attack machine, has two network cards. Card 1 is [[NAT]], for updates. Card 2 is a [[host-only network]], to reach the target.
- **The target** has one card: host-only. It has no road to the internet and nobody outside can reach it.

VirtualBox commonly uses `192.168.56.0/24` for host-only networks. So Kali might be `192.168.56.101` and the target `192.168.56.102`.
:::

:::spot A dangerous setup
- A vulnerable machine on **Bridged** mode. Anyone on the same Wi-Fi can attack it, and then use it to attack others.
- A target with port forwarding switched on.
- Shared folders between your real computer and a machine you expect to be broken into.
- Your real passwords or personal files inside any guest.
:::

:::fix
Choose the mode before you first start a machine, not after. Keep targets host-only. Turn off shared folders and the shared clipboard for targets. Give targets no accounts or passwords that you use anywhere else. When you finish, shut the target down.
:::

:::try
Draw three boxes on paper: host, Kali, target. Draw a line for each connection you want. Then check: is there any line from the target to the internet, or to other devices in your home? If there is, change the plan.
:::

```quiz
Q: Which network mode should a deliberately vulnerable machine use?
- [ ] Bridged
- [x] Host-only
- [ ] NAT with port forwarding
> Host-only keeps it reachable from your own computer and nowhere else.

Q: Why is bridged mode a poor choice for a target?
- [x] It puts the target on your home network, where other devices can reach it
- [ ] It is slower than the others
- [ ] It stops the target from starting
> A bridged guest looks like one more device in the house. A weak one puts everybody at risk.
```

@@ lab-kali | Install VirtualBox and Kali | 14
Kali Linux is a version of Linux that comes with security tools installed. You could add the same tools to any Linux, but Kali saves you a day of setting up.

## What you need

- A 64-bit computer with 8 GB of memory or more. You can try with less, but it will be slow.
- About 60 GB of free disk space to be comfortable.
- Virtualisation switched on. If VirtualBox complains about VT-x or AMD-V, turn it on in your computer's BIOS or UEFI settings.
- On newer Macs with Apple chips, check the VirtualBox site for current support. UTM is a common alternative there, with the ARM version of Kali.

## Download, then check

Get VirtualBox from [virtualbox.org](https://www.virtualbox.org/) and the ready-made VirtualBox image of Kali from [kali.org](https://www.kali.org/get-kali/). Always use the official site. A changed copy of a security tool is a perfect trap for people who want security tools.

Next to each download, Kali shows a long string called a SHA256 sum. This is a [[hash]], a fingerprint of the file. If one byte differs, the whole fingerprint changes.

:::worked Compare the fingerprint
Run the line for your system, with your real file name.

```bash Linux
sha256sum kali-linux-2026.2-virtualbox-amd64.7z
```

```bash macOS
shasum -a 256 kali-linux-2026.2-virtualbox-amd64.7z
```

```powershell Windows PowerShell
Get-FileHash .\kali-linux-2026.2-virtualbox-amd64.7z
```

Compare all of it with the one on the website, not only the first few characters. If they differ, delete the file and download it again.
:::

## Import it

1. Unpack the `.7z` file. On Windows use the official 7-Zip. On Linux: `7z x` and the file name.
2. In VirtualBox choose **Add**, and open the `.vbox` file from the folder you unpacked.
3. Open **Settings, Network**. Set adapter 1 to NAT. Switch on adapter 2 as host-only.
4. Start it. Log in with the user name `kali` and the password `kali`.

## First things to do inside

```bash
# choose your own password, because everyone knows the default one
passwd
# get the latest packages
sudo apt update && sudo apt full-upgrade -y
# see your network addresses
ip a
```

## Snapshots

A [[snapshot]] saves the exact state of a machine. Shut Kali down, open the Snapshots view, and take one called "clean and updated". When something breaks, and it will, you go back in seconds.

:::spot
Signs that something went wrong: the hash does not match, the file came from a site that is not `kali.org`, the installer asks you to switch off your antivirus, or the machine still has the default password a week later.
:::

:::fix
Download again from the official site and compare the whole hash. Change the default password first. Take a snapshot when the machine is healthy, not after trouble has started. Keep one or two snapshots, because each one uses disk space.
:::

:::try
Make a small text file on your computer and work out its SHA256. Change one letter, save it, and do it again. Compare the two results.
:::

```quiz
Q: The first six characters of your file's hash match the website, but the rest do not. What do you do?
- [ ] Use it, since six matching characters are enough
- [ ] Rename the file and check again
- [x] Delete it and download it again from the official site
> A hash matches completely or not at all. Changing the name does not change the hash, because only the contents count.

Q: When is the best time to take a snapshot?
- [x] When the machine is clean, updated and working
- [ ] While an attack is running
- [ ] Only after something breaks
> A snapshot takes you back to that moment, so save a moment that you want to return to.
```

@@ lab-targets | Practice targets with Docker | 11
You need something to attack that is yours. The easiest way is a container: a program packed with everything it needs, started with one command and thrown away afterwards. The most common tool for this is [[Docker]].

## Juice Shop

OWASP Juice Shop is a modern online shop, built on purpose with many security holes. It keeps a scoreboard of the ones you find. Start it like this:

```bash
docker run --rm -p 127.0.0.1:3000:3000 bkimminich/juice-shop
```

Then open `http://127.0.0.1:3000` in your browser. Press Ctrl and C in the terminal to stop it.

:::worked Read the command piece by piece
| Piece | Meaning |
|---|---|
| `docker run` | Start a container from an image, and download the image if needed |
| `--rm` | Delete the container when it stops, so each start is fresh |
| `-p 127.0.0.1:3000:3000` | Connect port 3000 on **this machine only** to port 3000 in the container |
| `bkimminich/juice-shop` | The name of the image |
:::

## The part people leave out

Many guides write `-p 3000:3000`. Without an address, Docker listens on **every** network your computer is on. Anyone in the same café could open your vulnerable shop. On many Linux systems Docker also adds its own firewall rules, so a simple firewall such as `ufw` may not protect you.

The address `127.0.0.1` always means "this computer". Keep it in the command.

:::spot
Check what your containers listen on:

```bash
docker ps
```

Look at the PORTS column. `127.0.0.1:3000->3000/tcp` is private. `0.0.0.0:3000->3000/tcp` is open to the network.
:::

:::fix
Stop the container with `docker stop` and its id. Start it again with `127.0.0.1:` in front of the port. Make this a habit for every practice target, and write the full command in your notes so that you copy the safe version.
:::

## What about the online demo?

Juice Shop has a public demo site. It is there to show what the shop looks like. It is **not** for practising attacks, because other people share it. Run your own copy.

## If you cannot run Docker

You do not need it for this course. The labs here teach the same ideas in your browser. PortSwigger's Web Security Academy also gives you a private target for each of its exercises, with nothing to install.

:::try
If you have Docker, start Juice Shop with the safe command. Open it, make a test account with a made-up email address, and find the scoreboard. A hint: not every page is in the menu, but the browser has already downloaded the code that knows them all.
:::

```quiz
Q: What does the 127.0.0.1 in the command do?
- [ ] It makes the shop faster
- [ ] It sets the address of the container
- [x] It lets only your own computer connect
> Without it, Docker listens on every network you are connected to.

Q: Is it fine to practise attacks on the public Juice Shop demo?
- [ ] Yes, it is vulnerable on purpose
- [x] No, run your own copy
> The demo is a shared display. A private copy takes one command.
```

@@ lab-safety | Stay safe and fix problems | 10
A good lab protects three parties: you, the people around you, and strangers on the internet. It also breaks often, so this lesson covers both.

## Five habits

1. **Check the address before you press Enter.** One wrong digit in a scan can point at a system that is not yours.
2. **Keep targets offline.** Host-only, or `127.0.0.1`.
3. **Use throwaway data.** Made-up names, made-up passwords, no real email address.
4. **Do not download malware** to "see what it does". Handling it safely is a skill of its own, with its own kind of lab.
5. **Clean up.** Stop targets when you finish. Go back to a clean snapshot now and then.

:::worked A pre-scan check
Before any scan, say these three lines to yourself.

```text
My address:      192.168.56.101   (from: ip a)
Target address:  192.168.56.102   (my own machine)
Same network:    192.168.56.0/24  (host-only)
```

If you cannot fill in all three, do not start the scan.
:::

## When things do not work

| What you see | Likely cause | What to try |
|---|---|---|
| VT-x or AMD-V is not available | Virtualisation is off, or another hypervisor is using it | Turn it on in the BIOS or UEFI. On Windows, check whether Hyper-V is on |
| The guest is very slow | Too little memory | Give it 2 to 4 GB. Close your browser on the host |
| Kali has no internet | Wrong network card | Check that adapter 1 is NAT and connected |
| Kali cannot reach the target | They are on different networks | Both need a card on the same host-only network. Compare `ip a` on each |
| Port 3000 is already in use | Another copy is running | `docker ps`, then stop the old one |
| Permission denied from Docker | Your user is not allowed to use it | Put `sudo` in front. Membership of the `docker` group is as powerful as root, so think before you add it |

:::spot Find where it breaks
Test the connection one step at a time. Can the machine reach itself? `ping -c 1 127.0.0.1`. Can it reach its neighbour? `ping -c 1` and the target address. Can it reach the internet by number? `ping -c 1 1.1.1.1`. Can it look up names? `ping -c 1 example.com`. The first test that fails shows you where to look. If only the last one fails, the problem is [[DNS]].
:::

:::fix
Change one thing at a time and test after each change. Write down what you changed. If you are lost, return to your clean snapshot. That is what it is for, and it is not cheating.
:::

:::try
Fill in the three lines of the pre-scan check for your own lab. If you have no lab, use the example above and work out how many machines that network could hold. You will check your answer in module 4.
:::

```quiz
Q: Kali can ping 1.1.1.1 but not example.com. What is broken?
- [ ] The network card
- [x] Name lookup (DNS)
- [ ] The snapshot
> Traffic reaches the internet, so the card and the route work. Only turning a name into an address fails.

Q: You are about to scan 192.168.56.12 but your target is 192.168.56.102. What does this show?
- [ ] Private addresses are always safe to scan
- [ ] The scan would fix the address itself
- [x] You should check the address before every scan
> A private address can still belong to someone else, such as a housemate or an office machine.
```
