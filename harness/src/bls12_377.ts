// BLS12-377 G1 arithmetic, pure bigint. Modeled on bn254.ts.
// Curve: y^2 = x^3 + 1 (short Weierstrass, b = 1)
// p = 377 bits, r = 253 bits. Non-Montgomery (standard) form throughout.

export const P = 0x01ae3a4617c510eac63b05c06ca1493b1a22d9f300f5138f1ef3622fba094800170b5d44300000008508c00000000001n;
export const R = 0x12ab655e9a2ca55660b44d1e5c37b00159aa76fed00000010a11800000000001n;
export const B = 1n;

function mod(x: bigint, n: bigint): bigint {
  const r = x % n;
  return r < 0n ? r + n : r;
}

export const fpAdd = (a: bigint, b: bigint) => mod(a + b, P);
export const fpSub = (a: bigint, b: bigint) => mod(a - b, P);
export const fpMul = (a: bigint, b: bigint) => mod(a * b, P);

function powMod(base: bigint, exp: bigint, n: bigint): bigint {
  let r = 1n, x = mod(base, n), k = exp;
  while (k > 0n) {
    if (k & 1n) r = (r * x) % n;
    x = (x * x) % n;
    k >>= 1n;
  }
  return r;
}
export const fpInv = (a: bigint) => powMod(a, P - 2n, P);

export type Pt = { x: bigint; y: bigint };
// G1 generator (affine, standard form) from the task brief.
export const G: Pt = {
  x: 0x008848defe740a67c8fc6225bf87ff5485951e2caa9d41bb188282c8bd37cb5cd5481512ffcd394eeab9b16eb21be9efn,
  y: 0x01914a69c5102eff1f674f5d30afeec4bd7fb348ca3e52d96d182ad44fb82305c2fe3d3634a9591afd82de55559c8ea6n,
};
// Point at infinity. We represent affine infinity as (0, 0); the real curve
// has no rational point with (x=0, y=0) since y^2 = 0^3 + 1 = 1 has no root
// at y = 0, so this sentinel is unambiguous.
export const ZERO: Pt = { x: 0n, y: 0n };

export function isInfinity(p: Pt): boolean {
  return p.x === 0n && p.y === 0n;
}

export function add(p: Pt, q: Pt): Pt {
  if (isInfinity(p)) return q;
  if (isInfinity(q)) return p;
  if (p.x === q.x) {
    if (p.y === q.y) return dbl(p);
    return ZERO;
  }
  const lam = fpMul(fpSub(q.y, p.y), fpInv(fpSub(q.x, p.x)));
  const x = fpSub(fpSub(fpMul(lam, lam), p.x), q.x);
  const y = fpSub(fpMul(lam, fpSub(p.x, x)), p.y);
  return { x, y };
}

export function dbl(p: Pt): Pt {
  if (isInfinity(p)) return p;
  // lam = 3x^2 / 2y  (a = 0 for BLS12-377 G1)
  const lam = fpMul(fpMul(3n, fpMul(p.x, p.x)), fpInv(fpMul(2n, p.y)));
  const x = fpSub(fpMul(lam, lam), fpMul(2n, p.x));
  const y = fpSub(fpMul(lam, fpSub(p.x, x)), p.y);
  return { x, y };
}

export function mulScalar(p: Pt, k: bigint): Pt {
  let r = ZERO;
  let a = p;
  let n = mod(k, R);
  while (n > 0n) {
    if (n & 1n) r = add(r, a);
    a = dbl(a);
    n >>= 1n;
  }
  return r;
}

// Jacobian coords. Same formulas as bn254.ts because a = 0 for both curves.
export type Jac = { x: bigint; y: bigint; z: bigint };
export const JZERO: Jac = { x: 1n, y: 1n, z: 0n };

export function jacMixedAdd(p: Jac, q: Pt): Jac {
  if (p.z === 0n) return { x: q.x, y: q.y, z: 1n };
  if (isInfinity(q)) return p;
  const Z1Z1 = fpMul(p.z, p.z);
  const U2 = fpMul(q.x, Z1Z1);
  const S2 = fpMul(q.y, fpMul(p.z, Z1Z1));
  const H = fpSub(U2, p.x);
  const rr = fpSub(S2, p.y);
  if (H === 0n) {
    if (rr === 0n) return jacDouble(p);
    return JZERO;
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

export function jacDouble(p: Jac): Jac {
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

export function batchToAffine(pts: Jac[]): Pt[] {
  const n = pts.length;
  const out: Pt[] = new Array(n);
  const nonzero: number[] = [];
  for (let i = 0; i < n; i++) {
    if (pts[i].z === 0n) out[i] = ZERO;
    else nonzero.push(i);
  }
  const m = nonzero.length;
  if (m === 0) return out;

  const prefix: bigint[] = new Array(m);
  prefix[0] = pts[nonzero[0]].z;
  for (let i = 1; i < m; i++) prefix[i] = fpMul(prefix[i - 1], pts[nonzero[i]].z);

  let inv = fpInv(prefix[m - 1]);
  const zInv: bigint[] = new Array(m);
  for (let i = m - 1; i > 0; i--) {
    zInv[i] = fpMul(inv, prefix[i - 1]);
    inv = fpMul(inv, pts[nonzero[i]].z);
  }
  zInv[0] = inv;

  for (let k = 0; k < m; k++) {
    const i = nonzero[k];
    const z1 = zInv[k];
    const z2 = fpMul(z1, z1);
    const z3 = fpMul(z2, z1);
    out[i] = { x: fpMul(pts[i].x, z2), y: fpMul(pts[i].y, z3) };
  }
  return out;
}
