# Local lab: the server as a weapon

Four server-side web bugs in one tiny Flask app: SSRF, server-side template
injection, insecure deserialization and XXE. They pair with module 13.

**These targets are deliberately insecure.** Every port is bound to
`127.0.0.1`, so nothing is reachable from your network. Do not deploy them
anywhere public. The `range/` folder is excluded from the Vercel build on
purpose.

## You need

Docker with the Compose plugin, and ordinary internet access the first time (the
build installs Flask, requests and lxml from PyPI). About 300 MB of disk.

## Setup

```bash
cd range/web-server
docker compose up -d --build
```

The app is now at `http://127.0.0.1:8013`. A second container, `metadata`,
stands in for a cloud metadata service with **fake** credentials; it has no
host port, so only the app can reach it, exactly as in a real cloud.

## Try it

```bash
./solve.sh          # runs every attack and prints the results
```

Or work the endpoints by hand: `/preview?url=`, `/hello?name=`, `/load?s=`
and `POST /xml`. The lesson explains each one and the repair.

## Reset

The app keeps no state, so a reset is just a restart:

```bash
docker compose restart
```

## Teardown

```bash
docker compose down --rmi local -v     # stop, remove containers, image and network
```

If port 8013 is already in use, change the host side of the mapping in
`docker-compose.yml` (for example `127.0.0.1:8014:8013`). Keep the `127.0.0.1:`
prefix so the target never listens on the network.
