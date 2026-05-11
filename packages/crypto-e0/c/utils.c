#include <stdio.h>
#include <stdlib.h>

#include "utils.h"

int bit_get(int x, int i, int n) {
    return (x >> (n-i)) & 1;
}

void show_binary(uint64_t x) {
    uint64_t mask = 1llu << (64-2);
    printf("%"PRIu64"\t: ", x);
    while (mask != 0) {
        fprintf(stdout, "%d", (int)((x & mask)/mask));
        mask /= 2;
    }
    fprintf(stdout, "\n");
}

int **matrix_allocate(int size) {
    int **matrix = NULL;
    int i, j;

    matrix = malloc(size*sizeof(int*));
    if (!matrix)
        exit(-1);

    for (i=0; i<size; i++) {
        matrix[i] = malloc(size*sizeof(int));
        for (j=0; j<size; j++)
            matrix[i][j] = -1;
    }

    return matrix;
}

void matrix_desallocate(int **matrix, int size) {
    int i;

    if (!matrix)
        return;

    for (i=0; i<size; i++)
        free(matrix[i]);

    free(matrix);
}

void matrix_display(int **matrix, int size) {
    int i, j;

    if (!matrix)
        return;

    for (i=0; i<size; i++) {
        for (j=0; j<size; j++)
            fprintf(stdout, "%2d, ", matrix[i][j]);
        fprintf(stdout, "\n");
    }
}

uint64_t build_mask(int size) {
    int i;
    uint64_t mask = 1ull;

    for(i=0; i<size-1; i++) {
        mask *= 2ull;
        mask |= 1ull;
    }

    return mask;
}
