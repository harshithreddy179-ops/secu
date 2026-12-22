#!/usr/bin/env python3
import os
from Crypto.Cipher import AES
from Crypto.Util.Padding import pad, unpad
KEY=os.urandom(16)
def enc(m):
    iv=os.urandom(16); return iv+AES.new(KEY,AES.MODE_CBC,iv).encrypt(pad(m,16))
def oracle(ct):
    iv,c=ct[:16],ct[16:]
    try: unpad(AES.new(KEY,AES.MODE_CBC,iv).decrypt(c),16); return True
    except ValueError: return False
ct=enc(b"the password is swordfish")
def crack(prev,blk):
    inter=bytearray(16)
    for pv in range(1,17):
        f=bytearray(16)
        for k in range(1,pv): f[16-k]=inter[16-k]^pv
        for g in range(256):
            f[16-pv]=g
            if oracle(bytes(f)+blk):
                if pv==1:
                    t=bytearray(f); t[14]^=1
                    if not oracle(bytes(t)+blk): continue
                inter[16-pv]=g^pv; break
    return bytes(a^b for a,b in zip(inter,prev))
iv=ct[:16]; blks=[iv]+[ct[16+i:32+i] for i in range(0,len(ct)-16,16)]
out=b"".join(crack(blks[i-1],blks[i]) for i in range(1,len(blks)))
print("recovered:", unpad(out,16))
