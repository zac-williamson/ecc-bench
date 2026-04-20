import { bigintFromBytes, bigintToBits, randomBytes } from "./util.js";

export {
  mod,
  p,
  beta,
  scalar,
  modExp,
  modInverse,
  randomScalar,
  randomScalars,
  randomBaseField,
  randomBaseFieldx2,
  randomBaseFieldx4,
};

// BN254 constants (retargeted from BLS12-381).
// p (base field): 21888242871839275222246405745257275088696311157297823662689037894645226208583
let p =
  0x30644e72e131a029b85045b68181585d97816a916871ca8d3c208c16d87cfd47n;
// beta: a cube root of unity in Fp; matches the lambda chosen below
// beta = 2203960485148121921418603742825762020974279258880205651966 (the "small" cube root)
// This beta is chosen so that beta * lambda1 pair satisfies [lambda1] (x,y) = (beta*x, y).
let beta =
  0x59e26bcea0d48bacd4f263f1acdb5c4f5763473177fffffen;

// BN254 Fr parameters: r = 21888242871839275222246405745257275088548364400416034343698204186575808495617
// Note: BN254 uses BN parameter u = 4965661367192848881 (unlike BLS12-381's z).
// The GLV decomposition structure below (minusZ / (-z)^2 - 1) is BLS12-381 specific.
// For BN254, lambda is the 192-bit cube root of unity in Fr (lambda1 paired with beta above):
// lambda = 4407920970296243842393367215006156084916469457145843978461
let scalar = {
  p: 0x30644e72e131a029b85045b68181585d2833e84879b9709143e1f593f0000001n,
  minusZ: 0xd201000000010000n, // TODO: BN254 does NOT have the BLS structure -z^2-1 = lambda; keep as placeholder
  bits: 254,
  asBits: {
    minusZ: bigintToBits(0xd201000000010000n),
  },
};

/**
 *
 * @param {bigint} x
 * @param {bigint} p
 * @returns {bigint}
 */
function mod(x, p) {
  x = x % p;
  return x < 0n ? x + p : x;
}

function modExp(a, n, { p }) {
  a = mod(a, p);
  // this assumes that p is prime, so that a^(p-1) % p = 1
  n = mod(n, p - 1n);
  let x = 1n;
  for (; n > 0n; n >>= 1n) {
    if (n & 1n) x = mod(x * a, p);
    a = mod(a * a, p);
  }
  return x;
}

// inverting with EGCD, 1/a in Z_p
/**
 *
 * @param {bigint} a
 * @param {bigint} p
 * @returns 1/a (mod p)
 */
function modInverse(a, p) {
  if (a === 0n) throw Error("cannot invert 0");
  a = mod(a, p);
  let b = p;
  let x = 0n;
  let y = 1n;
  let u = 1n;
  let v = 0n;
  while (a !== 0n) {
    let q = b / a;
    let r = mod(b, a);
    let m = x - u * q;
    let n = y - v * q;
    b = a;
    a = r;
    x = u;
    y = v;
    u = m;
    v = n;
  }
  if (b !== 1n) throw Error("inverting failed (no inverse)");
  return mod(x, p);
}

/**
 *
 * @param {number} n
 */
function randomScalars(n) {
  let N = n * 32 * 2;
  let bytes = randomBytes(N);
  /**
   * @type {Uint8Array[]}
   */
  let scalars = Array(n);
  for (let i = 0, j = 0; i < n; i++) {
    while (true) {
      if (j + 32 > N) {
        bytes = randomBytes(N);
        j = 0;
      }
      let bytes_ = bytes.slice(j, j + 32);
      bytes_[31] &= 0x7f;
      j += 32;
      let x = bigintFromBytes(bytes_);
      if (x < scalar.p) {
        scalars[i] = bytes_;
        break;
      }
    }
  }
  return scalars;
}

/**
 * @returns {bigint}
 */
function randomScalar() {
  while (true) {
    let bytes = randomBytes(32);
    bytes[31] &= 0x7f;
    let x = bigintFromBytes(bytes);
    if (x < scalar.p) return x;
  }
}

/**
 * @returns {bigint}
 */
function randomBaseField() {
  while (true) {
    let bytes = randomBytes(48);
    bytes[47] &= 0x1f;
    let x = bigintFromBytes(bytes);
    if (x < p) return x;
  }
}

/**
 * @returns {bigint}
 */
function randomBaseFieldx2() {
  while (true) {
    let bytes = randomBytes(48);
    bytes[47] &= 0x3f;
    let x = bigintFromBytes(bytes);
    if (x < 2n * p) return x;
  }
}

/**
 * @returns {bigint}
 */
function randomBaseFieldx4() {
  while (true) {
    let bytes = randomBytes(48);
    bytes[47] &= 0x7f;
    let x = bigintFromBytes(bytes);
    if (x < 4n * p) return x;
  }
}
