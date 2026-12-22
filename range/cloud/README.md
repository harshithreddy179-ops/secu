# Local lab: cloud and containers

## Container isolation (runs with Docker)

`caps_demo.sh` shows, on a machine you own, how a normal container keeps a
small capability set while a `--privileged` one gains nearly all of root's
power and can see the host block device — the doorway to escape.

```bash
cd range/cloud
./caps_demo.sh
```

It only reads capability masks and lists devices; it does **not** mount or
write the host disk.

## IAM and the metadata service (a cloud / emulator lab)

The SSRF-to-metadata chain and IAM privilege escalation need a cloud account
or an emulator. Practise safely with:

- **A free-tier cloud account you own**, with a deliberately over-broad role on
  a test VM, torn down afterwards. Enforce IMDSv2 to see the fix.
- **LocalStack** (a local cloud API emulator) for IAM policy experiments with
  no real cloud and no cost.

## Kubernetes RBAC (a local cluster)

Use **kind** or **minikube** to run a throwaway cluster locally. Create a
least-privilege service account, show it cannot read secrets or create
privileged pods, then widen it to see the escalation path.

## Safety

Everything here is for systems you own or local emulators. Never run container
escapes, IAM enumeration or cluster attacks against infrastructure you do not
control. Bind every service to localhost; never expose a vulnerable app.
