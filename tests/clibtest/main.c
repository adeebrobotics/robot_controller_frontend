#include <stdio.h>
#include "testlib.h"

int main() {
    int result1 = add(5, 3);
    int result2 = subtract(10, 4);

    printf("Result of addition: %d\n", result1);
    printf("Result of subtraction: %d\n", result2);

    return 0;
}