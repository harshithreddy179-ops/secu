# Deliberately weak binaries for practice. Build on a machine you own.
CFLAGS = -g -O0 -fno-stack-protector -no-pie
all: vuln vuln_canary fmt uaf
vuln: vuln.c ; gcc $(CFLAGS) -z execstack $< -o $@
vuln_canary: vuln.c ; gcc -g -O0 -fstack-protector-all -no-pie $< -o $@
fmt: fmt.c ; gcc $(CFLAGS) $< -o $@
uaf: uaf.c ; gcc -g -O0 -fno-stack-protector $< -o $@
clean: ; rm -f vuln vuln_canary fmt uaf
.PHONY: all clean
