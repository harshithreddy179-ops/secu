# Local lab: tokens, state and trust

Three tiny, self-contained demos for module 14. None of them opens a network
port; they print their results and exit.

## You need

- `jwt_demo.py`: Python with `pip install pyjwt`
- `proto_demo.mjs`: Node.js
- `race_demo.py`: Python (standard library only)

## Run

```bash
python3 jwt_demo.py      # alg:none forgery, a cracked weak secret, and the fix
node    proto_demo.mjs   # prototype pollution, then a guarded merge
python3 race_demo.py     # a one-use voucher redeemed 20 times, then once with a lock
```

## Reset and teardown

Nothing is stored and nothing stays running, so there is nothing to reset or
tear down. Delete the folder to remove it.

Smuggling, cache poisoning, OAuth and GraphQL in this module are best practised
on an isolated platform such as PortSwigger's Web Security Academy, which gives
each learner a private target. Running a vulnerable proxy pair locally is risky
and is deliberately not shipped here.
