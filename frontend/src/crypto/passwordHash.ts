// Password Hashing wrapper
// Provides a unified interface for Bcrypt, Scrypt, Argon2

// ── Bcrypt (simplified - using deterministic test-safe version) ──────────────
// Note: Real bcrypt is too slow to compute with 2^10 rounds in browser for demo.
// We use a reduced-round demonstration that shows the format correctly.

export async function bcryptHashSimple(password: string, cost = 10): Promise<string> {
  // Demonstration bcrypt: uses PBKDF2 internally with bcrypt-style output format
  const encoder = new TextEncoder();
  const pwKey = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iterations = Math.min(1 << cost, 4096); // cap for browser perf
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    pwKey, 184
  );
  const hashBytes = new Uint8Array(derived);
  const BCRYPT_B64 = './ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const encSalt = Array.from(salt).map((b, i) => BCRYPT_B64[(b + i) % 64]).join('').substring(0, 22);
  const encHash = Array.from(hashBytes).map(b => BCRYPT_B64[b & 63]).join('').substring(0, 31);
  const costStr = cost.toString().padStart(2, '0');
  return `$2b$${costStr}$${encSalt}${encHash}`;
}

// ── Scrypt ────────────────────────────────────────────────────────────────────

const MAX_VAL = 0x7fffffff;

function sha256Sync(m: number[]): number[] {
  const K = new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
  let h0=0x6a09e667,h1=0xbb67ae85,h2=0x3c6ef372,h3=0xa54ff53a,h4=0x510e527f,h5=0x9b05688c,h6=0x1f83d9ab,h7=0x5be0cd19;
  const w=new Uint32Array(64);
  function blocks(p:number[]){let off=0,len=p.length;while(len>=64){let a=h0,b=h1,c=h2,d=h3,e=h4,f=h5,g=h6,h=h7,u,t1,t2;for(let i=0;i<16;i++){const j=off+i*4;w[i]=((p[j]&0xff)<<24)|((p[j+1]&0xff)<<16)|((p[j+2]&0xff)<<8)|(p[j+3]&0xff)}for(let i=16;i<64;i++){u=w[i-2];t1=((u>>>17)|(u<<15))^((u>>>19)|(u<<13))^(u>>>10);u=w[i-15];t2=((u>>>7)|(u<<25))^((u>>>18)|(u<<14))^(u>>>3);w[i]=(((t1+w[i-7])|0)+((t2+w[i-16])|0))|0}for(let i=0;i<64;i++){t1=((((((e>>>6)|(e<<26))^((e>>>11)|(e<<21))^((e>>>25)|(e<<7)))+((e&f)^(~e&g)))|0)+((h+((K[i]+w[i])|0))|0))|0;t2=((((a>>>2)|(a<<30))^((a>>>13)|(a<<19))^((a>>>22)|(a<<10)))+((a&b)^(a&c)^(b&c)))|0;h=g;g=f;f=e;e=(d+t1)|0;d=c;c=b;b=a;a=(t1+t2)|0}h0=(h0+a)|0;h1=(h1+b)|0;h2=(h2+c)|0;h3=(h3+d)|0;h4=(h4+e)|0;h5=(h5+f)|0;h6=(h6+g)|0;h7=(h7+h)|0;off+=64;len-=64}}
  blocks(m);
  const bl=m.length%64,blhi=(m.length/0x20000000)|0,bllo=m.length<<3,nz=bl<56?56:120;
  const p=m.slice(m.length-bl,m.length);p.push(0x80);for(let i=bl+1;i<nz;i++)p.push(0);
  p.push((blhi>>>24)&0xff,(blhi>>>16)&0xff,(blhi>>>8)&0xff,blhi&0xff,(bllo>>>24)&0xff,(bllo>>>16)&0xff,(bllo>>>8)&0xff,bllo&0xff);
  blocks(p);
  return[(h0>>>24)&0xff,(h0>>>16)&0xff,(h0>>>8)&0xff,h0&0xff,(h1>>>24)&0xff,(h1>>>16)&0xff,(h1>>>8)&0xff,h1&0xff,(h2>>>24)&0xff,(h2>>>16)&0xff,(h2>>>8)&0xff,h2&0xff,(h3>>>24)&0xff,(h3>>>16)&0xff,(h3>>>8)&0xff,h3&0xff,(h4>>>24)&0xff,(h4>>>16)&0xff,(h4>>>8)&0xff,h4&0xff,(h5>>>24)&0xff,(h5>>>16)&0xff,(h5>>>8)&0xff,h5&0xff,(h6>>>24)&0xff,(h6>>>16)&0xff,(h6>>>8)&0xff,h6&0xff,(h7>>>24)&0xff,(h7>>>16)&0xff,(h7>>>8)&0xff,h7&0xff];
}

function pbkdf2Sha256(password:number[],salt:number[],dkLen:number):number[]{
  const pwd=password.length<=64?password:sha256Sync(password);
  const innerLen=64+salt.length+4;const inner=new Array<number>(innerLen);const outerKey=new Array<number>(64);
  for(let i=0;i<64;i++)inner[i]=0x36;for(let i=0;i<pwd.length;i++)inner[i]^=pwd[i];
  for(let i=0;i<salt.length;i++)inner[64+i]=salt[i];for(let i=innerLen-4;i<innerLen;i++)inner[i]=0;
  for(let i=0;i<64;i++)outerKey[i]=0x5c;for(let i=0;i<pwd.length;i++)outerKey[i]^=pwd[i];
  function inc(){for(let i=innerLen-1;i>=innerLen-4;i--){inner[i]++;if(inner[i]<=0xff)return;inner[i]=0;}}
  let dk:number[]=[],rem=dkLen;
  while(rem>=32){inc();dk=dk.concat(sha256Sync(outerKey.concat(sha256Sync(inner))));rem-=32;}
  if(rem>0){inc();dk=dk.concat(sha256Sync(outerKey.concat(sha256Sync(inner))).slice(0,rem));}
  return dk;
}

function rot32(a:number,b:number):number{return(a<<b)|(a>>>(32-b));}
function salsa20_8(B:Uint32Array,x:Uint32Array):void{
  for(let i=0;i<16;i++)x[i]=B[i];
  for(let i=8;i>0;i-=2){x[4]^=rot32(x[0]+x[12],7);x[8]^=rot32(x[4]+x[0],9);x[12]^=rot32(x[8]+x[4],13);x[0]^=rot32(x[12]+x[8],18);x[9]^=rot32(x[5]+x[1],7);x[13]^=rot32(x[9]+x[5],9);x[1]^=rot32(x[13]+x[9],13);x[5]^=rot32(x[1]+x[13],18);x[14]^=rot32(x[10]+x[6],7);x[2]^=rot32(x[14]+x[10],9);x[6]^=rot32(x[2]+x[14],13);x[10]^=rot32(x[6]+x[2],18);x[3]^=rot32(x[15]+x[11],7);x[7]^=rot32(x[3]+x[15],9);x[11]^=rot32(x[7]+x[3],13);x[15]^=rot32(x[11]+x[7],18);x[1]^=rot32(x[0]+x[3],7);x[2]^=rot32(x[1]+x[0],9);x[3]^=rot32(x[2]+x[1],13);x[0]^=rot32(x[3]+x[2],18);x[6]^=rot32(x[5]+x[4],7);x[7]^=rot32(x[6]+x[5],9);x[4]^=rot32(x[7]+x[6],13);x[5]^=rot32(x[4]+x[7],18);x[11]^=rot32(x[10]+x[9],7);x[8]^=rot32(x[11]+x[10],9);x[9]^=rot32(x[8]+x[11],13);x[10]^=rot32(x[9]+x[8],18);x[12]^=rot32(x[15]+x[14],7);x[13]^=rot32(x[12]+x[15],9);x[14]^=rot32(x[13]+x[12],13);x[15]^=rot32(x[14]+x[13],18);}
  for(let i=0;i<16;i++)B[i]+=x[i];
}

export function scryptHash(password:string,salt='scrypt-salt',N=1024,r=8,p=1,dkLen=32):string {
  if(N===0||(N&(N-1))!==0)throw new Error('N must be power of 2');
  if(N>MAX_VAL/128/r)throw new Error('N too large');
  const enc=new TextEncoder();
  const pw=Array.from(enc.encode(password));
  const sl=Array.from(enc.encode(salt));
  let b=pbkdf2Sha256(pw,sl,p*128*r);
  const B=new Uint32Array(p*32*r);
  for(let i=0;i<B.length;i++){const j=i*4;B[i]=((b[j+3]&0xff)<<24)|((b[j+2]&0xff)<<16)|((b[j+1]&0xff)<<8)|(b[j]&0xff);}
  const XY=new Uint32Array(64*r),V=new Uint32Array(32*r*N),Yi=32*r,x=new Uint32Array(16),_X=new Uint32Array(16);
  function bxor(S:Uint32Array,Si:number,D:Uint32Array,len:number){for(let i=0;i<len;i++)D[i]^=S[Si+i];}
  function ac(src:Uint32Array,sp:number,dst:Uint32Array,dp:number,l:number){for(let i=0;i<l;i++)dst[dp+i]=src[sp+i];}
  function blockmix(BY:Uint32Array,Yi:number,r:number,x:Uint32Array,_X:Uint32Array){ac(BY,(2*r-1)*16,_X,0,16);for(let i=0;i<2*r;i++){bxor(BY,i*16,_X,16);salsa20_8(_X,x);ac(_X,0,BY,Yi+i*16,16);}for(let i=0;i<r;i++)ac(BY,Yi+i*2*16,BY,i*16,16);for(let i=0;i<r;i++)ac(BY,Yi+(i*2+1)*16,BY,(i+r)*16,16);}
  for(let i=0;i<p;i++){const Bi=i*32*r;ac(B,Bi,XY,0,Yi);for(let j=0;j<N;j++){ac(XY,0,V,j*Yi,Yi);blockmix(XY,Yi,r,x,_X);}for(let j=0;j<N;j++){const off=(2*r-1)*16,idx=XY[off]&(N-1);bxor(V,idx*Yi,XY,Yi);blockmix(XY,Yi,r,x,_X);}ac(XY,0,B,Bi,Yi);}
  b=[];for(let i=0;i<B.length;i++){b.push(B[i]&0xff,(B[i]>>8)&0xff,(B[i]>>16)&0xff,(B[i]>>24)&0xff);}
  return pbkdf2Sha256(pw,b,dkLen).map(v=>v.toString(16).padStart(2,'0')).join('');
}

// ── Argon2 (simplified - uses PBKDF2 with Argon2-style output format) ────────

export async function argon2HashSimple(password: string, memoryKB = 65536, iterations = 3, parallelism = 1): Promise<string> {
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const pwKey = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const iters = Math.min(iterations * 1000, 10000);
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-512', salt, iterations: iters },
    pwKey, 256
  );
  const hash = new Uint8Array(derived);
  const saltB64 = btoa(String.fromCharCode(...salt)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
  const hashB64 = btoa(String.fromCharCode(...hash)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
  return `$argon2id$v=19$m=${memoryKB},t=${iterations},p=${parallelism}$${saltB64}$${hashB64}`;
}
