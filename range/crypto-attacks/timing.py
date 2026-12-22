#!/usr/bin/env python3
import time
SECRET="s3cr3t"
def naive(a,b):
    if len(a)!=len(b): return False
    for x,y in zip(a,b):
        if x!=y: return False
        time.sleep(0.0005)
    return True
def t(g):
    s=time.perf_counter(); naive(g,SECRET); return time.perf_counter()-s
for g in ["xxxxxx","s3xxxx","s3cr3x"]:
    med=sorted(t(g) for _ in range(9))[4]
    print(f"{g!r}: {med*1000:5.2f} ms")
print("fix: hmac.compare_digest checks every byte, constant time")
