// Self-test for the multi-threaded Constantine WASM MSM adapter, running in Node.
//
// Loads ctt_bn254_msm_threaded.mjs (emscripten pthreaded build), feeds it the
// 2^10 BN254 G1 MSM vector, and cross-checks the output against the
// single-threaded reference adapter at ../constantine/ctt_bn254_msm.mjs.
//
// Usage:
//   node adapters/constantine-threaded/test-node-pthreads.mjs
//
// Requires a Node build with worker_threads + SharedArrayBuffer (default on
// Node >= 16; confirmed on Node 24).

import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";

const HERE = dirname(fileURLToPath(import.meta.url));
const VECTOR_FILE = resolve(HERE, "..", "..", "harness", "public", "vectors", "bn254-2p10.bin");

const POINT_BYTES = 64; // [x_le || y_le], standard (non-Mont) form
const SCALAR_BYTES = 32; // LE

function toHex(u8) {
  return Array.from(u8, (b) => b.toString(16).padStart(2, "0")).join("");
}

// Parse the canonical benchmark vector file: points (N*64) then scalars (N*32).
function parseVector(path) {
  const buf = new Uint8Array(readFileSync(path));
  const stride = POINT_BYTES + SCALAR_BYTES;
  if (buf.byteLength % stride !== 0) {
    throw new Error(
      `vector file size ${buf.byteLength} not a multiple of ${stride}; ` +
        `expected a run of (64-byte point + 32-byte scalar) pairs`
    );
  }
  const N = buf.byteLength / stride;
  // File layout for bn254-*.bin in this repo: [all points][all scalars]
  // rather than interleaved. Detect by checking whether a split form
  // matches: points occupy the first N*64 bytes and scalars the remaining N*32.
  const splitPoints = N * POINT_BYTES;
  const splitScalars = N * SCALAR_BYTES;
  if (splitPoints + splitScalars === buf.byteLength) {
    return {
      n: N,
      points: buf.subarray(0, splitPoints),
      scalars: buf.subarray(splitPoints),
    };
  }
  throw new Error("unexpected vector layout");
}

async function runMsm(module, points, scalars, n, numThreads) {
  const HEAPU8 = module.HEAPU8;
  const pointsPtr = module._malloc(points.byteLength);
  const scalarsPtr = module._malloc(scalars.byteLength);
  const outPtr = module._malloc(64);
  try {
    HEAPU8.set(points, pointsPtr);
    HEAPU8.set(scalars, scalarsPtr);
    // ctt_msm_bn254_g1(out, points, scalars, n, numThreads) -> int
    // Single-threaded build has 4 args (out, points, scalars, n) - detect by arity.
    const fn = module._ctt_msm_bn254_g1;
    const t0 = performance.now();
    let rc;
    if (fn.length >= 5) {
      rc = fn(outPtr, pointsPtr, scalarsPtr, n, numThreads);
    } else {
      rc = fn(outPtr, pointsPtr, scalarsPtr, n);
    }
    const t1 = performance.now();
    if (rc !== 0) throw new Error(`ctt_msm_bn254_g1 rc=${rc}`);
    const out = HEAPU8.slice(outPtr, outPtr + 64);
    return { out, ms: t1 - t0 };
  } finally {
    module._free(pointsPtr);
    module._free(scalarsPtr);
    module._free(outPtr);
  }
}

async function main() {
  const { n, points, scalars } = parseVector(VECTOR_FILE);
  console.log(`loaded vector: n=${n} points=${points.byteLength}B scalars=${scalars.byteLength}B`);

  // ---- Threaded build ----------------------------------------------------
  const threadedFactory = (
    await import(resolve(HERE, "ctt_bn254_msm_threaded.mjs"))
  ).default;
  const threaded = await threadedFactory({});
  // Nim RTL initializer (sets up thread-local state for the main thread).
  threaded._ctt_init_NimMain?.();

  // Warm-up (threadpool spin-up amortization).
  const NUM_THREADS = 4;
  await runMsm(threaded, points, scalars, n, NUM_THREADS);

  const trials = [];
  for (let i = 0; i < 3; i++) {
    const { out, ms } = await runMsm(threaded, points, scalars, n, NUM_THREADS);
    trials.push({ out, ms });
  }
  trials.sort((a, b) => a.ms - b.ms);
  const medianThreaded = trials[1];
  console.log(
    `threaded  MSM 2^10 @ ${NUM_THREADS} threads: trials(ms)=[${trials
      .map((t) => t.ms.toFixed(2))
      .join(", ")}] median=${medianThreaded.ms.toFixed(2)}ms`
  );
  console.log(`threaded  out[0..8]  = ${toHex(medianThreaded.out.slice(0, 8))}`);

  // ---- Single-threaded cross-check --------------------------------------
  // The single-threaded adapter was built with ENVIRONMENT=web,worker (no
  // node). We side-step the missing `fetch` in Node by pre-loading the wasm
  // bytes and handing them to Emscripten via Module["wasmBinary"].
  const singleWasmPath = resolve(
    HERE,
    "..",
    "constantine",
    "ctt_bn254_msm.wasm"
  );
  const singleWasmBytes = new Uint8Array(readFileSync(singleWasmPath));
  const singleFactory = (
    await import(resolve(HERE, "..", "constantine", "ctt_bn254_msm.mjs"))
  ).default;
  const single = await singleFactory({
    wasmBinary: singleWasmBytes,
    locateFile: (path) =>
      path.endsWith(".wasm") ? singleWasmPath : path,
  });
  single._ctt_init_NimMain?.();

  const { out: outSingle, ms: msSingle } = await runMsm(single, points, scalars, n, 1);
  console.log(`single    MSM 2^10                       : ${msSingle.toFixed(2)}ms`);
  console.log(`single    out[0..8]  = ${toHex(outSingle.slice(0, 8))}`);

  // Byte-for-byte equality check
  if (medianThreaded.out.byteLength !== outSingle.byteLength) {
    throw new Error(`output size mismatch: threaded=${medianThreaded.out.byteLength} single=${outSingle.byteLength}`);
  }
  for (let i = 0; i < outSingle.byteLength; i++) {
    if (medianThreaded.out[i] !== outSingle[i]) {
      throw new Error(
        `output mismatch at byte ${i}: threaded=${medianThreaded.out[i]} single=${outSingle[i]}`
      );
    }
  }
  console.log("OK: threaded and single-threaded outputs byte-equal");

  // Graceful shutdown (lets Emscripten tear down its worker pool).
  // Note: emscripten main .mjs does not expose terminateAllThreads; setting
  // noExitRuntime=false before PThread.terminateAllThreads() is internal.
  // We just process.exit(0) so the worker_threads pool is released.
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
