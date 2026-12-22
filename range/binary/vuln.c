#include <stdio.h>
#include <string.h>
#include <stdlib.h>
void win(void) { printf("win() reached: opening a shell would go here\n"); system("echo flag{you_redirected_execution}"); }
void vuln(void) {
    char name[32];
    printf("name? ");
    gets(name);               // no bounds check: classic overflow
    printf("hello %s\n", name);
}
int main(void) { setvbuf(stdout, 0, 2, 0); vuln(); return 0; }
