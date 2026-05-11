const fs = require('fs');

const sboxesC = fs.readFileSync('sboxes.c', 'utf8');
const hexRegex = /0x[0-9A-Fa-f]+LL/g;
const matches = sboxesC.match(hexRegex);

const bigInts = matches.map(m => m.replace('LL', 'n'));

let tsCode = `// Pure TypeScript implementation of Tiger Hash
// Ported directly from tiger.c and sboxes.c

const t1 = new BigUint64Array(256);
const t2 = new BigUint64Array(256);
const t3 = new BigUint64Array(256);
const t4 = new BigUint64Array(256);

const table = [
  ${bigInts.join(', ')}
];

for (let i = 0; i < 256; i++) {
  t1[i] = table[i];
  t2[i] = table[i + 256];
  t3[i] = table[i + 512];
  t4[i] = table[i + 768];
}

// 64-bit arithmetic helpers
const MASK64 = 0xFFFFFFFFFFFFFFFFn;
const add64 = (a, b) => (a + b) & MASK64;
const sub64 = (a, b) => (a - b) & MASK64;
const mul64 = (a, b) => (a * b) & MASK64;
const xor64 = (a, b) => a ^ b;
const not64 = (a) => (~a) & MASK64;
const shl64 = (a, b) => (a << BigInt(b)) & MASK64;
const shr64 = (a, b) => a >> BigInt(b); // logical shift right since it's positive BigInt

function round(a, b, c, x, mul) {
    let c_new = xor64(c, x);
    let c_byte0 = Number(c_new & 0xFFn);
    let c_byte1 = Number((c_new >> 8n) & 0xFFn);
    let c_byte2 = Number((c_new >> 16n) & 0xFFn);
    let c_byte3 = Number((c_new >> 24n) & 0xFFn);
    let c_byte4 = Number((c_new >> 32n) & 0xFFn);
    let c_byte5 = Number((c_new >> 40n) & 0xFFn);
    let c_byte6 = Number((c_new >> 48n) & 0xFFn);
    let c_byte7 = Number((c_new >> 56n) & 0xFFn);

    let a_new = sub64(a, xor64(xor64(xor64(t1[c_byte0], t2[c_byte2]), t3[c_byte4]), t4[c_byte6]));
    let b_new = add64(b, xor64(xor64(xor64(t4[c_byte1], t3[c_byte3]), t2[c_byte5]), t1[c_byte7]));
    b_new = mul64(b_new, BigInt(mul));
    
    return { a: a_new, b: b_new, c: c_new };
}

function pass(a, b, c, x, mul) {
    let r;
    r = round(a, b, c, x[0], mul); a = r.a; b = r.b; c = r.c;
    r = round(b, c, a, x[1], mul); b = r.a; c = r.b; a = r.c;
    r = round(c, a, b, x[2], mul); c = r.a; a = r.b; b = r.c;
    r = round(a, b, c, x[3], mul); a = r.a; b = r.b; c = r.c;
    r = round(b, c, a, x[4], mul); b = r.a; c = r.b; a = r.c;
    r = round(c, a, b, x[5], mul); c = r.a; a = r.b; b = r.c;
    r = round(a, b, c, x[6], mul); a = r.a; b = r.b; c = r.c;
    r = round(b, c, a, x[7], mul); b = r.a; c = r.b; a = r.c;
    return { a, b, c };
}

function key_schedule(x) {
    x[0] = sub64(x[0], xor64(x[7], 0xA5A5A5A5A5A5A5A5n));
    x[1] = xor64(x[1], x[0]);
    x[2] = add64(x[2], x[1]);
    x[3] = sub64(x[3], xor64(x[2], shl64(not64(x[1]), 19)));
    x[4] = xor64(x[4], x[3]);
    x[5] = add64(x[5], x[4]);
    x[6] = sub64(x[6], xor64(x[5], shr64(not64(x[4]), 23)));
    x[7] = xor64(x[7], x[6]);
    
    x[0] = add64(x[0], x[7]);
    x[1] = sub64(x[1], xor64(x[0], shl64(not64(x[7]), 19)));
    x[2] = xor64(x[2], x[1]);
    x[3] = add64(x[3], x[2]);
    x[4] = sub64(x[4], xor64(x[3], shr64(not64(x[2]), 23)));
    x[5] = xor64(x[5], x[4]);
    x[6] = add64(x[6], x[5]);
    x[7] = sub64(x[7], xor64(x[6], 0x0123456789ABCDEFn));
}

function tiger_compress(str, state) {
    let a = state[0];
    let b = state[1];
    let c = state[2];

    let aa = a;
    let bb = b;
    let cc = c;

    let x = [...str];

    let r;
    r = pass(a, b, c, x, 5); a = r.a; b = r.b; c = r.c;
    key_schedule(x);
    r = pass(c, a, b, x, 7); c = r.a; a = r.b; b = r.c;
    key_schedule(x);
    r = pass(b, c, a, x, 9); b = r.a; c = r.b; a = r.c;
    
    a = xor64(a, aa);
    b = sub64(b, bb);
    c = add64(c, cc);

    state[0] = a;
    state[1] = b;
    state[2] = c;
}

function tiger(data) {
    let length = BigInt(data.length);
    let res = [
        0x0123456789ABCDEFn,
        0xFEDCBA9876543210n,
        0xF096A5B4C3B2E187n
    ];

    let i = length;
    let offset = 0;
    
    // Process 64-byte blocks
    while (i >= 64n) {
        let block = new BigUint64Array(8);
        for (let j = 0; j < 8; j++) {
            let val = 0n;
            for (let k = 0; k < 8; k++) {
                val |= BigInt(data[offset + j * 8 + k]) << BigInt(k * 8);
            }
            block[j] = val;
        }
        tiger_compress(block, res);
        offset += 64;
        i -= 64n;
    }

    // Padding
    let temp = new Uint8Array(64);
    for (let j = 0; j < Number(i); j++) {
        temp[j] = data[offset + j];
    }
    
    temp[Number(i)] = 0x01;
    
    let j = Number(i) + 1;
    for (; (j & 7) !== 0; j++) {
        temp[j] = 0;
    }
    
    if (j > 56) {
        for (; j < 64; j++) temp[j] = 0;
        let block = new BigUint64Array(8);
        for (let idx = 0; idx < 8; idx++) {
            let val = 0n;
            for (let k = 0; k < 8; k++) {
                val |= BigInt(temp[idx * 8 + k]) << BigInt(k * 8);
            }
            block[idx] = val;
        }
        tiger_compress(block, res);
        j = 0;
    }

    for (; j < 56; j++) {
        temp[j] = 0;
    }
    
    // Add length in bits at the end
    let lenBits = length << 3n;
    for (let k = 0; k < 8; k++) {
        temp[56 + k] = Number((lenBits >> BigInt(k * 8)) & 0xFFn);
    }
    
    let block = new BigUint64Array(8);
    for (let idx = 0; idx < 8; idx++) {
        let val = 0n;
        for (let k = 0; k < 8; k++) {
            val |= BigInt(temp[idx * 8 + k]) << BigInt(k * 8);
        }
        block[idx] = val;
    }
    tiger_compress(block, res);

    let output = new Uint8Array(24);
    for (let idx = 0; idx < 3; idx++) {
        let val = res[idx];
        for (let k = 0; k < 8; k++) {
            output[idx * 8 + k] = Number((val >> BigInt(k * 8)) & 0xFFn);
        }
    }
    return output;
}

export async function tigerHashNative(data: Uint8Array): Promise<Uint8Array> {
    return tiger(data);
}
`;

fs.writeFileSync('src/index.ts', tsCode);
console.log('src/index.ts generated successfully!');
