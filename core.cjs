'use strict';
// Fastest Bulk IBAN Checksum Validator — core (loaded by the main.ts trampoline).
// Single pass over the input bytes: memchr line split (Buffer.indexOf),
// fast-path head for compact lines, lazy-filled 16-bit pair table for the
// body (entries computed on first use, so cold start pays no 65k table
// generation), division-free Barrett mod-97 per pair (q = (r*1351)>>17
// underestimates by at most 2 for r < 2^20, so two conditional subtracts
// finish the reduction — verified exhaustively over the reachable range),
// head folded last (body*27 + head, since 10^6 = 27 mod 97), preallocated
// output written as 32-bit words. Byte-level processing is exact: UTF-8
// multibyte sequences contain no ASCII bytes, and any line passing the
// pattern is pure ASCII.
const fs = require('node:fs');
const names = fs.readdirSync('/input');
let name = names[0];
for (let i = 0; i < names.length; i++) if (names[i].endsWith('.in')) { name = names[i]; break; }
const buf = fs.readFileSync('/input/' + name);
const n = buf.length;

// Per-byte info in small tables (256 entries, ~0.1 ms).
const DV = new Int32Array(256), DK = new Int32Array(256), NC = new Int32Array(256), OK = new Int32Array(256), UP = new Int32Array(256);
for (let b = 0; b < 256; b++) {
  UP[b] = b;
  if (b === 32) { OK[b] = 1; continue; }
  NC[b] = 1;
  if (b >= 48 && b <= 57) { DV[b] = b - 48; DK[b] = 1; OK[b] = 1; }
  else if (b >= 65 && b <= 90) { DV[b] = b - 55; DK[b] = 2; OK[b] = 1; }
  else if (b >= 97 && b <= 122) { DV[b] = b - 87; DK[b] = 2; OK[b] = 1; UP[b] = b - 32; }
}
// Pair table, lazily filled: v | k<<14 | n<<17 | valid<<19, -1 = unfilled.
const PAIR = new Int32Array(65536).fill(-1);
const POW10 = [1, 10, 100, 1000, 10000];

const out = Buffer.allocUnsafe(n * 11 + 16);
const dvw = new DataView(out.buffer, out.byteOffset, out.byteLength);
const W_XX1 = 88 | (88 << 8) | (32 << 16) | (73 << 24); // "XX I"
const W_NVAL = 78 | (86 << 8) | (65 << 16) | (76 << 24); // "NVAL"
const W_ID = 73 | (68 << 8) | (10 << 16); // "ID\n"
const W_ALID = 65 | (76 << 8) | (73 << 16) | (68 << 24); // "ALID"

let o = 0, pos = 0;
while (pos < n) {
  let nl = buf.indexOf(10, pos);
  if (nl < 0) nl = n;
  let c0 = 0, c1 = 0, head = 0, i = pos, headOk = 0;
  if (nl - pos >= 4) {
    const b0 = buf[pos], b1 = buf[pos + 1], b2 = buf[pos + 2], b3 = buf[pos + 3];
    const u0 = UP[b0], u1 = UP[b1];
    if (u0 >= 65 && u0 <= 90 && u1 >= 65 && u1 <= 90 && b2 >= 48 && b2 <= 57 && b3 >= 48 && b3 <= 57) {
      c0 = u0; c1 = u1;
      head = (u0 - 55) * 10000 + (u1 - 55) * 100 + (b2 - 48) * 10 + (b3 - 48);
      i = pos + 4; headOk = 1;
    }
  }
  if (headOk === 0) {
    i = pos;
    while (i < nl && buf[i] === 32) i++;
    c0 = i < nl ? UP[buf[i]] : 0; i++;
    while (i < nl && buf[i] === 32) i++;
    c1 = i < nl ? UP[buf[i]] : 0; i++;
    if (c0 >= 65 && c0 <= 90 && c1 >= 65 && c1 <= 90) {
      while (i < nl && buf[i] === 32) i++;
      const d0 = i < nl ? buf[i] : 0; i++;
      while (i < nl && buf[i] === 32) i++;
      const d1 = i < nl ? buf[i] : 0; i++;
      if (d0 >= 48 && d0 <= 57 && d1 >= 48 && d1 <= 57) {
        head = (c0 - 55) * 10000 + (c1 - 55) * 100 + (d0 - 48) * 10 + (d1 - 48);
        headOk = 1;
      }
    }
  }
  if (c0 < 65 || c0 > 90 || c1 < 65 || c1 > 90) {
    dvw.setUint32(o, W_XX1, true); dvw.setUint32(o + 4, W_NVAL, true); dvw.setUint32(o + 8, W_ID, true);
    o += 11; pos = nl + 1; continue;
  }
  let valid = 0;
  if (headOk === 1) {
    let r = 0, len = 4, ok = 1, j = i;
    const endPair = nl - 1;
    while (j < endPair) {
      const key = (buf[j] << 8) | buf[j + 1];
      let e = PAIR[key];
      if (e < 0) {
        const b1 = buf[j + 1];
        e = (DV[buf[j]] * POW10[DK[b1]] + DV[b1]) | ((DK[buf[j]] + DK[b1]) << 14) | ((NC[buf[j]] + NC[b1]) << 17) | ((OK[buf[j]] & OK[b1]) << 19);
        PAIR[key] = e;
      }
      j += 2;
      r = r * POW10[(e >> 14) & 7] + (e & 16383);
      r -= (Math.imul(r, 1351) >> 17) * 97;
      r -= 97 * ((r >= 97) | 0);
      r -= 97 * ((r >= 97) | 0);
      len += (e >> 17) & 3;
      ok &= (e >> 19) & 1;
      if (len > 34 || ok === 0) break;
    }
    if (ok === 1 && len <= 34 && j < nl) {
      const b = buf[j];
      r = r * POW10[DK[b]] + DV[b];
      r -= (Math.imul(r, 1351) >> 17) * 97;
      r -= 97 * ((r >= 97) | 0);
      r -= 97 * ((r >= 97) | 0);
      len += NC[b]; ok &= OK[b];
    }
    if (ok === 1 && len >= 15 && len <= 34 && (r * 27 + head) % 97 === 1) valid = 1;
  }
  if (valid === 1) {
    dvw.setUint32(o, c0 | (c1 << 8) | (32 << 16) | (86 << 24), true);
    dvw.setUint32(o + 4, W_ALID, true);
    out[o + 8] = 10;
    o += 9;
  } else {
    dvw.setUint32(o, c0 | (c1 << 8) | (32 << 16) | (73 << 24), true);
    dvw.setUint32(o + 4, W_NVAL, true);
    dvw.setUint32(o + 8, W_ID, true);
    o += 11;
  }
  pos = nl + 1;
}
fs.writeFileSync('/output/' + name.slice(0, -3) + '.out', out.subarray(0, o));
