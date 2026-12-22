@@ net-packets | Packets and layers | 10
When you load a page, your computer does not send one big message. It cuts everything into small [[packet|packets]], puts an address on each, and sends them off. Routers pass them along, and the other side puts them back in order.

## Envelopes inside envelopes

Each part of the job is done by a different layer. Every layer wraps the one above it, like an envelope in an envelope.

| Layer | Its question | Example | Address it uses |
|---|---|---|---|
| Application | What are we saying? | HTTP, DNS, SSH | A name or a path |
| Transport | Which program, and did it all arrive? | TCP, UDP | Port |
| Internet | Which machine in the world? | IP | IP address |
| Link | Which device on this local network? | Ethernet, Wi-Fi | MAC address |

People also talk about the seven-layer OSI model. It splits the same ideas more finely. When someone says "layer 7" they mean the application, and "layer 3" means IP.

## TCP shakes hands

[[TCP]] makes sure everything arrives, in order. It starts with three packets:

1. `SYN`: can we talk?
2. `SYN, ACK`: yes, can you hear me?
3. `ACK`: yes.

[[UDP]] skips all of that. It sends and hopes. That suits calls and games, where a late packet is useless, and small questions such as [[DNS]].

:::worked Opening a page, layer by layer
1. DNS over UDP: "what is the address of example.com?"
2. TCP: `SYN`, `SYN, ACK`, `ACK` with that address on port 443.
3. [[TLS]]: agree on keys and check the server's certificate.
4. HTTP inside TLS: `GET /`.

Someone on the path can see steps 1 and 2 and the size and timing of the rest. They cannot read step 4.
:::

:::spot Which layer is it?
Attacks belong to layers too. A fake access point is at the link layer. A port scan is at the transport layer. SQL injection is at the application layer. A firewall that reads only addresses and ports sees nothing wrong with SQL injection, because the envelope looks normal.
:::

:::fix
Protect each layer for what it is. Use strong Wi-Fi settings, filter addresses and ports, encrypt with TLS, and check input in the application. A layer cannot repair a bug that lives above it.
:::

:::try
In a terminal, run `ping -c 3 127.0.0.1`. Then try `traceroute example.com` (on Windows, `tracert example.com`). Each line is a router that passed your packet along. Asking the way like this is normal traffic and harms nobody.
:::

```quiz
Q: What does the second packet of a TCP handshake carry?
- [ ] SYN
- [x] SYN and ACK
- [ ] The web page
> The server accepts your request and asks for confirmation in the same packet.

Q: A firewall allows port 443. Can it stop SQL injection by checking ports?
- [ ] Yes, if it is fast enough
- [ ] Yes, because SQL uses another port
- [x] No, the attack is inside an allowed connection
> Addresses and ports are the outside of the envelope. The attack is in the letter.
```

@@ net-ip | IP addresses and subnets | 13
An IPv4 address is a 32-bit number. We write it as four numbers from 0 to 255, because `192.168.56.101` is easier to say than `11000000101010000011100001100101`.

## Network part and host part

Think of a street and a house number. The first bits name the **network**. The rest name the **host** on it. The number after the slash says how many bits belong to the network. This is [[CIDR]] notation.

`192.168.56.101/24` means: the first 24 bits (`192.168.56`) are the street, and the last 8 bits (`101`) are the house.

Machines on the same [[subnet]] talk directly. To reach any other network, they send packets to a router, the **gateway**.

## Counting

With 8 host bits there are 2⁸ = 256 addresses. Two are special: the first names the network and the last is the [[broadcast address]]. That leaves 254 for machines.

| Prefix | Mask | Addresses | Usable hosts |
|---|---|---|---|
| /24 | 255.255.255.0 | 256 | 254 |
| /25 | 255.255.255.128 | 128 | 126 |
| /26 | 255.255.255.192 | 64 | 62 |
| /28 | 255.255.255.240 | 16 | 14 |
| /30 | 255.255.255.252 | 4 | 2 |

One more network bit cuts the block in half.

:::worked Which network is 192.168.5.77/26 in?
1. `/26` leaves 6 host bits, so blocks have 2⁶ = 64 addresses.
2. In the last number, blocks start at 0, 64, 128 and 192.
3. 77 is between 64 and 127.
4. Network: `192.168.5.64`. Broadcast: `192.168.5.127`. Hosts: `.65` to `.126`.
:::

## Private ranges

These never appear on the public internet, so every home can reuse them:

- `10.0.0.0/8`
- `172.16.0.0/12`, which is `172.16` up to `172.31`
- `192.168.0.0/16`

Your router swaps private addresses for its public one. That is [[NAT]]. It hides your machines a little, but it is not a firewall.

There is also IPv6, with 128-bit addresses such as `2001:db8::1`. If you only write rules for IPv4, the IPv6 side of the same machine may be wide open.

:::spot A flat network
If the reception tablet, the payment system and the database all sit in one big /16, then one infected tablet can reach everything. Look for large blocks with very different kinds of machine inside.
:::

:::fix
Split the network by purpose: guests, staff, servers, payments. Put a firewall between the parts and allow only the paths that are needed. This is **segmentation**. It does not stop the first break-in. It stops the second, third and fourth.
:::

:::try
Do the Subnet trainer. The slider shows where the line between network and host falls.
:::

{{lab:subnet}}

```quiz
Q: How many usable hosts fit in a /27?
- [ ] 32
- [x] 30
- [ ] 27
> 32 − 27 = 5 host bits. 2⁵ = 32 addresses, minus the network and broadcast addresses.

Q: Which of these is a private address?
- [ ] 172.40.1.5
- [ ] 192.169.0.9
- [x] 172.20.1.5
> 172.16.0.0/12 runs from 172.16 to 172.31. The other two fall just outside the private ranges.
```

@@ net-ports | Ports, and scanning your own lab | 12
An IP address gets you to a machine. A [[port]] gets you to one program on it. There are 65,536 port numbers for TCP and the same for UDP, and well-known services have customary ones: 22 for SSH, 80 for HTTP, 443 for HTTPS.

Each open port is a program that listens to strangers. So the list of open ports is the list of doors. Making that list is called scanning, and the usual tool is Nmap.

:::law Scan only what is yours
Scanning a machine without permission can break the law or your internet contract, even if you touch nothing else. Use your own lab machines, or `scanme.nmap.org`, which the Nmap project offers for light test scans.
:::

## Three answers

| Answer to a SYN | Nmap says | Meaning |
|---|---|---|
| `SYN, ACK` | open | A program is listening |
| `RST` | closed | The machine is there, but nothing listens on that port |
| Nothing, or an error | filtered | A firewall is probably dropping it |

:::worked Scan your target
```bash
# is it up?
nmap -sn 192.168.56.102
# the 1,000 most common ports
nmap 192.168.56.102
# what exactly is running on the open ones?
nmap -sV -p 22,80,3306 192.168.56.102
```

```text Result
PORT     STATE  SERVICE  VERSION
22/tcp   open   ssh      OpenSSH 9.6
80/tcp   open   http     nginx 1.24.0
3306/tcp open   mysql    MySQL 8.0.36
```

Now ask a question for each line. SSH: do people log in with passwords? HTTP: what does the site do? MySQL: **why can I reach the database at all?** The third line is the finding.
:::

## Versions are a hint, not proof

A version number lets you look up known weaknesses, listed as [[CVE]] entries. But Linux distributions often repair a bug without changing the version number, and some servers show a false one. Treat a version as a reason to look closer.

:::spot Being scanned
In a log or a capture, a scan looks like one address touching many ports in a short time, with most tries refused. You will find one in the [Packet detective](#lab-packets) lab.
:::

:::fix
- Close what you do not need. A stopped service cannot be attacked.
- Bind internal services to `127.0.0.1` or to a private network.
- Use a firewall that refuses by default and allows by list.
- Scan **yourself** on a schedule, from outside. Compare each result with the last one. A new open port is news.

Moving a service to a strange port number stops only the laziest scans.
:::

:::try
If you have a lab, scan your target and write one sentence for each open port. If you do not, look at the result above and write what you would tell the owner about port 3306.
:::

```quiz
Q: Nmap says a port is "filtered". What does that usually mean?
- [ ] The port is open but slow
- [x] Something, often a firewall, is dropping the packets
- [ ] The machine is switched off
> No clear answer came back. A closed port would have sent a reset.

Q: What is the strongest protection for a service nobody uses?
- [ ] Move it to a high port
- [ ] Rename it
- [x] Turn it off
> A program that is not running cannot be attacked.
```

@@ net-web | DNS, HTTP and TLS | 13
Three protocols carry most of what you do online. DNS finds the machine, TLS protects the conversation, and HTTP is the conversation.

## DNS: names to numbers

[[DNS]] turns `www.example.com` into an address. Records have types:

| Type | Holds |
|---|---|
| `A`, `AAAA` | An IPv4 or IPv6 address |
| `CNAME` | Another name to look up |
| `MX` | Where to deliver mail |
| `TXT` | Free text, often proof of who owns a domain |

```bash
dig +short example.com A
```

Plain DNS is not encrypted. Someone on your network can see which names you look up, even if the sites use HTTPS.

## HTTP: a request and a response

[[HTTP]] is text, and you can read it.

```text Request
GET /account HTTP/1.1
Host: shop.example
Cookie: session=8f2c...
```

```text Response
HTTP/1.1 200 OK
Content-Type: text/html
Set-Cookie: session=8f2c...; Secure; HttpOnly; SameSite=Lax

<h1>Hello Asha</h1>
```

`GET` asks for something. `POST` sends something. `PUT` and `PATCH` change, and `DELETE` removes. The number in the answer tells you how it went: 2xx worked, 3xx go elsewhere, 4xx you made a mistake, 5xx the server did.

HTTP has no memory. Each request stands alone, so the server gives you a [[cookie]] and recognises you when it comes back. **Whoever holds your session cookie is you**, as far as the server knows.

## TLS: privacy and proof

[[HTTPS]] is HTTP inside [[TLS]]. It gives you three things: nobody on the path can read the traffic, nobody can change it unnoticed, and the [[certificate]] proves that the server controls that name.

It does **not** prove that the site is honest. A thief can get a valid certificate for `my-bank-login.example`. The padlock says "you are really talking to this name", and nothing more.

:::worked Coffee shop Wi-Fi
You log in over plain HTTP. Your password travels as text, and anyone on the same Wi-Fi with a packet tool can read it. Over HTTPS the same person sees only that you talked to that server, when, and roughly how much.
:::

:::spot
- A login page on `http://`, or an HTTPS page that sends its form to `http://`.
- Session cookies without `Secure` and `HttpOnly`.
- Certificate warnings that everyone has learned to click through.
:::

:::fix
Use HTTPS for everything and redirect HTTP to it. Send this header, so that browsers never try HTTP again:

```text
Strict-Transport-Security: max-age=31536000
```

Renew certificates automatically. Give session cookies `Secure`, `HttpOnly` and `SameSite`. Allow only TLS 1.2 and 1.3.
:::

:::try
Open your browser's developer tools (F12), choose the Network tab, and load a page you use often. Click the first line. Find the method, the status, one request header and one response header.
:::

```quiz
Q: A site has a valid HTTPS certificate. What do you know?
- [x] You are talking to the name in the address bar, and others cannot read it
- [ ] The company is trustworthy
- [ ] The site has no bugs
> TLS protects the road. It says nothing about the people at the other end.

Q: What does the HttpOnly flag on a cookie do?
- [ ] Sends the cookie only over plain HTTP
- [x] Stops JavaScript in the page from reading it
- [ ] Makes the cookie last longer
> If an attacker manages to run script in the page, they cannot simply read the session cookie. The name is confusing, because it has nothing to do with HTTPS. That is the Secure flag.
```

@@ net-wireshark | Reading traffic with Wireshark | 12
Wireshark records the packets that pass your network card and lets you read them. It is the closest thing networking has to a microscope. It also ends arguments: a program may claim it encrypts, but the packets show what it really does.

:::law
Capture only on networks you own or are allowed to monitor. Recording other people's traffic without permission is illegal in many places, even on open Wi-Fi.
:::

## Two kinds of filter

A **capture filter** decides what to record. A **display filter** decides what to show from what you recorded. You will mostly use display filters:

| Filter | Shows |
|---|---|
| `ip.addr == 10.0.0.5` | To or from this address |
| `tcp.port == 80` | One port, either side |
| `http` or `dns` | One protocol |
| `tcp.flags.syn == 1 && tcp.flags.ack == 0` | New connection attempts |
| `frame contains "password"` | A word anywhere in the packet |

Join tests with `&&` and `||`. Put `!` in front to turn one round. Right-click a packet and choose **Follow, TCP Stream** to read a whole conversation as text.

:::worked From 40,000 packets to one
Someone reports that a laptop is "acting strange". You have a capture.

1. **Statistics, Conversations**: who talks most? One outside address has 300 short connections.
2. `ip.addr == 203.0.113.90`: look only at those.
3. Look at the **time** column. One packet every 45 seconds, always 312 bytes.
4. People do not click every 45 seconds all night. This is a [[beacon]].

You did not need to decrypt anything. Rhythm and size told the story.
:::

:::spot Patterns to know
- **Scan:** one source, many ports, almost no data.
- **Beacon:** regular timing, similar sizes, one destination.
- **Clear-text login:** `http.request.method == "POST"` and a readable body.
- **Data leaving:** far more bytes going out than coming in, at a strange hour.
- **DNS misuse:** very long, random-looking names, many a minute.
:::

:::fix
Encrypt everything that carries secrets, inside the office too. Restrict outbound traffic, so that infected machines cannot call anywhere they like. Collect flow records (who talked to whom, when and how much), because you cannot keep every packet forever.
:::

:::try
Six questions on one capture are waiting in the lab. The filter box there uses the same language as Wireshark.
:::

{{lab:packets}}

```quiz
Q: Which filter shows only the first packet of each new TCP connection?
- [ ] tcp.port == 1
- [x] tcp.flags.syn == 1 && tcp.flags.ack == 0
- [ ] http && dns
> The opening packet has SYN set and ACK not set. The reply has both.

Q: The traffic is encrypted. What can you still learn from a capture?
- [ ] Nothing at all
- [ ] The passwords, with enough time
- [x] Who talked to whom, when, how often and how much
> Encryption hides contents, not the pattern. Beacons are often found by timing alone.
```
