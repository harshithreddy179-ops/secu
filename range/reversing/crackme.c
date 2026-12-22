#include <stdio.h>
#include <string.h>
int check(const char *s) {
    if (strlen(s) != 8) return 0;
    // each character must equal (index*3 + 0x41) xor 0x10
    for (int i = 0; i < 8; i++)
        if ((s[i] ^ 0x10) != (i*3 + 0x41)) return 0;
    return 1;
}
int main(void) {
    char buf[64];
    printf("serial: ");
    if (!fgets(buf, sizeof buf, stdin)) return 1;
    buf[strcspn(buf, "\n")] = 0;
    if (check(buf)) puts("ACCESS GRANTED");
    else puts("wrong");
    return 0;
}
