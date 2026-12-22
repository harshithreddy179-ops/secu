# Local lab: Active Directory

## The crackable core (runs anywhere)

`kerberoast_core.py` reproduces the cryptographic heart of Kerberoasting
without a Domain Controller: it builds an RC4-HMAC service ticket with a weak
password and cracks it from a wordlist, exactly as an attacker does offline.

```bash
cd range/active-directory
python3 kerberoast_core.py      # needs: pip install pycryptodome
```

## The full domain (a VM lab)

Kerberoasting end to end, delegation abuse, BloodHound paths and DCSync need a
real Windows Domain Controller, which cannot run in a browser or this course's
container. Build one in an **isolated** virtual network with no route to
anything real:

- **GOAD (Game of Active Directory)** — a free, deliberately vulnerable
  multi-machine AD lab. Follow its own setup, and keep it on a host-only
  network.
- **Microsoft evaluation Windows Server + Windows client VMs** — build a small
  domain by hand to learn the moving parts.

Tools you will use inside the lab: `impacket` (GetUserSPNs, secretsdump),
`BloodHound`, `hashcat` (mode 13100 for RC4, 19700 for AES).

## Safety

Only ever run these techniques inside a lab domain you built for the purpose,
on an isolated network. Never point them at a domain you do not own.
