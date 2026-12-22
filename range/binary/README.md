# Local lab: from overflow to ROP

Four tiny C programs with classic memory bugs, for module 15: a stack
overflow with a `win()` to reach, the same program with a canary, a format
string, and a use-after-free. Everything runs locally; nothing listens on a
network.

## You need

A Linux machine (or WSL) with `gcc`, `make`, `gdb`, and Python with pwntools
(`pip install pwntools`). A virtual machine you own is ideal. ASLR can be
turned off while you learn an offset: `setarch -R ./vuln`.

## Build

```bash
cd range/binary
make
```

## Try it

```bash
./solve.py            # runs all four with the official solutions
gdb ./vuln            # step through: break vuln, run, read the stack
```

The lesson explains each program and the exact offset. Find the offset
yourself with a cyclic pattern in GDB before reading the answer.

## Reset and teardown

The programs hold no state; just rebuild or clean up:

```bash
make clean            # remove the compiled binaries
```

Nothing is installed system-wide and nothing runs in the background, so there
is nothing else to tear down.

## A word of caution

These binaries are weak on purpose. Keep them on a practice machine, do not
run them as root, and never put them on a network.
