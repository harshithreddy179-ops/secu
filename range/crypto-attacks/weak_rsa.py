#!/usr/bin/env python3
import math, random
from Crypto.Util.number import getPrime, inverse, long_to_bytes, bytes_to_long, isPrime
def nxt(x):
    x+=1 if x%2==0 else 2
    while not isPrime(x): x+=2
    return x
p=getPrime(512); q=nxt(p+random.randint(2,1<<20)); n=p*q; e=65537
c=pow(bytes_to_long(b"topsecret"),e,n)
a=math.isqrt(n); a+=0 if a*a>=n else 1
while True:
    b2=a*a-n; b=math.isqrt(b2)
    if b*b==b2: break
    a+=1
fp,fq=a-b,a+b; d=inverse(e,(fp-1)*(fq-1))
print("gap q-p:",q-p,"  factored:",fp*fq==n)
print("recovered:", long_to_bytes(pow(c,d,n)))
