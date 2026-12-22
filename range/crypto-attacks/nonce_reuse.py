#!/usr/bin/env python3
import os
from Crypto.Cipher import AES
key=os.urandom(16); nonce=os.urandom(12)
m1=b"transfer 100 to bob"; m2=b"transfer 999 to eve"
c1=AES.new(key,AES.MODE_GCM,nonce=nonce).encrypt(m1)
c2=AES.new(key,AES.MODE_GCM,nonce=nonce).encrypt(m2)
ks=bytes(a^b for a,b in zip(c1,m1))
print("known :", m1)
print("recovered:", bytes(a^b for a,b in zip(c2,ks)))
