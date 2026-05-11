#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>

#include "utils.h"
#include "keystream.h"

void register_shift4(Register *reg, const int a, const int b, const int c, const int d) {
    uint64_t lsb;
    lsb = ((reg->r >> (a-1))^(reg->r >> (b-1))^(reg->r >> (c-1))^(reg->r >> (d-1))) & 1;
    reg->r = ((reg->r << 1) & build_mask(reg->size)) | lsb;
}

int st_next(const int input, const int ct) {
    int yt = bit_get(input, 1, 4)+bit_get(input, 2, 4)+bit_get(input, 3, 4)+bit_get(input, 4, 4);
    return (yt + ct)/2;
}

int T2(const int ct) {
    return ((bit_get(ct, 2, 2)^bit_get(ct, 1, 2))|(ct<<1)) & 3;
}

int ct_next(const int st, int *ct) {
    return st^ct[1]^T2(ct[0]);
}

void E0_matrix_setNextStates(int **matrix, const int state, const int prev_state, const int size) {
    int i;
    int next_state, st, ct[2] = {0}, ct_tmp;

    if (!matrix)
        return;

    for (i=0; i<size; i++) {
        ct[0] = prev_state >> 2;
        ct[1] = state >> 2;
        st = st_next(i, ct[1]);
        ct_tmp = ct_next(st, ct);
        next_state = ((ct_tmp << 2) | ct[1]) & 15;
        matrix[state][i] = next_state;
        ct[0] = ct[1];
        ct[1] = ct_tmp;
    }
}

int E0_matrix_getPreviousState(int **matrix, const int state, const int size) {
    int i, j;

    if (!matrix)
        return -1;

    for (i=0; i<size; i++) {
        for (j=0; j<size; j++) {
            if (i != state && matrix[i][j] == state)
                return i;
        }
    }

    return -1;
}

void E0_matrix_setOutputBits(int **matrix, const int size) {
    int i, j;

    if (!matrix)
        return;

    for (i=0; i<size; i++) {
        for (j=0; j<size; j++)
            matrix[i][j] = bit_get(j, 1, 4)^bit_get(j, 2, 4)^bit_get(j, 3, 4)^bit_get(j, 4, 4)^bit_get(i, 2, 4);
    }
}

int **E0_matrix_createTransitionMatrix(const int size) {
    int **matrix = NULL;
    int i, prev_state = 0, c = 0;

    matrix = matrix_allocate(size);

    E0_matrix_setNextStates(matrix, 0, 0, 16);
    while (c != size-1) {
        for (i=1; i<size; i++) {
            if (matrix[i][0] == -1) {
                prev_state = E0_matrix_getPreviousState(matrix, i, size);
                if (prev_state != -1) {
                    E0_matrix_setNextStates(matrix, i, prev_state, size);
                    c++;
                }
            }
        }
    }

    return matrix;
}

int **E0_matrix_createOutputMatrix(const int size) {
    int **matrix = NULL;

    matrix = matrix_allocate(size);
    E0_matrix_setOutputBits(matrix, size);

    return matrix;
}

int E0_registers_shift(E0_registers *reg) {
    if (!reg)
        return -1;

    register_shift4(&reg->r1, 25, 20, 12, 8);
    register_shift4(&reg->r2, 31, 24, 16, 12);
    register_shift4(&reg->r3, 33, 28, 24, 4);
    register_shift4(&reg->r4, 39, 36, 28, 4);

    return E0_registers_getOutputBit(reg);
}

int E0_registers_getOutputBit(E0_registers *reg) {
    if (!reg)
        return -1;
    return (((reg->r1.r >> 23) & 1) | ((reg->r2.r >> 22) & 2) | ((reg->r3.r >> 29) & 4) | ((reg->r4.r >> 28) & 8));
}

int E0_getNextState(int **fsm, const int state, const int reg_output) {
    if (!fsm)
        return -1;
    return fsm[state][reg_output];
}

int E0_getBitKey(int **output, const int state, const int reg_output) {
    if (!output)
        return -1;
    return output[state][reg_output] & 1;
}

int E0_shift(E0_keystream *k) {
    int state, reg_output;

    reg_output = E0_registers_shift(&k->lfsr);
    state = k->state;
    k->state = E0_getNextState(k->fsm, state, reg_output);
    k->reg_output = reg_output;
    k->key = E0_getBitKey(k->output, state, reg_output);

    return k->key;
}

void E0_close(E0_keystream *k) {
    matrix_desallocate(k->fsm, E0_MATRIXSIZE);
    matrix_desallocate(k->output, E0_MATRIXSIZE);
}
