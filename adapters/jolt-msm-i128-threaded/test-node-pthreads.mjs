// Self-test for jolt-msm-i128-threaded running under Node worker_threads.
//
// Vector generation:
//   - Points: first 1024 points from harness/public/vectors/bn254-2p10.bin
//     (which is laid out as 1024 * 64 points-bytes followed by 1024 * 32
//     scalar-bytes; we only reuse the points section).
//   - Scalars: 1024 deterministic i128 values produced by xorshift64 seeded
//     with 0x1234. We cap magnitudes at u32::MAX to stay well within the
//     fork's debug_assert!(abs(s) <= u64::MAX) precondition. Sign is pulled
//     from an independent stream bit.
//   - Vectors are cached at vectors-2p10.bin:
//        [ 1024 * 64 points || 1024 * 16 i128-scalars ]
//     so the file is self-contained.
//
// Correctness cross-check:
//   Loads adapters/arkworks/pkg/ (single-threaded, 254-bit Fr scalars) and
//   computes the same MSM by converting each i128 -> Fr (non-neg -> just the
//   value; neg -> r + value, i.e. reduce two's-complement into the scalar field).
//   Asserts byte-equality vs the jolt-msm-i128-threaded result.
//
// Timing: 1 warmup + 3 trials of msm_i128 on the 2^10 vector; reports median ms.

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '..', '..');
const POINTS_SRC = resolve(REPO_ROOT, 'harness', 'public', 'vectors', 'bn254-2p10.bin');
const CACHE_FILE = resolve(__dirname, 'vectors-2p10.bin');
const SIZE = 1024;
const THREADS = 4;
const TRIALS = 3;

// BN254 scalar field order.
//   r = 21888242871839275222246405745257275088548364400416034343698204186575808495617
const R_HEX = '30644e72e131a029b85045b68181585d2833e84879b9709143e1f593f0000001';
const R_BYTES_BE = Buffer.from(R_HEX, 'hex');
const R = BigInt('0x' + R_HEX);

function hex(u8, n = 8) {
  return Array.from(u8.slice(0, n), (b) => b.toString(16).padStart(2, '0')).join('');
}
function bytesEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
function median(xs) {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

// Deterministic xorshift64 (state != 0). 64-bit state, returns 64-bit BigInt.
function makeXorshift64(seed) {
  let s = BigInt(seed) & 0xffffffffffffffffn;
  if (s === 0n) s = 1n;
  return () => {
    s ^= (s << 13n) & 0xffffffffffffffffn;
    s ^= (s >> 7n) & 0xffffffffffffffffn;
    s ^= (s << 17n) & 0xffffffffffffffffn;
    s &= 0xffffffffffffffffn;
    return s;
  };
}

/**
 * Build the signed-i128 scalar vector. Magnitudes are capped at 2^32 - 1 so
 * the result fits comfortably inside the fork's `msm_i128` u64-magnitude
 * precondition (`debug_assert!(abs(s) <= u64::MAX)`), while still exercising
 * the i128 container and sign-partitioning code path.
 */
function generateI128Scalars(count, seed) {
  const rng = makeXorshift64(seed);
  const out = Buffer.alloc(count * 16);
  for (let i = 0; i < count; i++) {
    const r = rng();
    // 32 bits of magnitude, 1 bit of sign from an unrelated position.
    const mag = r & 0xffffffffn; // in [0, 2^32)
    const sign = (r >> 63n) & 1n;
    let v = sign ? -mag : mag;
    // Write as 16 little-endian bytes (two's complement). For i128 we
    // sign-extend manually.
    const lo = v & 0xffffffffffffffffn;
    const hi = v < 0n ? 0xffffffffffffffffn : 0n;
    out.writeBigUInt64LE(lo & 0xffffffffffffffffn, i * 16);
    out.writeBigUInt64LE(hi & 0xffffffffffffffffn, i * 16 + 8);
  }
  return new Uint8Array(out.buffer, out.byteOffset, out.byteLength);
}

function i128FromLeBytes(bytes) {
  // bytes is a 16-byte Uint8Array / Buffer slice in two's complement LE.
  let lo = 0n;
  for (let i = 0; i < 8; i++) lo |= BigInt(bytes[i]) << BigInt(i * 8);
  let hi = 0n;
  for (let i = 0; i < 8; i++) hi |= BigInt(bytes[8 + i]) << BigInt(i * 8);
  const unsigned = (hi << 64n) | lo;
  // Convert unsigned-128 -> signed-128
  return unsigned >= (1n << 127n) ? unsigned - (1n << 128n) : unsigned;
}

function frBytesLEFromI128(v) {
  // Reduce `v` (in [-(r-1), r-1] trivially, since |v| < 2^63) into Fr.
  let reduced = v < 0n ? ((v % R) + R) % R : v % R;
  const out = Buffer.alloc(32);
  for (let i = 0; i < 32; i++) {
    out[i] = Number(reduced & 0xffn);
    reduced >>= 8n;
  }
  return new Uint8Array(out.buffer, out.byteOffset, out.byteLength);
}

async function loadOrBuildVectors() {
  try {
    const cached = new Uint8Array(await readFile(CACHE_FILE));
    const expected = SIZE * 64 + SIZE * 16;
    if (cached.byteLength === expected) {
      return {
        points: cached.subarray(0, SIZE * 64),
        scalars: cached.subarray(SIZE * 64),
      };
    }
    // fall through to rebuild
  } catch (_) {
    /* no cache — build */
  }

  const src = new Uint8Array(await readFile(POINTS_SRC));
  // Source file layout is 1024*64 points followed by 1024*32 Fr scalars.
  const pointsExpected = SIZE * 64;
  if (src.byteLength < pointsExpected) {
    throw new Error(
      `source ${POINTS_SRC} is ${src.byteLength} bytes; need >= ${pointsExpected}`,
    );
  }
  const points = src.subarray(0, pointsExpected);

  const scalars = generateI128Scalars(SIZE, 0x1234n);

  const blob = Buffer.concat([Buffer.from(points), Buffer.from(scalars)]);
  await writeFile(CACHE_FILE, blob);
  console.log(`[vectors] wrote ${CACHE_FILE} (${blob.byteLength} bytes)`);
  return { points, scalars };
}

async function loadJolt() {
  const pkgUrl = new URL('./pkg/jolt_msm_i128_threaded.js', import.meta.url);
  const wasmUrl = new URL('./pkg/jolt_msm_i128_threaded_bg.wasm', import.meta.url);
  const pkg = await import(pkgUrl.href);
  const wasmBytes = await readFile(fileURLToPath(wasmUrl));
  await pkg.default({ module_or_path: wasmBytes });
  await pkg.initThreadPool(THREADS);
  return pkg;
}

async function loadArkworks() {
  const pkgUrl = new URL('../arkworks/pkg/arkworks_msm.js', import.meta.url);
  const wasmUrl = new URL('../arkworks/pkg/arkworks_msm_bg.wasm', import.meta.url);
  const pkg = await import(pkgUrl.href);
  const wasmBytes = await readFile(fileURLToPath(wasmUrl));
  await pkg.default({ module_or_path: wasmBytes });
  return pkg;
}

function buildFrScalars(i128Scalars) {
  // i128Scalars: Uint8Array of length SIZE*16. Convert each to 32 LE bytes.
  const out = new Uint8Array(SIZE * 32);
  for (let i = 0; i < SIZE; i++) {
    const v = i128FromLeBytes(i128Scalars.subarray(i * 16, (i + 1) * 16));
    out.set(frBytesLEFromI128(v), i * 32);
  }
  return out;
}

async function main() {
  const { points, scalars } = await loadOrBuildVectors();
  console.log(`[self-test] points+scalars loaded (size=${SIZE})`);
  console.log(`[self-test] threads=${THREADS} trials=${TRIALS}`);

  // Reference: full-Fr MSM via single-threaded arkworks.
  const ark = await loadArkworks();
  const frScalars = buildFrScalars(scalars);
  const t0ref = performance.now();
  const refOut = ark.msm(points, frScalars, SIZE);
  const refMs = performance.now() - t0ref;
  console.log(`[reference] arkworks VariableBaseMSM (full Fr)`);
  console.log(`[reference] output[0..8]=${hex(refOut)} elapsed=${refMs.toFixed(2)}ms`);

  // Under test: jolt msm_i128 threaded.
  const jolt = await loadJolt();

  // Warmup (also captures any one-time table build inside the kernel).
  const warmOut = jolt.msm_i128(points, scalars, SIZE);

  const times = [];
  let out;
  for (let i = 0; i < TRIALS; i++) {
    const t0 = performance.now();
    out = jolt.msm_i128(points, scalars, SIZE);
    times.push(performance.now() - t0);
  }

  console.log(`[threaded ] output[0..8]=${hex(out)}`);
  console.log(
    `[threaded ] warmup=${hex(warmOut)} trials(ms)=${times.map((t) => t.toFixed(2)).join(', ')} median=${median(times).toFixed(2)}ms`,
  );

  if (!bytesEqual(refOut, out)) {
    console.error('[FAIL] jolt msm_i128 output does not match arkworks full-Fr reference');
    console.error(`  ref: ${hex(refOut, 64)}`);
    console.error(`  jol: ${hex(out, 64)}`);
    process.exitCode = 1;
    return;
  }
  console.log('[OK] jolt msm_i128 byte-matches arkworks full-Fr MSM');

  // Clean exit: rayon pool workers keep the event loop alive.
  process.exit(process.exitCode ?? 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
