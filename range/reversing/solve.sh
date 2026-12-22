#!/usr/bin/env bash
set -e
echo "== strings =="; strings crackme | grep -E 'serial|GRANTED|wrong'
echo "== recover the serial from (i*3+0x41) xor 0x10 =="
S=$(python3 -c "print(''.join(chr(((i*3+0x41)^0x10)) for i in range(8)))"); echo "serial = $S"
echo "$S" | ./crackme
echo "== dynamic bypass with gdb (force check to return 1) =="
echo anything | gdb -q -batch -ex 'break check' -ex run -ex finish -ex 'set $rax=1' -ex continue ./crackme 2>&1 | grep -iE 'GRANTED|wrong'
echo "== one-byte patch (je -> jne) =="
cp crackme crackme_patched
python3 - <<'PY'
d=bytearray(open('crackme_patched','rb').read()); i=d.find(bytes([0x85,0xc0,0x74,0x11])); d[i+2]=0x75; open('crackme_patched','wb').write(d)
PY
chmod +x crackme_patched; echo wrongpass | ./crackme_patched
