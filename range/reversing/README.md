# Local lab: reverse a serial checker

A small crackme for module 16. Recover its serial statically, bypass it in
GDB, and patch the binary. The program only reads a line from you and prints a
result; it opens no network connection.

## You need

Linux (or WSL) with `gcc`, `binutils` (`objdump`, `strings`), `gdb`, and
Python 3. Optionally Ghidra (a separate download) to see the decompiler view.

## Build and solve

```bash
cd range/reversing
make
./solve.sh         # strings, serial recovery, a GDB bypass, and a one-byte patch
```

Try it yourself first: `strings crackme`, then `objdump -d -M intel crackme`,
find `check`, and work out the rule before running `solve.sh`.

## Reset and teardown

```bash
make clean         # remove crackme and crackme_patched
```

Nothing runs in the background and nothing is installed system-wide.
