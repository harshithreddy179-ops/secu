@@ cloud-metadata | Cloud IAM and the metadata service | 15
Cloud accounts are run by [[IAM]] (Identity and Access Management): a huge set of rules about who may do what. The commonest cloud breach is not a broken server but a chain: reach one machine, read its cloud credentials from a hidden internal address, and use its permissions to roam. You met the start of this in the SSRF lesson; here is the whole picture.

## The problem, and why it matters

Every cloud virtual machine can read its own credentials from a special internal address, `169.254.169.254`, the [[metadata service]]. Those credentials carry whatever IAM role the machine was given. If an attacker can make the machine fetch that address (through SSRF, a shell, or a misconfigured proxy), they inherit the role. The 2019 Capital One breach did exactly this: an SSRF reached the metadata service, took the attached role's credentials, and read tens of millions of records from storage.

## How it works inside

```text The chain
app with SSRF  ->  GET http://169.254.169.254/latest/meta-data/iam/security-credentials/ROLE
               ->  temporary access key + secret + token for ROLE
               ->  use ROLE's permissions against the cloud API (e.g. read every storage bucket)
```

The damage is bounded by **what the role can do**. A role with "read everything" turns one SSRF into a full data breach; a tightly scoped role turns it into almost nothing.

## IAM, the part people get wrong

- **Over-broad roles.** Attaching a wide policy (`*:*`, or "read all storage") to a web server is the usual mistake.
- **Privilege escalation inside IAM.** Some permissions let an identity grant itself more (create a new policy version, pass a powerful role to a new resource, update a function's role). A role that can do `iam:PassRole` plus start a compute instance can often become admin.
- **Long-lived keys.** Access keys checked into code or left on disk are stolen constantly; prefer short-lived role credentials.

## The repair, including for the metadata service

```text The direct fix for the metadata chain
Require IMDSv2: a session-token scheme that makes the metadata service need a
PUT with a hop limit, which an SSRF cannot perform. This alone would have
blunted the Capital One chain.
```

:::fix
- Enforce IMDSv2 (session-oriented metadata) and set the hop limit to 1.
- Give every workload the least IAM privilege it needs; never attach broad policies to internet-facing machines.
- Remove the escalation primitives (`iam:PassRole` to powerful roles, policy-version edits) from workload roles.
- Use short-lived credentials; ban long-lived access keys in code.
- Fix the SSRF too (allow-list outbound hosts), as in the server-side web module.
:::

## Detection

```text What the logs show (cloud audit trail)
- API calls from a role used far outside its normal pattern (storage reads from a web role)
- credentials used from an IP that is not the instance's
- a spike of "list/describe" calls (enumeration) soon after a web anomaly
- IMDS access immediately following a suspicious inbound request
```

:::weak
Blocking the literal IP `169.254.169.254` in the app is not enough: there are alternate forms, DNS tricks and IPv6 variants. IMDSv2 and least privilege are the real fixes; the IP block is a thin extra layer.
:::

{{lab:cloud}}

```quiz
Q: What does the metadata service at 169.254.169.254 hold?
- [ ] The source code
- [x] The machine's own cloud credentials, carrying its IAM role's permissions
- [ ] The admin password
- [ ] Nothing useful
> Reaching it via SSRF lets an attacker inherit the role.

Q: What bounded the damage in a metadata-credential theft?
- [ ] The weather
- [x] What the stolen role is permitted to do
- [ ] The programming language
- [ ] The region
> A least-privilege role turns the same SSRF into almost nothing.

Q: What is the direct fix for the SSRF-to-metadata chain?
- [ ] A longer password
- [x] Enforce IMDSv2 with a hop limit, which an SSRF cannot satisfy
- [ ] Disable logging
- [ ] Use a bigger instance
> IMDSv2's PUT-with-token step is not reachable by a simple SSRF.

Q: Why is iam:PassRole dangerous when combined with starting compute?
- [ ] It deletes roles
- [x] An identity can attach a powerful role to a resource it launches, escalating its own privilege
- [ ] It is never dangerous
- [ ] It only affects storage
> Escalation primitives inside IAM turn a limited role into admin.

Q: Why is blocking the literal metadata IP insufficient?
- [ ] It is sufficient
- [x] Alternate IP forms, DNS and IPv6 tricks bypass a string block; IMDSv2 and least privilege are the real fixes
- [ ] The IP changes daily
- [ ] Apps cannot block IPs
> Treat the IP block as a thin extra layer only.
```

:::challenge
On the lab, chain the SSRF to the metadata URL, read the (fictional) role credentials, and list what the role could reach. Then switch the lab to IMDSv2 and a least-privilege role and show the same SSRF now yields nothing useful. Name the two settings that did the work.
:::

:::sources Prerequisites and sources
Prerequisites: [SSRF and the cloud metadata service](#l-web-ssrf), [Access control](#l-web-access). About 85 minutes. Sources: the AWS IMDSv2 documentation, the cloud providers' IAM best-practice guides, and public write-ups of the 2019 Capital One breach. Confirm metadata paths and IMDS settings against current provider docs.
:::

@@ cloud-container | Container isolation and escape | 15
A [[container]] is not a virtual machine. It is a process on the host, fenced off by kernel features. When the fence is weakened, a process inside can reach the host, which usually means reaching every other container too. This lesson shows the fence, and what removes it.

## The problem, and why it matters

Containers share the host kernel; their isolation is made of namespaces (separate views of processes, network, filesystem) and [[capabilities]] (fine-grained slices of root's power). Run a container with too much power, and "inside" and "outside" stop being separate. The usual causes are `--privileged`, mounting the host's Docker socket, or adding dangerous capabilities. A container escape turns one compromised app into control of the whole node.

## How it works inside: capabilities

Root's power is split into capabilities. A normal container keeps a small, safe set; a privileged one gets almost all of them, including `CAP_SYS_ADMIN`, which allows mounting filesystems, the classic escape step.

## Walkthrough, run for real

We compared a normal container with a privileged one on this machine:

```text Real output: the effective-capability masks differ
unprivileged container: CapEff: 00000000a80425fb   (no CAP_SYS_ADMIN)
privileged container:   CapEff: 000001fffeffffff   (nearly all capabilities)
```

The privileged container can then see the host's block device directly, the doorway to mounting and reading the host disk:

```text Real output: host disk visible inside the privileged container
brw-------  1 root root 254, 0 /dev/vda
```

From there, an attacker mounts `/dev/vda` and reads or writes the host filesystem: full escape. The unprivileged container has neither the capability nor the device.

## The other common doors

- **The Docker socket.** Mounting `/var/run/docker.sock` into a container lets it start a new, privileged container on the host: instant escape. Never mount the socket into a workload.
- **Host path mounts.** Mounting sensitive host paths (`/`, `/etc`, `/root`) gives direct access.
- **Dangerous capabilities.** `CAP_SYS_ADMIN`, `CAP_SYS_PTRACE`, `CAP_NET_ADMIN` added by hand.

## Root cause and the repair

Root cause: **the container was given more of the host's power than it needs.**

:::fix
- Never run workloads with `--privileged`. Drop all capabilities and add back only the few needed (`--cap-drop=ALL --cap-add=...`).
- Never mount the Docker socket or sensitive host paths into a container.
- Run as a non-root user inside the container; use user namespaces so container-root is not host-root.
- Add seccomp and AppArmor/SELinux profiles; keep the default seccomp profile on.
- For strong isolation of untrusted code, use a sandbox runtime (gVisor, Kata) or a real VM.
:::

## Detection

```text What the logs show
- a container started with --privileged or with the docker socket mounted
- mount syscalls or access to /dev/sd*, /dev/vd* from inside a container
- a container process creating other containers
- capability sets wider than policy allows (admission control can block these)
```

:::weak
"It is in a container, so it is isolated" is the dangerous assumption. A container is only as isolated as its weakest setting. One `--privileged` service, or one mounted socket, removes the fence entirely, no kernel bug required.
:::

```quiz
Q: A container is fundamentally:
- [ ] A virtual machine with its own kernel
- [x] A process on the host, isolated by namespaces and capabilities, sharing the host kernel
- [ ] A separate physical server
- [ ] An encrypted disk
> Weaken the isolation and inside meets outside.

Q: What did the privileged container gain in our test?
- [ ] A faster CPU
- [x] Nearly all capabilities, including CAP_SYS_ADMIN, and visibility of the host block device
- [ ] A new kernel
- [ ] More memory
> That is the doorway to mounting and reading the host disk.

Q: Why is mounting the Docker socket into a container dangerous?
- [ ] It slows the container
- [x] The container can start a new privileged container on the host, escaping immediately
- [ ] It encrypts the socket
- [ ] It is harmless
> Never mount /var/run/docker.sock into a workload.

Q: What is the right capability posture for a workload?
- [ ] Add all capabilities for convenience
- [x] Drop all capabilities and add back only the few required
- [ ] Run privileged
- [ ] Mount the host root
> Least privilege applies to capabilities too.

Q: Why is "it is in a container" not a security guarantee?
- [ ] Containers are always insecure
- [x] Isolation is only as strong as the weakest setting; one privileged flag or mounted socket removes it
- [ ] Containers have no isolation
- [ ] Only VMs run code
> For untrusted code, use gVisor, Kata or a VM.
```

:::challenge
On a machine you own, run a non-privileged container and show it cannot see `/dev/vda`; then run one with `--privileged` and show it can. Do not mount or write the host disk. Write three sentences on which single Docker flag you would forbid in production and why, and how admission control could enforce it.
:::

:::sources Prerequisites and sources
Prerequisites: [Cloud and containers, the basics](#l-sys-cloud). About 85 minutes. Sources: the Docker security documentation, the Linux capabilities manual page, and the NIST Application Container Security Guide (SP 800-190). Test escapes only on machines you own.
:::

@@ cloud-k8s | Kubernetes RBAC and the CI/CD supply chain | 15
Two places where cloud systems are won without touching an application: the permissions inside a Kubernetes cluster, and the pipeline that builds and ships your code. Both are trusted deeply and guarded lightly.

## Kubernetes RBAC

[[Kubernetes]] runs containers across many machines, and controls who may do what with role-based access control (RBAC). Every pod gets a service-account token; by default it is mounted into the pod, so a compromised app can use it. The attacks mirror AD's paths:

- **Over-broad roles.** A role with `*` verbs on `*` resources, or the ability to create pods, is often a path to cluster-admin (create a pod that mounts the host or uses a powerful service account).
- **Mounted tokens.** A pod that does not need the API should not carry a token; `automountServiceAccountToken: false`.
- **Secrets.** Anyone who can read secrets in a namespace, or exec into pods, can usually widen access.

```text A typical cluster path
app pod compromised -> reads its mounted service-account token
token can "create pods" -> launch a pod with hostPath / privileged
=> node access -> other pods' secrets -> cluster-admin
```

## CI/CD: the supply chain

Your build pipeline has credentials to everything: source, registries, production. Compromise it and you do not need to attack production directly, you ship your code there. The 2021 Codecov incident (a tampered build script quietly exfiltrated secrets from thousands of pipelines) and the 2020 SolarWinds attack (malicious code inserted into the build) are the warnings. The 2024 `xz` backdoor was a supply-chain attack on an upstream library.

```text Where pipelines are attacked
- a pull request that changes the build script to steal secrets
- a dependency with a malicious new version (typosquat or hijacked package)
- a leaked CI token with push access to the registry or production
- build steps that run untrusted code with production credentials in scope
```

## Root cause and the repair

Root cause: **deeply trusted systems (the cluster API, the pipeline) are given broad standing access and run partly untrusted input.**

:::fix
- Kubernetes: least-privilege RBAC, no wildcard roles; `automountServiceAccountToken: false` where not needed; Pod Security Standards to forbid privileged/hostPath pods; network policies between namespaces.
- CI/CD: least-privilege, short-lived pipeline credentials; never run untrusted pull-request code with secrets in scope; pin and verify dependencies (lockfiles, checksums, signing); require review on build-script changes.
- Sign your artifacts and verify signatures on deploy (provenance / SLSA).
- Scan images and dependencies; keep a software bill of materials.
:::

## Detection

```text What the logs show
- Kubernetes audit log: a service account creating pods or reading secrets it never used before
- exec into pods from unusual identities
- CI runs that reach out to new network destinations (possible exfiltration)
- a dependency version bump followed by new outbound connections during build
```

:::weak
Trusting the pipeline "because it is internal" is the mistake behind the biggest breaches of the last decade. A build system with production credentials and the ability to run contributor code is as sensitive as production itself, and must be guarded the same way.
:::

```quiz
Q: What does every Kubernetes pod get by default that attackers abuse?
- [ ] A public IP
- [x] A mounted service-account token usable against the cluster API
- [ ] Root on the node
- [ ] A database
> Set automountServiceAccountToken: false where it is not needed.

Q: Why can "create pods" lead to cluster-admin?
- [ ] It cannot
- [x] An attacker can launch a privileged or hostPath pod, or one with a powerful service account, to reach the node and beyond
- [ ] Pods are admins
- [ ] It deletes RBAC
> Pod creation is a classic escalation primitive in clusters.

Q: Why attack a CI/CD pipeline instead of production directly?
- [ ] It is slower
- [x] The pipeline has credentials to everything and ships code to production, so compromising it ships the attacker's code
- [ ] Pipelines are public
- [ ] Production has no data
> Codecov and SolarWinds are real examples.

Q: Which is a core CI/CD defence?
- [ ] Longer build times
- [x] Least-privilege short-lived credentials, never running untrusted PR code with secrets in scope, and verifying dependencies
- [ ] Disabling tests
- [ ] Running as root
> Treat the pipeline as production-sensitive.

Q: What is the mindset error behind major supply-chain breaches?
- [ ] Patching too often
- [x] Trusting the build system "because it is internal" and giving it broad standing access over untrusted input
- [ ] Using lockfiles
- [ ] Signing artifacts
> Guard the pipeline as strictly as production.
```

:::challenge
In a local cluster (kind or minikube), create a service account with only "get pods" in one namespace, and show it cannot read secrets or create privileged pods. Then describe one build-pipeline change (a malicious step in a pull request) and the single policy that would stop it from reaching your secrets.
:::

:::sources Prerequisites and sources
Prerequisites: [Container isolation and escape](#l-cloud-container). About 90 minutes. Sources: the Kubernetes RBAC and Pod Security Standards documentation, the SLSA supply-chain framework, and public analyses of the Codecov (2021) and xz (2024) incidents. Confirm cluster settings against current Kubernetes docs.
:::
