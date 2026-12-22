#include <stdio.h>
int main() {
    char buf[128]; long secret = 0xc0ffee;
    printf("say something: "); fgets(buf, sizeof buf, stdin);
    printf(buf);          // BUG: user string used as the format
    printf("\n(secret was at %p)\n", (void*)&secret);
    return 0;
}
