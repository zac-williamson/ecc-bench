// Self-test for the threaded arkworks adapter running under Node worker_threads.
//
// - Loads adapters/arkworks-threaded/pkg/ (threaded build) and
//   adapters/arkworks/pkg/ (single-threaded build).
// - Runs MSM at 2^10 with the canonical vectors file; cross-checks output.
// - Reports timing (median of 3 trials, 4 threads) for the threaded build.

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '..', '..');
const VECTORS = resolve(REPO_ROOT, 'harness', 'public', 'vectors', 'bn254-2p10.bin');
const SIZE = 1024;
const THREADS = 4;
const TRIALS = 3;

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

async function loadVectors() {
  const buf = new Uint8Array(await readFile(VECTORS));
  const expected = SIZE * 64 + SIZE * 32;
  if (buf.byteLength !== expected) {
    throw new Error(`vectors file size ${buf.byteLength} != expected ${expected}`);
  }
  return {
    points: buf.subarray(0, SIZE * 64),
    scalars: buf.subarray(SIZE * 64),
  };
}

async function runSingleThreaded(points, scalars) {
  const pkgUrl = new URL('../arkworks/pkg/arkworks_msm.js', import.meta.url);
  const pkg = await import(pkgUrl.href);
  // Single-threaded pkg init: default() accepts a URL to the .wasm.
  const wasmUrl = new URL('../arkworks/pkg/arkworks_msm_bg.wasm', import.meta.url);
  const wasmBytes = await readFile(fileURLToPath(wasmUrl));
  await pkg.default({ module_or_path: wasmBytes });
  return pkg.msm(points, scalars, SIZE);
}

async function runThreaded(points, scalars) {
  const pkgUrl = new URL('./pkg/arkworks_msm_threaded.js', import.meta.url);
  const pkg = await import(pkgUrl.href);
  const wasmUrl = new URL('./pkg/arkworks_msm_threaded_bg.wasm', import.meta.url);
  const wasmBytes = await readFile(fileURLToPath(wasmUrl));
  await pkg.default({ module_or_path: wasmBytes });
  await pkg.initThreadPool(THREADS);

  // Warm-up.
  pkg.msm(points, scalars, SIZE);

  const times = [];
  let out;
  for (let i = 0; i < TRIALS; i++) {
    const t0 = performance.now();
    out = pkg.msm(points, scalars, SIZE);
    times.push(performance.now() - t0);
  }
  return { out, times };
}

async function main() {
  const { points, scalars } = await loadVectors();

  console.log(`[self-test] vectors: ${VECTORS} (size=${SIZE})`);
  console.log(`[self-test] threads=${THREADS} trials=${TRIALS}`);

  const stOut = await runSingleThreaded(points, scalars);
  console.log(`[single-threaded] output[0..8]=${hex(stOut)}`);

  const { out: mtOut, times } = await runThreaded(points, scalars);
  console.log(`[threaded]        output[0..8]=${hex(mtOut)}`);
  console.log(
    `[threaded]        trials(ms)=${times.map((t) => t.toFixed(2)).join(', ')} median=${median(times).toFixed(2)}ms`,
  );

  if (!bytesEqual(stOut, mtOut)) {
    console.error('[FAIL] threaded output does not match single-threaded output');
    console.error(`  st:  ${hex(stOut, 64)}`);
    console.error(`  mt:  ${hex(mtOut, 64)}`);
    process.exitCode = 1;
    return;
  }
  console.log('[OK] threaded output byte-matches single-threaded output');

  // Clean exit: once rayon pool workers are spawned they keep the event loop
  // alive. Force exit after success.
  process.exit(process.exitCode ?? 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
