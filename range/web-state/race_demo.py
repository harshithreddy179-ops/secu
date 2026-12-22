#!/usr/bin/env python3
# Race condition on a one-use voucher, with and without a lock.
import threading, time
def run(use_lock):
    bal={"uses_left":1,"granted":0}; lock=threading.Lock()
    def redeem():
        if use_lock: lock.acquire()
        try:
            if bal["uses_left"]>0:
                time.sleep(0.05); bal["uses_left"]-=1; bal["granted"]+=1
        finally:
            if use_lock: lock.release()
    ts=[threading.Thread(target=redeem) for _ in range(20)]
    [t.start() for t in ts]; [t.join() for t in ts]; return bal["granted"]
print("no lock:  granted", run(False), "times (should be 1)")
print("with lock: granted", run(True), "times")
