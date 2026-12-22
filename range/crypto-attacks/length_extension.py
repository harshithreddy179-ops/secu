#!/usr/bin/env python3
import hashlib, struct
K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]
M=0xffffffff
def rr(x,n): return ((x>>n)|(x<<(32-n)))&M
def comp(st,b):
    w=list(struct.unpack('>16L',b))
    for i in range(16,64):
        s0=rr(w[i-15],7)^rr(w[i-15],18)^(w[i-15]>>3); s1=rr(w[i-2],17)^rr(w[i-2],19)^(w[i-2]>>10)
        w.append((w[i-16]+s0+w[i-7]+s1)&M)
    a,b_,c,d,e,f,g,h=st
    for i in range(64):
        t1=(h+(rr(e,6)^rr(e,11)^rr(e,25))+((e&f)^(~e&g))+K[i]+w[i])&M
        t2=((rr(a,2)^rr(a,13)^rr(a,22))+((a&b_)^(a&c)^(b_&c)))&M
        h,g,f,e,d,c,b_,a=g,f,e,(d+t1)&M,c,b_,a,(t1+t2)&M
    return [(x+y)&M for x,y in zip(st,[a,b_,c,d,e,f,g,h])]
def padb(n): return b'\x80'+b'\x00'*((55-n)%64)+struct.pack('>Q',n*8)
secret=b"supersecretkey"; data=b"user=guest"
mac=hashlib.sha256(secret+data).hexdigest()
glue=padb(len(secret)+len(data)); total=len(secret)+len(data)+len(glue); ext=b"&admin=true"
st=list(struct.unpack('>8L',bytes.fromhex(mac))); mm=ext+padb(total+len(ext))
for i in range(0,len(mm),64): st=comp(st,mm[i:i+64])
forged=''.join(f'{x:08x}' for x in st)
real=hashlib.sha256(secret+data+glue+ext).hexdigest()
print("forged ends with:", ext.decode())
print("forgery accepted:", forged==real)
