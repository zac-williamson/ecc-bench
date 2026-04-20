import { jsHelpers } from "./finite-field-generate.js";
import { randomScalars } from "./finite-field-js.js";
import {
  decompose as _wasmDecompose,
  fromPackedBytes,
  fromPackedBytesDouble,
  toPackedBytes,
  memory,
  dataOffset,
  extractBitSlice,
} from "./wasm/scalar-glv.wasm.js";
import { bigintFromBytes } from "./util.js";

export {
  writeBytesScalar,
  readBytesScalar,
  decompose,
  decomposeScalar,
  testDecomposeRandomScalar,
  scratchPtr,
  bytesPtr,
  fieldSizeBytes as scalarSize,
  packedSizeBytes as packedScalarSize,
  getPointer as getPointerScalar,
  resetPointers as resetPointersScalar,
  memory as memoryScalar,
  extractBitSlice,
  bitLengthGlv as scalarBitlength,
};

// BN254 scalar field parameters (Fr).
// r = 21888242871839275222246405745257275088548364400416034343698204186575808495617
let r = 0x30644e72e131a029b85045b68181585d2833e84879b9709143e1f593f0000001n;
// BN254 cube root of unity in Fr (the "small" root, paired with beta in Fp).
// lambda = 4407920970296243842393367215006156084916469457145843978461
let lambda = 0xb3c4d79d41a917585bfc41088d8daaa78b17ea66b99c90ddn;
let beta = 0x59e26bcea0d48bacd4f263f1acdb5c4f5763473177fffffen;

// GLV 2D short lattice basis for BN254 Fr.
// Ported from barretenberg/cpp/src/barretenberg/ecc/fields/endomorphism_scalars.py.
// a1 = 2x+1, b1 = -(6x^2+2x), a2 = 6x^2+4x+1, b2 = 2x+1, where x = 0x44e992b44a6909f1.
// Verified: a_i + lambda * b_i == 0 (mod r), |a1*b2 - a2*b1| == r.
let a1 = 0x89d3256894d213e3n; //  64 bits
let b1 = -0x6f4d8248eeb859fc8211bbeb7d4f1128n; // 127 bits (negative)
let a2 = 0x6f4d8248eeb859fd0be4e1541221250bn; // 127 bits
let b2 = 0x89d3256894d213e3n; //  64 bits

// Precomputed fixed-point approximations for Babai rounding (fr.hpp constants).
//   endo_g1 = floor((-b1) * 2^256 / r)
//   endo_g2 = floor(  b2  * 2^256 / r)
//   endo_minus_b1 = -b1 mod r
//   endo_b2       =  b2 mod r
let endo_g1 = 0x7a7bd9d4391eb18dn | (0x4ccef014a773d2cfn << 64n) | (0x2n << 128n);
let endo_g2 = 0xd91d232ec7e0b3d7n | (0x2n << 64n);
let endo_minus_b1 = 0x8211bbeb7d4f1128n | (0x6f4d8248eeb859fcn << 64n);
let endo_b2 = 0x89d3256894d213e3n;

const w = 30;

// Layout: we reuse the WAT scalar-glv memory module (generated with n=7 for lambda).
// The main field's n is 9 limbs (for the 254-bit base field). Since k1, k2 < 2^128
// and each limb is 30 bits, we use n_out = 5 limbs (150 bits) of output per half.
// But the WAT scalar-glv was generated with n=7 (210 bits capacity per half); to
// keep extractBitSlice's limb bounds consistent we write into n=7 limbs.
let { n: nBarrett, fieldSizeBytes, packedSizeBytes, readBigInt, getStablePointers, getPointer, resetPointers } = jsHelpers(lambda, w, {
  memory,
  toPackedBytes,
  fromPackedBytes,
  dataOffset,
});
// nBarrett = 7 limbs (matching the WAT-generated module).

let [scratchPtr, , bytesPtr, bytesPtr2] = getStablePointers(5);

// Effective scalar bit length: each decomposed half (k1, k2) fits in 128 bits.
// msm.js computes K = ceil((scalarBitlength + 1) / c); we set 128 here so that
// the per-partition loop only spans the 128 bits that actually hold data.
// (+1 is for the signed-NAF carry room the mitschabaude code adds itself.)
let bitLengthGlv = 128;

function mod(x, p) {
  const v = x % p;
  return v < 0n ? v + p : v;
}

/**
 * Decompose a 254-bit BN254 Fr scalar k into (k1, k2) with both < 2^128, such that
 *   k ≡ k1 - lambda*k2  (mod r)
 *
 * Port of split_into_endomorphism_scalars (small-modulus / 256-bit-shift branch) from
 * barretenberg/cpp/src/barretenberg/ecc/fields/field_declarations.hpp, verified against
 * the sage/python reference in fields/endomorphism_scalars.py.
 *
 * Algorithm:
 *   1. c1 = floor(endo_g2 * k / 2^256),  c2 = floor(endo_g1 * k / 2^256)
 *   2. t1 = (c2 * endo_b2 - c1 * endo_minus_b1) mod r   [= k2]
 *   3. if t1 > 128 bits: t1 += endo_minus_b1            [negative-k2 correction]
 *   4. t2 = (t1 * lambda + k) mod r                     [= k1]
 *   5. return (k1, k2) = (t2 & ((1<<128)-1), t1 & ((1<<128)-1))
 *
 * @param {bigint} k
 * @returns {{ k1: bigint, k2: bigint }}
 */
function splitScalarBigint(k) {
  const input = mod(k, r);
  const c1 = (endo_g2 * input) >> 256n;
  const c2 = (endo_g1 * input) >> 256n;
  const q1_lo = mod(c1 * endo_minus_b1, r);
  const q2_lo = mod(c2 * endo_b2, r);
  let t1 = mod(q2_lo - q1_lo, r);
  // Negative-k2 fix: in ~2^-64 of inputs, k2 would be naively negative; adding
  // |b1| shifts along lattice vector (a1, b1), making k2 positive.
  if (t1 >> 128n !== 0n) {
    t1 = mod(t1 + endo_minus_b1, r);
  }
  const t2 = mod(t1 * lambda + input, r);
  const k1 = t2 & ((1n << 128n) - 1n);
  const k2 = t1 & ((1n << 128n) - 1n);
  return { k1, k2 };
}

// Write a bigint in the n-limb, w-bit little-endian representation used by the
// WAT scalar-glv module (matching extractBitSlice's memory layout).
function writeLimbs(pointer, value, nLimbs) {
  const arr = new BigUint64Array(memory.buffer, pointer, nLimbs);
  const mask = (1n << BigInt(w)) - 1n;
  let v = value;
  for (let i = 0; i < nLimbs; i++) {
    arr[i] = v & mask;
    v >>= BigInt(w);
  }
}

/**
 * Write the decomposed (k1, k2) halves of `inputScalar` into wasm memory at `pointer`.
 * Layout produced (so msm.js's existing extractBitSlice calls work):
 *   pointer                     : k1 as n=7 limbs of w=30 bits, little-endian (k1 < 2^128)
 *   pointer + fieldSizeBytes    : k2 as n=7 limbs of w=30 bits, little-endian (k2 < 2^128)
 *
 * NOTE: the decomposition invariant is  k ≡ k1 - lambda*k2 (mod r).
 * The caller (msm.js) therefore uses -endo(P) (not +endo(P)) in place of the second
 * multiplicand: s0 * P + s1 * (-endo(P)) = k1*P - k2*endo(P) = k*P.
 *
 * @param {number} pointer
 * @param {Uint8Array} inputScalar  packed 32-byte little-endian scalar
 */
function writeBytesScalar(pointer, inputScalar) {
  // Parse 32 LE bytes into bigint.
  let k = 0n;
  const len = inputScalar.length;
  for (let i = len - 1; i >= 0; i--) {
    k = (k << 8n) | BigInt(inputScalar[i]);
  }
  const { k1, k2 } = splitScalarBigint(k);
  writeLimbs(pointer, k1, nBarrett);
  writeLimbs(pointer + fieldSizeBytes, k2, nBarrett);
}

/**
 * No-op: writeBytesScalar now performs the full GLV split, so by the time msm.js
 * calls this the decomposed (k1, k2) are already in place.
 *
 * Kept as an export for API compatibility with the BLS12-381 submission.
 * @param {number} _pointer
 */
function decompose(_pointer) {
  // Intentionally empty — see writeBytesScalar above.
}

function testDecomposeRandomScalar() {
  const [bytes] = randomScalars(1);
  const k = bigintFromBytes(bytes);
  const { k1, k2 } = splitScalarBigint(k);
  const recon = mod(k1 - k2 * lambda, r);
  return recon === mod(k, r) && k1 >> 128n === 0n && k2 >> 128n === 0n;
}

/**
 * High-level helper (kept for backward compat): decompose a packed scalar into two
 * packed 16-byte halves.
 * @param {Uint8Array} scalar
 * @returns {[Uint8Array, Uint8Array]}
 */
function decomposeScalar(scalar) {
  let k = 0n;
  for (let i = scalar.length - 1; i >= 0; i--) {
    k = (k << 8n) | BigInt(scalar[i]);
  }
  const { k1, k2 } = splitScalarBigint(k);
  const toBytes = (v) => {
    const out = new Uint8Array(16);
    for (let i = 0; i < 16; i++) {
      out[i] = Number(v & 0xffn);
      v >>= 8n;
    }
    return out;
  };
  return [toBytes(k1), toBytes(k2)];
}

/**
 * Read `packedSizeBytes` bytes starting at `pointer`, into a packed byte array.
 */
function readBytesScalar(bytesPtrIn, pointer) {
  toPackedBytes(bytesPtrIn, pointer);
  return new Uint8Array(memory.buffer, bytesPtrIn, packedSizeBytes);
}
