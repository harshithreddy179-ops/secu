#include <stdio.h>
#include <stdlib.h>
#include <string.h>
struct user { char name[16]; void (*greet)(void); };
void normal(void){ puts("hello, user"); }
void admin(void){ puts("ADMIN PANEL: you should not be here"); }
int main(){
    struct user *u = malloc(sizeof *u);
    u->greet = normal; strcpy(u->name,"asha");
    free(u);                       // freed, but we keep using the pointer
    char *note = malloc(sizeof *u); // same size: tcache hands back the SAME chunk
    printf("note is at %p, freed user was at %p -> %s\n", (void*)note, (void*)u, note==(char*)u?"SAME chunk":"different");
    memcpy(note, &(void*){admin}, 8); // attacker writes into the reused chunk
    memmove(note, (char[]){0}, 0);
    *(void**)(note+16) = (void*)admin;  // overwrite the dangling greet pointer
    u->greet();                    // use-after-free: calls admin()
    return 0;
}
