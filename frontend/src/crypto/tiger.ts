// Tiger Hash - Pure TypeScript Implementation
// Ported from crypto-tiger/src/index.ts

const t1 = new BigUint64Array(256);
const t2 = new BigUint64Array(256);
const t3 = new BigUint64Array(256);
const t4 = new BigUint64Array(256);

const table: bigint[] = [
  0x02AAB17CF7E90C5En, 0xAC424B03E243A8ECn, 0x72CD5BE30DD5FCD3n, 0x6D019B93F6F97F3An, 0xCD9978FFD21F9193n, 0x7573A1C9708029E2n, 0xB164326B922A83C3n, 0x46883EEE04915870n, 0xEAACE3057103ECE6n, 0xC54169B808A3535Cn, 0x4CE754918DDEC47Cn, 0x0AA2F4DFDC0DF40Cn, 0x10B76F18A74DBEFAn, 0xC6CCB6235AD1AB6An, 0x13726121572FE2FFn, 0x1A488C6F199D921En,
  0x4BC9F9F4DA0007CAn, 0x26F5E6F6E85241C7n, 0x859079DBEA5947B6n, 0x4F1885C5C99E8C92n, 0xD78E761EA96F864Bn, 0x8E36428C52B5C17Dn, 0x69CF6827373063C1n, 0xB607C93D9BB4C56En, 0x7D820E760E76B5EAn, 0x645C9CC6F07FDC42n, 0xBF38A078243342E0n, 0x5F6B343C9D2E7D04n, 0xF2C28AEB600B0EC6n, 0x6C0ED85F7254BCACn, 0x71592281A4DB4FE5n, 0x1967FA69CE0FED9Fn,
  0xFD5293F8B96545DBn, 0xC879E9D7F2A7600Bn, 0x860248920193194En, 0xA4F9533B2D9CC0B3n, 0x9053836C15957613n, 0xDB6DCF8AFC357BF1n, 0x18BEEA7A7A370F57n, 0x037117CA50B99066n, 0x6AB30A9774424A35n, 0xF4E92F02E325249Bn, 0x7739DB07061CCAE1n, 0xD8F3B49CECA42A05n, 0xBD56BE3F51382F73n, 0x45FAED5843B0BB28n, 0x1C813D5C11BF1F83n, 0x8AF0E4B6D75FA169n,
  0x33EE18A487AD9999n, 0x3C26E8EAB1C94410n, 0xB510102BC0A822F9n, 0x141EEF310CE6123Bn, 0xFC65B90059DDB154n, 0xE0158640C5E0E607n, 0x884E079826C3A3CFn, 0x930D0D9523C535FDn, 0x35638D754E9A2B00n, 0x4085FCCF40469DD5n, 0xC4B17AD28BE23A4Cn, 0xCAB2F0FC6A3E6A2En, 0x2860971A6B943FCDn, 0x3DDE6EE212E30446n, 0x6222F32AE01765AEn, 0x5D550BB5478308FEn,
  0xA9EFA98DA0EDA22An, 0xC351A71686C40DA7n, 0x1105586D9C867C84n, 0xDCFFEE85FDA22853n, 0xCCFBD0262C5EEF76n, 0xBAF294CB8990D201n, 0xE69464F52AFAD975n, 0x94B013AFDF133E14n, 0x06A7D1A32823C958n, 0x6F95FE5130F61119n, 0xD92AB34E462C06C0n, 0xED7BDE33887C71D2n, 0x79746D6E6518393En, 0x5BA419385D713329n, 0x7C1BA6B948A97564n, 0x31987C197BFDAC67n,
  0xDE6C23C44B053D02n, 0x581C49FED002D64Dn, 0xDD474D6338261571n, 0xAA4546C3E473D062n, 0x928FCE349455F860n, 0x48161BBACAAB94D9n, 0x63912430770E6F68n, 0x6EC8A5E602C6641Cn, 0x87282515337DDD2Bn, 0x2CDA6B42034B701Bn, 0xB03D37C181CB096Dn, 0xE108438266C71C6Fn, 0x2B3180C7EB51B255n, 0xDF92B82F96C08BBCn, 0x5C68C8C0A632F3BAn, 0x5504CC861C3D0556n,
  0xABBFA4E55FB26B8Fn, 0x41848B0AB3BACEB4n, 0xB334A273AA445D32n, 0xBCA696F0A85AD881n, 0x24F6EC65B528D56Cn, 0x0CE1512E90F4524An, 0x4E9DD79D5506D35An, 0x258905FAC6CE9779n, 0x2019295B3E109B33n, 0xF8A9478B73A054CCn, 0x2924F2F934417EB0n, 0x3993357D536D1BC4n, 0x38A81AC21DB6FF8Bn, 0x47C4FBF17D6016BFn, 0x1E0FAADD7667E3F5n, 0x7ABCFF62938BEB96n,
  0xA78DAD948FC179C9n, 0x8F1F98B72911E50Dn, 0x61E48EAE27121A91n, 0x4D62F7AD31859808n, 0xECEBA345EF5CEAEBn, 0xF5CEB25EBC9684CEn, 0xF633E20CB7F76221n, 0xA32CDF06AB8293E4n, 0x985A202CA5EE2CA4n, 0xCF0B8447CC8A8FB1n, 0x9F765244979859A3n, 0xA8D516B1A1240017n, 0x0BD7BA3EBB5DC726n, 0xE54BCA55B86ADB39n, 0x1D7A3AFD6C478063n, 0x519EC608E7669EDDn,
  0x0E5715A2D149AA23n, 0x177D4571848FF194n, 0xEEB55F3241014C22n, 0x0F5E5CA13A6E2EC2n, 0x8029927B75F5C361n, 0xAD139FABC3D6E436n, 0x0D5DF1A94CCF402Fn, 0x3E8BD948BEA5DFC8n, 0xA5A0D357BD3FF77En, 0xA2D12E251F74F645n, 0x66FD9E525E81A082n, 0x2E0C90CE7F687A49n, 0xC2E8BCBEBA973BC5n, 0x000001BCE509745Fn, 0x423777BBE6DAB3D6n, 0xD1661C7EAEF06EB5n,
  0xA1781F354DAACFD8n, 0x2D11284A2B16AFFCn, 0xF1FC4F67FA891D1Fn, 0x73ECC25DCB920ADAn, 0xAE610C22C2A12651n, 0x96E0A810D356B78An, 0x5A9A381F2FE7870Fn, 0xD5AD62EDE94E5530n, 0xD225E5E8368D1427n, 0x65977B70C7AF4631n, 0x99F889B2DE39D74Fn, 0x233F30BF54E1D143n, 0x9A9675D3D9A63C97n, 0x5470554FF334F9A8n, 0x166ACB744A4F5688n, 0x70C74CAAB2E4AEADn,
  0xF0D091646F294D12n, 0x57B82A89684031D1n, 0xEFD95A5A61BE0B6Bn, 0x2FBD12E969F2F29An, 0x9BD37013FEFF9FE8n, 0x3F9B0404D6085A06n, 0x4940C1F3166CFE15n, 0x09542C4DCDF3DEFBn, 0xB4C5218385CD5CE3n, 0xC935B7DC4462A641n, 0x3417F8A68ED3B63Fn, 0xB80959295B215B40n, 0xF99CDAEF3B8C8572n, 0x018C0614F8FCB95Dn, 0x1B14ACCD1A3ACDF3n, 0x84D471F200BB732Dn,
  0xC1A3110E95E8DA16n, 0x430A7220BF1A82B8n, 0xB77E090D39DF210En, 0x5EF4BD9F3CD05E9Dn, 0x9D4FF6DA7E57A444n, 0xDA1D60E183D4A5F8n, 0xB287C38417998E47n, 0xFE3EDC121BB31886n, 0xC7FE3CCC980CCBEFn, 0xE46FB590189BFD03n, 0x3732FD469A4C57DCn, 0x7EF700A07CF1AD65n, 0x59C64468A31D8859n, 0x762FB0B4D45B61F6n, 0x155BAED099047718n, 0x68755E4C3D50BAA6n,
  0xE9214E7F22D8B4DFn, 0x2ADDBF532EAC95F4n, 0x32AE3909B4BD0109n, 0x834DF537B08E3450n, 0xFA209DA84220728Dn, 0x9E691D9B9EFE23F7n, 0x0446D288C4AE8D7Fn, 0x7B4CC524E169785Bn, 0x21D87F0135CA1385n, 0xCEBB400F137B8AA5n, 0x272E2B66580796BEn, 0x3612264125C2B0DEn, 0x057702BDAD1EFBB2n, 0xD4BABB8EACF84BE9n, 0x91583139641BC67Bn, 0x8BDC2DE08036E024n,
  0x603C8156F49F68EDn, 0xF7D236F7DBEF5111n, 0x9727C4598AD21E80n, 0xA08A0896670A5FD7n, 0xCB4A8F4309EBA9CBn, 0x81AF564B0F7036A1n, 0xC0B99AA778199ABDn, 0x959F1EC83FC8E952n, 0x8C505077794A81B9n, 0x3ACAAF8F056338F0n, 0x07B43F50627A6778n, 0x4A44AB49F5ECCC77n, 0x3BC3D6E4B679EE98n, 0x9CC0D4D1CF14108Cn, 0x4406C00B206BC8A0n, 0x82A18854C8D72D89n,
  0x67E366B35C3C432Cn, 0xB923DD61102B37F2n, 0x56AB2779D884271Dn, 0xBE83E1B0FF1525AFn, 0xFB7C65D4217E49A9n, 0x6BDBE0E76D48E7D4n, 0x08DF828745D9179En, 0x22EA6A9ADD53BD34n, 0xE36E141C5622200An, 0x7F805D1B8CB750EEn, 0xAFE5C7A59F58E837n, 0xE27F996A4FB1C23Cn, 0xD3867DFB0775F0D0n, 0xD0E673DE6E88891An, 0x123AEB9EAFB86C25n, 0x30F1D5D5C145B895n,
  0xBB434A2DEE7269E7n, 0x78CB67ECF931FA38n, 0xF33B0372323BBF9Cn, 0x52D66336FB279C74n, 0x505F33AC0AFB4EAAn, 0xE8A5CD99A2CCE187n, 0x534974801E2D30BBn, 0x8D2D5711D5876D90n, 0x1F1A412891BC038En, 0xD6E2E71D82E56648n, 0x74036C3A497732B7n, 0x89B67ED96361F5ABn, 0xFFED95D8F1EA02A2n, 0xE72B3BD61464D43Dn, 0xA6300F170BDC4820n, 0xEBC18760ED78A77An,
];

for (let i = 0; i < 256; i++) {
  t1[i] = table[i] ?? 0n;
  t2[i] = table[i + 256] ?? 0n;
  t3[i] = table[i + 512] ?? 0n;
  t4[i] = table[i + 768] ?? 0n;
}

const MASK64 = 0xFFFFFFFFFFFFFFFFn;
const add64 = (a: bigint, b: bigint) => (a + b) & MASK64;
const sub64 = (a: bigint, b: bigint) => (a - b) & MASK64;
const mul64 = (a: bigint, b: bigint) => (a * b) & MASK64;
const xor64 = (a: bigint, b: bigint) => a ^ b;
const not64 = (a: bigint) => (~a) & MASK64;
const shl64 = (a: bigint, b: number) => (a << BigInt(b)) & MASK64;
const shr64 = (a: bigint, b: number) => a >> BigInt(b);

function round(a: bigint, b: bigint, c: bigint, x: bigint, mul: number) {
  const c_new = xor64(c, x);
  const c_byte0 = Number(c_new & 0xFFn);
  const c_byte1 = Number((c_new >> 8n) & 0xFFn);
  const c_byte2 = Number((c_new >> 16n) & 0xFFn);
  const c_byte3 = Number((c_new >> 24n) & 0xFFn);
  const c_byte4 = Number((c_new >> 32n) & 0xFFn);
  const c_byte5 = Number((c_new >> 40n) & 0xFFn);
  const c_byte6 = Number((c_new >> 48n) & 0xFFn);
  const c_byte7 = Number((c_new >> 56n) & 0xFFn);
  const a_new = sub64(a, xor64(xor64(xor64(t1[c_byte0], t2[c_byte2]), t3[c_byte4]), t4[c_byte6]));
  let b_new = add64(b, xor64(xor64(xor64(t4[c_byte1], t3[c_byte3]), t2[c_byte5]), t1[c_byte7]));
  b_new = mul64(b_new, BigInt(mul));
  return { a: a_new, b: b_new, c: c_new };
}

function pass(a: bigint, b: bigint, c: bigint, x: bigint[], mul: number) {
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

function key_schedule(x: bigint[]) {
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

function tiger_compress(str: bigint[], state: bigint[]) {
  let a = state[0], b = state[1], c = state[2];
  const aa = a, bb = b, cc = c;
  const x = [...str];
  let r, tmp;
  r = pass(a, b, c, x, 5); a = r.a; b = r.b; c = r.c;
  tmp = a; a = c; c = b; b = tmp;
  key_schedule(x);
  r = pass(a, b, c, x, 7); a = r.a; b = r.b; c = r.c;
  tmp = a; a = c; c = b; b = tmp;
  key_schedule(x);
  r = pass(a, b, c, x, 9); a = r.a; b = r.b; c = r.c;
  tmp = a; a = c; c = b; b = tmp;
  a = xor64(a, aa);
  b = sub64(b, bb);
  c = add64(c, cc);
  state[0] = a; state[1] = b; state[2] = c;
}

function tigerInternal(data: Uint8Array): Uint8Array {
  const length = BigInt(data.length);
  const res: bigint[] = [0x0123456789ABCDEFn, 0xFEDCBA9876543210n, 0xF096A5B4C3B2E187n];
  let i = length, offset = 0;
  while (i >= 64n) {
    const block: bigint[] = [];
    for (let j = 0; j < 8; j++) {
      let val = 0n;
      for (let k = 0; k < 8; k++) val |= BigInt(data[offset + j * 8 + k]) << BigInt(k * 8);
      block.push(val);
    }
    tiger_compress(block, res);
    offset += 64; i -= 64n;
  }
  const temp = new Uint8Array(64);
  for (let j = 0; j < Number(i); j++) temp[j] = data[offset + j];
  temp[Number(i)] = 0x01;
  let j = Number(i) + 1;
  for (; (j & 7) !== 0; j++) temp[j] = 0;
  if (j > 56) {
    for (; j < 64; j++) temp[j] = 0;
    const block: bigint[] = [];
    for (let idx = 0; idx < 8; idx++) {
      let val = 0n;
      for (let k = 0; k < 8; k++) val |= BigInt(temp[idx * 8 + k]) << BigInt(k * 8);
      block.push(val);
    }
    tiger_compress(block, res); j = 0;
  }
  for (; j < 56; j++) temp[j] = 0;
  const lenBits = length << 3n;
  for (let k = 0; k < 8; k++) temp[56 + k] = Number((lenBits >> BigInt(k * 8)) & 0xFFn);
  const block: bigint[] = [];
  for (let idx = 0; idx < 8; idx++) {
    let val = 0n;
    for (let k = 0; k < 8; k++) val |= BigInt(temp[idx * 8 + k]) << BigInt(k * 8);
    block.push(val);
  }
  tiger_compress(block, res);
  const output = new Uint8Array(24);
  for (let idx = 0; idx < 3; idx++) {
    const val = res[idx];
    for (let k = 0; k < 8; k++) output[idx * 8 + k] = Number((val >> BigInt(k * 8)) & 0xFFn);
  }
  return output;
}

export function tigerHash(data: Uint8Array): string {
  const result = tigerInternal(data);
  return Array.from(result).map(b => b.toString(16).padStart(2, '0')).join('');
}

export function tigerHashText(text: string): string {
  const encoder = new TextEncoder();
  return tigerHash(encoder.encode(text));
}
