// Self-test for the BN254-retargeted mitschabaude MSM port.
//
// Covers three blockers from BN254-PORT-PROGRESS.md:
//   (1) inverse: inverse(x)*x == 1 for 100 random Fp elements
//   (2) GLV:     k == k1 - k2*lambda (mod r) and |k1|,|k2| < 2^129 for 100 random Fr
//   (3) MSM end-to-end against arkworks reference on bn254-2p10.bin (1024 points)
//
// Run from repo root:  node vendor/mitschabaude-msm/test-bn254-port.mjs

import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  constants,
  inverse,
  multiply,
  reduce,
  readBigInt,
  writeBigint,
  getPointer,
  getPointers,
  fromMontgomery,
  toMontgomery,
} from "./submission/src/finite-field.js";
import { decomposeScalar } from "./submission/src/scalar-glv.js";
import { msmAffine } from "./submission/src/msm.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..", "..");

// --------------------- constants & helpers ---------------------

const P_FQ = 0x30644e72e131a029b85045b68181585d97816a916871ca8d3c208c16d87cfd47n; // BN254 Fp
const R_FR = 0x30644e72e131a029b85045b68181585d2833e84879b9709143e1f593f0000001n; // BN254 Fr
const LAMBDA = 0xb3c4d79d41a917585bfc41088d8daaa78b17ea66b99c90ddn;
const K_BITS = 270;
const R_MONT = (1n << BigInt(K_BITS)) % P_FQ;

function mod(x, p) { const r = x % p; return r < 0n ? r + p : r; }

function modInv(a, p) {
  if (a === 0n) throw Error("cannot invert 0");
  let [g0, g1] = [p, a];
  let [s0, s1] = [0n, 1n];
  while (g1 !== 0n) {
    const q = g0 / g1;
    [g0, g1] = [g1, g0 - q * g1];
    [s0, s1] = [s1, s0 - q * s1];
  }
  return mod(s0, p);
}

function bytesToBigintLE(bytes, off = 0, len = bytes.length - off) {
  let x = 0n;
  for (let i = len - 1; i >= 0; i--) x = (x << 8n) | BigInt(bytes[off + i]);
  return x;
}
function bigintToLE32(x) {
  const out = new Uint8Array(32);
  let v = mod(x, 1n << 256n);
  for (let i = 0; i < 32; i++) { out[i] = Number(v & 0xffn); v >>= 8n; }
  return out;
}

function randomBigint(bits) {
  let x = 0n;
  const nBytes = Math.ceil(bits / 8);
  for (let i = 0; i < nBytes; i++) x = (x << 8n) | BigInt(Math.floor(Math.random() * 256));
  x = x & ((1n << BigInt(bits)) - 1n);
  return x;
}

function randomFp() {
  while (true) {
    const x = randomBigint(256);
    if (x > 0n && x < P_FQ) return x;
  }
}
function randomFr() {
  while (true) {
    const x = randomBigint(256);
    if (x > 0n && x < R_FR) return x;
  }
}

// --------------------- Test 1: inverse ---------------------
function testInverse() {
  console.log("\n=== Test 1: inverse ===");
  const scratch = getPointers(10);
  const r = getPointer();
  const aM = getPointer();
  const prod = getPointer();

  let pass = 0, fail = 0;
  for (let i = 0; i < 100; i++) {
    const a = randomFp();
    const aMont = mod(a * R_MONT, P_FQ);
    writeBigint(aM, aMont);
    inverse(scratch[0], r, aM);
    const got = readBigInt(r);
    const expected = mod(modInv(a, P_FQ) * R_MONT, P_FQ);
    if (got === expected) {
      // double-check: inverse(a_mont) * a_mont in Montgomery = R mod p
      writeBigint(aM, aMont);
      multiply(prod, r, aM);
      reduce(prod);
      const prodVal = readBigInt(prod);
      if (prodVal === R_MONT) pass++; else fail++;
    } else fail++;
  }
  if (fail === 0) console.log(`  PASS  (${pass}/100 inversions correct)`);
  else console.log(`  FAIL  (${fail}/100 failures)`);
  return fail === 0;
}

// --------------------- Test 2: GLV ---------------------
function testGlv() {
  console.log("\n=== Test 2: GLV decomposition ===");
  let pass = 0, fail = 0;
  const samples = [];
  for (let i = 0; i < 100; i++) {
    const k = randomFr();
    const s = bigintToLE32(k);
    const [k1Bytes, k2Bytes] = decomposeScalar(s);
    const k1 = bytesToBigintLE(k1Bytes);
    const k2 = bytesToBigintLE(k2Bytes);
    const recon = mod(k1 - k2 * LAMBDA, R_FR);
    const bitOk = (k1 >> 129n) === 0n && (k2 >> 129n) === 0n;
    if (recon === mod(k, R_FR) && bitOk) pass++;
    else fail++;
    if (samples.length < 3) samples.push({ k, k1, k2 });
  }
  // Edge cases
  const edgeCases = [1n, 42n, LAMBDA, R_FR - 1n, LAMBDA * LAMBDA % R_FR];
  for (const k of edgeCases) {
    const [k1Bytes, k2Bytes] = decomposeScalar(bigintToLE32(k));
    const k1 = bytesToBigintLE(k1Bytes), k2 = bytesToBigintLE(k2Bytes);
    const recon = mod(k1 - k2 * LAMBDA, R_FR);
    if (recon !== mod(k, R_FR)) { fail++; console.log(`  edge-case fail for k=${k.toString(16)}`); }
    else pass++;
  }
  console.log("  sample decompositions:");
  for (const { k, k1, k2 } of samples) {
    console.log(`    k=${k.toString(16).slice(0, 20)}...  k1=${k1.toString(16)} (${k1.toString(2).length}b)  k2=${k2.toString(16)} (${k2.toString(2).length}b)`);
  }
  if (fail === 0) console.log(`  PASS  (${pass}/${100 + edgeCases.length} decompositions correct)`);
  else console.log(`  FAIL  (${fail} failures)`);
  return fail === 0;
}

// --------------------- BN254 pure-bigint reference MSM ---------------------
// Used when arkworks is unavailable.
function bn254ReferenceMsm(pointsBytes, scalarsBytes, N) {
  // Jacobian coords; point-at-infinity = {x:0, y:1, z:0}
  function jDouble({ x, y, z }) {
    if (z === 0n) return { x: 0n, y: 1n, z: 0n };
    const A = mod(x * x, P_FQ);
    const B = mod(y * y, P_FQ);
    const C = mod(B * B, P_FQ);
    const S = mod(2n * (mod((x + B) * (x + B), P_FQ) - A - C), P_FQ);
    const M = mod(3n * A, P_FQ);
    const X3 = mod(M * M - 2n * S, P_FQ);
    const Y3 = mod(M * (S - X3) - 8n * C, P_FQ);
    const Z3 = mod(2n * y * z, P_FQ);
    return { x: X3, y: Y3, z: Z3 };
  }
  function jAddMixed(J, a) {
    if (J.z === 0n) return { x: a.x, y: a.y, z: 1n };
    const Z1Z1 = mod(J.z * J.z, P_FQ);
    const U2 = mod(a.x * Z1Z1, P_FQ);
    const S2 = mod(a.y * J.z * Z1Z1, P_FQ);
    if (J.x === U2) {
      if (J.y === S2) return jDouble(J);
      return { x: 0n, y: 1n, z: 0n };
    }
    const H = mod(U2 - J.x, P_FQ);
    const HH = mod(H * H, P_FQ);
    const I = mod(4n * HH, P_FQ);
    const Jv = mod(H * I, P_FQ);
    const rr = mod(2n * (S2 - J.y), P_FQ);
    const V = mod(J.x * I, P_FQ);
    const X3 = mod(rr * rr - Jv - 2n * V, P_FQ);
    const Y3 = mod(rr * (V - X3) - 2n * J.y * Jv, P_FQ);
    const Z3 = mod(mod(J.z + H, P_FQ) ** 2n - Z1Z1 - HH, P_FQ);
    return { x: X3, y: Y3, z: Z3 };
  }
  function jAdd(J, K) {
    if (J.z === 0n) return K;
    if (K.z === 0n) return J;
    const Z1Z1 = mod(J.z * J.z, P_FQ);
    const Z2Z2 = mod(K.z * K.z, P_FQ);
    const U1 = mod(J.x * Z2Z2, P_FQ);
    const U2 = mod(K.x * Z1Z1, P_FQ);
    const S1 = mod(J.y * K.z * Z2Z2, P_FQ);
    const S2 = mod(K.y * J.z * Z1Z1, P_FQ);
    if (U1 === U2) {
      if (S1 === S2) return jDouble(J);
      return { x: 0n, y: 1n, z: 0n };
    }
    const H = mod(U2 - U1, P_FQ);
    const II = mod(4n * H * H, P_FQ);
    const Jv = mod(H * II, P_FQ);
    const rr = mod(2n * (S2 - S1), P_FQ);
    const V = mod(U1 * II, P_FQ);
    const X3 = mod(rr * rr - Jv - 2n * V, P_FQ);
    const Y3 = mod(rr * (V - X3) - 2n * S1 * Jv, P_FQ);
    const Z3 = mod((mod(J.z + K.z, P_FQ) ** 2n - Z1Z1 - Z2Z2) * H, P_FQ);
    return { x: X3, y: Y3, z: Z3 };
  }
  function scalarMul(a, k) {
    let Q = { x: 0n, y: 1n, z: 0n };
    let base = { x: a.x, y: a.y, z: 1n };
    let s = k;
    while (s > 0n) {
      if (s & 1n) Q = jAdd(Q, base);
      base = jDouble(base);
      s >>= 1n;
    }
    return Q;
  }

  let acc = { x: 0n, y: 1n, z: 0n };
  for (let i = 0; i < N; i++) {
    const x = bytesToBigintLE(pointsBytes, i * 64, 32);
    const y = bytesToBigintLE(pointsBytes, i * 64 + 32, 32);
    const s = bytesToBigintLE(scalarsBytes, i * 32, 32);
    if (s === 0n) continue;
    const P = { x, y };
    const kP = scalarMul(P, s);
    acc = jAdd(acc, kP);
  }
  if (acc.z === 0n) return { x: 0n, y: 0n, inf: true };
  const zinv = modInv(acc.z, P_FQ);
  const zinv2 = mod(zinv * zinv, P_FQ);
  const zinv3 = mod(zinv2 * zinv, P_FQ);
  return { x: mod(acc.x * zinv2, P_FQ), y: mod(acc.y * zinv3, P_FQ), inf: false };
}

// --------------------- Test 3: end-to-end MSM ---------------------
async function testMsm() {
  console.log("\n=== Test 3: end-to-end MSM (bn254-2p10.bin, N=1024) ===");
  const binPath = path.join(REPO_ROOT, "harness", "public", "vectors", "bn254-2p10.bin");
  const buf = new Uint8Array(await readFile(binPath));
  const N = 1024;
  const expected = N * 64 + N * 32;
  if (buf.length !== expected) throw Error(`bad vector file: got ${buf.length}, expected ${expected}`);
  const pointsBytes = buf.subarray(0, N * 64);
  const scalarsBytes = buf.subarray(N * 64);

  // Build inputPoints in the [xBytes, yBytes, isInfinity] form msmAffine expects.
  const inputPoints = new Array(N);
  const inputScalars = new Array(N);
  for (let i = 0; i < N; i++) {
    inputPoints[i] = [
      pointsBytes.slice(i * 64, i * 64 + 32),
      pointsBytes.slice(i * 64 + 32, i * 64 + 64),
      false,
    ];
    inputScalars[i] = scalarsBytes.slice(i * 32, i * 32 + 32);
  }

  // Timing: 1 warmup + 3 trials, take median.
  msmAffine(inputScalars, inputPoints);
  const times = [];
  let lastResult;
  for (let t = 0; t < 3; t++) {
    const t0 = performance.now();
    const res = msmAffine(inputScalars, inputPoints);
    const dt = performance.now() - t0;
    times.push(dt);
    lastResult = res.result || res; // msmAffine returns { result, statistics }
  }
  times.sort((a, b) => a - b);
  const median = times[1];
  console.log(`  mitschabaude MSM timings (ms): ${times.map(t => t.toFixed(2)).join(", ")}  (median ${median.toFixed(2)})`);

  const [xBytes, yBytes, isInf] = lastResult;
  const gotX = bytesToBigintLE(xBytes);
  const gotY = bytesToBigintLE(yBytes);

  // Reference: try arkworks first, fall back to bigint.
  let ref;
  try {
    const arkworksInit = await import(path.join(REPO_ROOT, "adapters", "arkworks", "pkg", "arkworks_msm.js"));
    const wasmBytes = await readFile(path.join(REPO_ROOT, "adapters", "arkworks", "pkg", "arkworks_msm_bg.wasm"));
    await arkworksInit.default(wasmBytes);
    const out = arkworksInit.msm(pointsBytes, scalarsBytes, N);
    ref = {
      x: bytesToBigintLE(out, 0, 32),
      y: bytesToBigintLE(out, 32, 32),
      inf: (out[0] === 0 && out[1] === 0 && out.slice(0, 32).every((b) => b === 0)),
    };
    console.log(`  reference = arkworks`);
  } catch (e) {
    console.log(`  arkworks unavailable (${e.message.slice(0, 60)}...); using pure-bigint reference`);
    ref = bn254ReferenceMsm(pointsBytes, scalarsBytes, N);
  }

  console.log(`  mitschabaude  x=${gotX.toString(16).slice(0, 32)}...  y=${gotY.toString(16).slice(0, 32)}...  inf=${isInf}`);
  console.log(`  reference     x=${ref.x.toString(16).slice(0, 32)}...  y=${ref.y.toString(16).slice(0, 32)}...  inf=${ref.inf}`);

  const match = (ref.inf && isInf) || (gotX === ref.x && gotY === ref.y);
  if (match) console.log(`  PASS  (byte-for-byte match)`);
  else console.log(`  FAIL  (result mismatch)`);
  return { ok: match, medianMs: median };
}

// --------------------- main ---------------------
async function main() {
  const inv = testInverse();
  const glv = testGlv();
  const msm = await testMsm();
  console.log("\n=== summary ===");
  console.log(`  inverse:          ${inv ? "PASS" : "FAIL"}`);
  console.log(`  GLV decomposition:${glv ? " PASS" : " FAIL"}`);
  console.log(`  end-to-end MSM:   ${msm.ok ? "PASS" : "FAIL"}`);
  console.log(`  2^10 MSM median:  ${msm.medianMs.toFixed(2)} ms`);
  if (!(inv && glv && msm.ok)) process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(1); });
