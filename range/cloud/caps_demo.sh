#!/usr/bin/env bash
# Show the capability difference between a normal and a privileged container.
# Needs Docker and the ability to run containers. Run on a machine you own.
set -e
echo "== unprivileged container =="
docker run --rm alpine sh -c 'grep CapEff /proc/self/status'
echo "(decode: no CAP_SYS_ADMIN -> cannot mount the host)"
echo
echo "== privileged container (the escape surface) =="
docker run --rm --privileged alpine sh -c 'grep CapEff /proc/self/status; echo "host block devices visible:"; ls /dev | grep -E "sd|vd|nvme" | head'
echo
echo "Lesson: never run workloads with --privileged. Drop all caps, add back only what is needed."
