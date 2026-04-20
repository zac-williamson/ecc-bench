// Pre-generate BLS12-377 MSM test vectors (short-Weierstrass G1, y^2 = x^3 + 1).
//
// Mirrors bench/gen-vectors.mjs but for BLS12-377. Output layout:
//   [ points (N * 96 bytes: [x_48_le || y_48_le] per point)
//   , scalars (N * 32 bytes: standard form, LE)
//   ]
// File names: harness/public/vectors/bls12_377-2p{k}.bin
//
// Usage:
//   node bench/gen-vectors-bls12_377.mjs           # generates k=10,14
//   node bench/gen-vectors-bls12_377.mjs 10 14 16
//
// Curve params (from spec sheet):
//   p (377b) = 0x01ae3a4617c510eac63b05c06ca1493b1a22d9f300f5138f1ef3622fba094800170b5d44300000008508c00000000001
//   r (253b) = 0x12ab655e9a2ca55660b44d1e5c37b00159aa76fed00000010a11800000000001
//   b = 1 (so y^2 = x^3 + 1)
//   G1 generator x, y as hex below.

import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const OUT_DIR = resolve(new URL(import.meta.url).pathname, '../../harness/public/vectors');

const P = 0x01ae3a4617c510eac63b05c06ca1493b1a22d9f300f5138f1ef3622fba094800170b5d44300000008508c00000000001n;
const R = 0x12ab655e9a2ca55660b44d1e5c37b00159aa76fed00000010a11800000000001n;
const Gx = 0x008848defe740a67c8fc6225bf87ff5485951e2caa9d41bb188282c8bd37cb5cd5481512ffcd394eeab9b16eb21be9efn;
const Gy = 0x01914a69c5102eff1f674f5d30afeec4bd7fb348ca3e52d96d182ad44fb82305c2fe3d3634a9591afd82de55559c8ea6n;

const mod = (x, n) => { const r = x % n; return r < 0n ? r + n : r; };
const fpAdd = (a, b) => mod(a + b, P);
const fpSub = (a, b) => mod(a - b, P);
const fpMul = (a, b) => mod(a * b, P);
function powMod(base, exp, n) {
  let r = 1n, x = mod(base, n), k = exp;
  while (k > 0n) { if (k & 1n) r = (r * x) % n; x = (x * x) % n; k >>= 1n; }
  return r;
}
const fpInv = (a) => powMod(a, P - 2n, P);

// Jacobian `p + affine q`. Curve a=0, b=1, so identical to the BN254 helper.
// p.z === 0n denotes point at infinity.
function jacMixedAdd(p, q) {
  if (p.z === 0n) return { x: q.x, y: q.y, z: 1n };
  const Z1Z1 = fpMul(p.z, p.z);
  const U2 = fpMul(q.x, Z1Z1);
  const S2 = fpMul(q.y, fpMul(p.z, Z1Z1));
  const H = fpSub(U2, p.x);
  const rr = fpSub(S2, p.y);
  if (H === 0n) {
    if (rr === 0n) return jacDouble(p);
    return { x: 1n, y: 1n, z: 0n };
  }
  const HH = fpMul(H, H);
  const I = fpMul(4n, HH);
  const J = fpMul(H, I);
  const r = fpMul(2n, rr);
  const V = fpMul(p.x, I);
  const X3 = fpSub(fpSub(fpMul(r, r), J), fpMul(2n, V));
  const Y3 = fpSub(fpMul(r, fpSub(V, X3)), fpMul(2n, fpMul(p.y, J)));
  const Zsum = fpAdd(p.z, H);
  const Z3 = fpSub(fpSub(fpMul(Zsum, Zsum), Z1Z1), HH);
  return { x: X3, y: Y3, z: Z3 };
}

// Jacobian doubling for a=0 curves.
function jacDouble(p) {
  if (p.z === 0n) return p;
  const A = fpMul(p.x, p.x);
  const BB = fpMul(p.y, p.y);
  const C = fpMul(BB, BB);
  const XB = fpAdd(p.x, BB);
  const D = fpMul(2n, fpSub(fpSub(fpMul(XB, XB), A), C));
  const E = fpMul(3n, A);
  const F = fpMul(E, E);
  const X3 = fpSub(F, fpMul(2n, D));
  const Y3 = fpSub(fpMul(E, fpSub(D, X3)), fpMul(8n, C));
  const Z3 = fpMul(fpMul(2n, p.y), p.z);
  return { x: X3, y: Y3, z: Z3 };
}

// Batch Montgomery-trick conversion to affine for an array of Jacobian points.
function batchToAffine(pts) {
  const n = pts.length;
  const out = new Array(n);
  const nz = [];
  for (let i = 0; i < n; i++) if (pts[i].z !== 0n) nz.push(i); else out[i] = { x: 0n, y: 0n };
  const m = nz.length;
  if (m === 0) return out;
  const prefix = new Array(m);
  prefix[0] = pts[nz[0]].z;
  for (let i = 1; i < m; i++) prefix[i] = fpMul(prefix[i - 1], pts[nz[i]].z);
  let inv = fpInv(prefix[m - 1]);
  const zInv = new Array(m);
  for (let i = m - 1; i > 0; i--) {
    zInv[i] = fpMul(inv, prefix[i - 1]);
    inv = fpMul(inv, pts[nz[i]].z);
  }
  zInv[0] = inv;
  for (let k = 0; k < m; k++) {
    const i = nz[k];
    const z1 = zInv[k];
    const z2 = fpMul(z1, z1);
    const z3 = fpMul(z2, z1);
    out[i] = { x: fpMul(pts[i].x, z2), y: fpMul(pts[i].y, z3) };
  }
  return out;
}

function xorshift64(s) {
  let x = s;
  x ^= (x << 13n) & ((1n << 64n) - 1n);
  x ^= x >> 7n;
  x ^= (x << 17n) & ((1n << 64n) - 1n);
  return x;
}

function bigintToLE(x, out, off, len) {
  let v = x;
  for (let i = 0; i < len; i++) { out[off + i] = Number(v & 0xffn); v >>= 8n; }
}

function genVectors(size, seed = 0x1234_5678_abcd_ef01n) {
  const points = new Uint8Array(size * 96);
  const scalars = new Uint8Array(size * 32);
  const jacs = new Array(size);
  const G = { x: Gx, y: Gy };
  // Distinct BLS12-377 points: i * G + G = (i+1) * G, for i = 0..size-1.
  // We do this with a running Jacobian point and mixed addition with G.
  let running = { x: G.x, y: G.y, z: 1n };
  for (let i = 0; i < size; i++) {
    jacs[i] = running;
    running = jacMixedAdd(running, G);
  }
  const aff = batchToAffine(jacs);
  let s = seed || 1n;
  const buf = new Uint8Array(32);
  for (let i = 0; i < size; i++) {
    // 48-byte LE x then 48-byte LE y, per canonical BLS12-377 point layout.
    bigintToLE(aff[i].x, points, i * 96, 48);
    bigintToLE(aff[i].y, points, i * 96 + 48, 48);
    // xorshift-seeded scalar, reduced mod r.
    for (let j = 0; j < 32; j += 8) {
      s = xorshift64(s);
      for (let k = 0; k < 8; k++) buf[j + k] = Number((s >> BigInt(k * 8)) & 0xffn);
    }
    let scal = 0n;
    for (let i2 = 31; i2 >= 0; i2--) scal = (scal << 8n) | BigInt(buf[i2]);
    scal = scal % R;
    bigintToLE(scal, scalars, i * 32, 32);
  }
  return { points, scalars };
}

const args = process.argv.slice(2);
const ks = args.length > 0 ? args.map((a) => +a) : [10, 14];

mkdirSync(OUT_DIR, { recursive: true });

for (const k of ks) {
  const size = 1 << k;
  process.stderr.write(`[gen-bls] 2^${k} (N=${size})… `);
  const t0 = performance.now();
  const { points, scalars } = genVectors(size);
  const combined = new Uint8Array(points.byteLength + scalars.byteLength);
  combined.set(points, 0);
  combined.set(scalars, points.byteLength);
  const out = resolve(OUT_DIR, `bls12_377-2p${k}.bin`);
  writeFileSync(out, combined);
  const dt = performance.now() - t0;
  process.stderr.write(`${(dt / 1000).toFixed(1)}s, ${(combined.byteLength / 1048576).toFixed(1)} MB -> ${out}\n`);
}
