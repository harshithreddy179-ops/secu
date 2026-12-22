# Local lab: breaking weak cryptography

Five self-contained scripts for module 19. Each prints its result and exits;
none opens a network port.

## You need

Python with `pip install pycryptodome`. The scripts use only the standard
library plus PyCryptodome.

## Run

```bash
python3 padding_oracle.py   # decrypt a message using only a padding yes/no
python3 nonce_reuse.py      # recover a second message from a reused GCM nonce
python3 length_extension.py # forge a hash(secret+data) MAC without the secret
python3 weak_rsa.py         # factor a modulus with two close primes (Fermat)
python3 timing.py           # time an early-return compare leaking a prefix
```

## Reset and teardown

Nothing is stored and nothing stays running. Delete the folder to remove it.
These attacks work only against the deliberately weak toy code here; never run
them against systems you do not own.
