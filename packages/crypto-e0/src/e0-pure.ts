// Pure TypeScript implementation of E0 Bluetooth stream cipher
// No WASM or external dependencies required.

interface Register {
  r: bigint;
  size: number;
}

interface E0State {
  r1: Register;
  r2: Register;
  r3: Register;
  r4: Register;
  fsm: number[][];
  output: number[][];
  state: number;
  regOutput: number;
  key: number;
}

function buildMask(size: number): bigint {
  let mask = 1n;
  for (let i = 0; i < size - 1; i++) {
    mask = mask * 2n | 1n;
  }
  return mask;
}

function bitGet(x: number, i: number, n: number): number {
  return (x >> (n - i)) & 1;
}

function T2(ct: number): number {
  return ((bitGet(ct, 2, 2) ^ bitGet(ct, 1, 2)) | (ct << 1)) & 3;
}

function stNext(input: number, ct: number): number {
  const yt =
    bitGet(input, 1, 4) +
    bitGet(input, 2, 4) +
    bitGet(input, 3, 4) +
    bitGet(input, 4, 4);
  return Math.floor((yt + ct) / 2);
}

function ctNext(st: number, ct0: number, ct1: number): number {
  return st ^ ct1 ^ T2(ct0);
}

function setNextStates(
  matrix: number[][],
  state: number,
  prevState: number,
): void {
  const SIZE = 16;
  for (let i = 0; i < SIZE; i++) {
    const c0 = prevState >> 2;
    const c1 = state >> 2;
    const st = stNext(i, c1);
    const ctTmp = ctNext(st, c0, c1);
    const nextState = ((ctTmp << 2) | c1) & 15;
    matrix[state][i] = nextState;
  }
}

function getPreviousState(matrix: number[][], state: number): number {
  const SIZE = 16;
  for (let i = 0; i < SIZE; i++) {
    for (let j = 0; j < SIZE; j++) {
      if (i !== state && matrix[i][j] === state) return i;
    }
  }
  return -1;
}

function createTransitionMatrix(): number[][] {
  const SIZE = 16;
  const matrix: number[][] = Array.from({ length: SIZE }, () =>
    new Array(SIZE).fill(-1),
  );

  setNextStates(matrix, 0, 0);
  let c = 0;
  while (c !== SIZE - 1) {
    for (let i = 1; i < SIZE; i++) {
      if (matrix[i][0] === -1) {
        const prevState = getPreviousState(matrix, i);
        if (prevState !== -1) {
          setNextStates(matrix, i, prevState);
          c++;
        }
      }
    }
  }
  return matrix;
}

function createOutputMatrix(): number[][] {
  const SIZE = 16;
  return Array.from({ length: SIZE }, (_, i) =>
    Array.from(
      { length: SIZE },
      (_, j) =>
        bitGet(j, 1, 4) ^
        bitGet(j, 2, 4) ^
        bitGet(j, 3, 4) ^
        bitGet(j, 4, 4) ^
        bitGet(i, 2, 4),
    ),
  );
}

function shiftRegister(
  reg: Register,
  a: number,
  b: number,
  c: number,
  d: number,
): void {
  const lsb =
    ((reg.r >> BigInt(a - 1)) ^
      (reg.r >> BigInt(b - 1)) ^
      (reg.r >> BigInt(c - 1)) ^
      (reg.r >> BigInt(d - 1))) &
    1n;
  reg.r = ((reg.r << 1n) & buildMask(reg.size)) | lsb;
}

function getOutputBit(
  r1: Register,
  r2: Register,
  r3: Register,
  r4: Register,
): number {
  return Number(
    ((r1.r >> 23n) & 1n) |
      ((r2.r >> 22n) & 2n) |
      ((r3.r >> 29n) & 4n) |
      ((r4.r >> 28n) & 8n),
  );
}

function e0Shift(k: E0State): number {
  shiftRegister(k.r1, 25, 20, 12, 8);
  shiftRegister(k.r2, 31, 24, 16, 12);
  shiftRegister(k.r3, 33, 28, 24, 4);
  shiftRegister(k.r4, 39, 36, 28, 4);

  const regOutput = getOutputBit(k.r1, k.r2, k.r3, k.r4);
  const prevState = k.state;
  k.state = k.fsm[prevState][regOutput];
  k.regOutput = regOutput;
  k.key = k.output[prevState][regOutput] & 1;
  return k.key;
}

function e0Init(kc: Uint8Array, addr: Uint8Array, clk: Uint8Array): E0State {
  const k: E0State = {
    r1: { r: 0n, size: 25 },
    r2: { r: 0n, size: 31 },
    r3: { r: 0n, size: 33 },
    r4: { r: 0n, size: 39 },
    fsm: createTransitionMatrix(),
    output: createOutputMatrix(),
    state: 0,
    regOutput: 0,
    key: 0,
  };

  const input: bigint[] = [
    (BigInt(clk[3]) & 1n) |
      (BigInt(kc[0]) << 1n) |
      (BigInt(kc[4]) << 9n) |
      (BigInt(kc[8]) << 17n) |
      (BigInt(kc[12]) << 25n) |
      (BigInt(clk[1]) << 33n) |
      (BigInt(addr[2]) << 41n),

    1n |
      (BigInt(clk[0]) << 3n) |
      (BigInt(kc[1]) << 7n) |
      (BigInt(kc[5]) << 15n) |
      (BigInt(kc[9]) << 23n) |
      (BigInt(kc[13]) << 31n) |
      (BigInt(addr[0]) << 39n) |
      (BigInt(addr[3]) << 47n),

    (BigInt(clk[3]) >> 1n) |
      (BigInt(kc[2]) << 1n) |
      (BigInt(kc[6]) << 9n) |
      (BigInt(kc[10]) << 17n) |
      (BigInt(kc[14]) << 25n) |
      (BigInt(clk[2]) << 33n) |
      (BigInt(addr[4]) << 41n),

    7n |
      ((BigInt(clk[0]) >> 4n) << 3n) |
      (BigInt(kc[3]) << 7n) |
      (BigInt(kc[7]) << 15n) |
      (BigInt(kc[11]) << 23n) |
      (BigInt(kc[15]) << 31n) |
      (BigInt(addr[1]) << 39n) |
      (BigInt(addr[5]) << 47n),
  ];

  let svState = 0;
  let zI = 0;
  const z = new Uint8Array(16);

  for (let i = 0; i < 240; i++) {
    if (i < 39) {
      k.state = 0;
    } else if (i === 238) {
      svState = k.state;
    }

    e0Shift(k);

    if (i < 25 && (k.r1.r & 1n) === 1n) k.r1.r--;
    if (i < 31 && (k.r2.r & 1n) === 1n) k.r2.r--;
    if (i < 33 && (k.r3.r & 1n) === 1n) k.r3.r--;
    if (i < 39 && (k.r4.r & 1n) === 1n) k.r4.r--;

    k.r1.r ^= input[0] & 1n;
    k.r2.r ^= input[1] & 1n;
    k.r3.r ^= input[2] & 1n;
    k.r4.r ^= input[3] & 1n;

    for (let j = 0; j < 4; j++) input[j] >>= 1n;

    if (i >= 111) {
      z[Math.floor(zI / 8)] >>= 1;
      z[Math.floor(zI / 8)] |= k.key << 7;
      zI++;
    }
  }

  k.r1.r =
    BigInt(z[0]) |
    (BigInt(z[4]) << 8n) |
    (BigInt(z[8]) << 16n) |
    ((BigInt(z[12]) & 1n) << 24n);
  k.r2.r =
    BigInt(z[1]) |
    (BigInt(z[5]) << 8n) |
    (BigInt(z[9]) << 16n) |
    ((BigInt(z[12]) >> 1n) << 24n);
  k.r3.r =
    BigInt(z[2]) |
    (BigInt(z[6]) << 8n) |
    (BigInt(z[10]) << 16n) |
    (BigInt(z[13]) << 24n) |
    ((BigInt(z[15]) & 1n) << 32n);
  k.r4.r =
    BigInt(z[3]) |
    (BigInt(z[7]) << 8n) |
    (BigInt(z[11]) << 16n) |
    (BigInt(z[14]) << 24n) |
    ((BigInt(z[15]) >> 1n) << 32n);

  k.regOutput = getOutputBit(k.r1, k.r2, k.r3, k.r4);
  k.key = k.output[k.state][k.regOutput] & 1;
  k.state = k.fsm[svState][k.regOutput];

  return k;
}

export function e0EncryptPure(
  plaintext: Uint8Array,
  key: Uint8Array,
  nonce: Uint8Array,
): Uint8Array {
  const addr = nonce.subarray(0, 6);
  const clk = nonce.subarray(6, 10);
  const k = e0Init(key, addr, clk);

  const ciphertext = new Uint8Array(plaintext.length);
  for (let i = 0; i < plaintext.length; i++) {
    let byte = 0;
    for (let b = 0; b < 8; b++) {
      byte |= (k.key & 1) << b;
      e0Shift(k);
    }
    ciphertext[i] = plaintext[i] ^ byte;
  }

  return ciphertext;
}
