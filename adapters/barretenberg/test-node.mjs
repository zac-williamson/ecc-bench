// Self-test for barretenberg threaded BN254 G1 MSM wasm.
//
// Runs three checks:
//   1) sanity:     scalars=[1,1], points=[G,G] -> expect 2G (well-known)
//   2) 2p10 bench: load harness vectors, time 3 trials with 4 threads
//   3) parity:     byte-equal vs arkworks single-threaded adapter
//
// Requires `adapters/arkworks/pkg/` to be built (wasm-pack output used by the harness).

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';

import { loadBarretenbergThreaded } from './loader.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const WASM_PATH = resolve(__dirname, 'threaded/barretenberg-msm.wasm');
const VECTORS_2P10 = resolve(__dirname, '../../harness/public/vectors/bn254-2p10.bin');
const ARKWORKS_PKG = resolve(__dirname, '../arkworks/pkg/arkworks_msm.js');
const ARKWORKS_WASM = resolve(__dirname, '../arkworks/pkg/arkworks_msm_bg.wasm');

let _arkMsm = null;
async function arkMsm(points, scalars, size) {
  if (!_arkMsm) {
    const mod = await import(ARKWORKS_PKG);
    const wasmBytes = await readFile(ARKWORKS_WASM);
    // Arkworks wasm-bindgen init expects a WebAssembly.Module
    mod.initSync({ module: wasmBytes });
    _arkMsm = mod.msm;
  }
  return _arkMsm(points, scalars, size);
}

// BN254 2*G in standard (non-Montgomery) LE form.
// G = (1, 2); 2G is well-known.
//   x(2G) = 0x030644e72e131a0295e6dd9e7e0acccb0c28f069fbb966e3de4e438aaff94bff
//   y(2G) = 0x15ed738c0e0a7c92e7845f96b2ae9c0a68a6a449e3538fc7ff3ebf7a5a18a2c4
// Let's instead *compute* with arkworks (which we'll load below) to avoid transcription errors.

/** Call the wasm MSM with manually-provided buffers. */
async function bbMsm(bb, points, scalars, size) {
  const ptsPtr = bb.call('bbmalloc', points.byteLength);
  const scsPtr = bb.call('bbmalloc', scalars.byteLength);
  const outPtr = bb.call('bbmalloc', 64);
  try {
    const mem = bb.getMemory();
    mem.set(points, ptsPtr);
    mem.set(scalars, scsPtr);
    const t0 = performance.now();
    bb.call('pippenger_msm_bn254_bench', ptsPtr, scsPtr, size, outPtr);
    const dt = performance.now() - t0;
    const out = new Uint8Array(64);
    out.set(bb.getMemory().subarray(outPtr, outPtr + 64));
    return { out, dt };
  } finally {
    bb.call('bbfree', ptsPtr);
    bb.call('bbfree', scsPtr);
    bb.call('bbfree', outPtr);
  }
}

function hex(u8, n = u8.length) {
  return Array.from(u8.subarray(0, n), (b) => b.toString(16).padStart(2, '0')).join('');
}

function median(xs) {
  const a = xs.slice().sort((p, q) => p - q);
  return a[Math.floor(a.length / 2)];
}

async function main() {
  const threads = Number(process.env.BB_THREADS ?? 4);
  console.log(`[bb-msm-test] loading wasm (${threads} workers)...`);
  const bb = await loadBarretenbergThreaded(WASM_PATH, { threads });
  console.log('[bb-msm-test] wasm loaded. memory pages =', bb.memory.buffer.byteLength >>> 16);

  try {
    // ------------- Step 1: sanity test [1]*G + [1]*G = 2*G -------------
    {
      const points = new Uint8Array(128); // 2 * 64
      // G = (1, 2), LE
      points[0] = 1;
      points[32] = 2;
      points[64] = 1;
      points[64 + 32] = 2;
      const scalars = new Uint8Array(64);
      scalars[0] = 1;
      scalars[32] = 1;
      const { out, dt } = await bbMsm(bb, points, scalars, 2);
      console.log(`[bb-msm-test] sanity 1*G + 1*G completed in ${dt.toFixed(3)} ms`);
      console.log('           bb out x =', hex(out.subarray(0, 32)));
      console.log('           bb out y =', hex(out.subarray(32, 64)));

      // cross-check with arkworks
      const arkOut = await arkMsm(points, scalars, 2);
      console.log('           ark out x =', hex(arkOut.subarray(0, 32)));
      console.log('           ark out y =', hex(arkOut.subarray(32, 64)));
      const ok =
        hex(out.subarray(0, 32)) === hex(arkOut.subarray(0, 32)) &&
        hex(out.subarray(32, 64)) === hex(arkOut.subarray(32, 64));
      console.log(`           sanity cross-check: ${ok ? 'PASS' : 'FAIL'}`);
      if (!ok) process.exitCode = 1;
    }

    // ------------- Step 2: 2p10 bench + parity ------------
    {
      const N = 1024;
      const buf = new Uint8Array(await readFile(VECTORS_2P10));
      if (buf.byteLength !== N * 64 + N * 32) {
        throw new Error(`vectors 2p10: unexpected size ${buf.byteLength}`);
      }
      const points = buf.subarray(0, N * 64);
      const scalars = buf.subarray(N * 64);

      // 1 warmup + 3 timed trials
      const wm = await bbMsm(bb, points, scalars, N);
      console.log(`[bb-msm-test] warmup @ 2^10: ${wm.dt.toFixed(2)} ms`);

      const trials = [];
      let bbOut;
      for (let i = 0; i < 3; i++) {
        const r = await bbMsm(bb, points, scalars, N);
        trials.push(r.dt);
        bbOut = r.out;
      }
      console.log(`[bb-msm-test] trials @ 2^10 (ms):`, trials.map((x) => x.toFixed(2)).join(', '));
      console.log(`[bb-msm-test] median @ 2^10 (${threads} threads): ${median(trials).toFixed(2)} ms`);
      console.log('           bb out (first 8 bytes) =', hex(bbOut, 8));

      // Cross-check vs arkworks single-threaded
      const t0 = performance.now();
      const arkOut = await arkMsm(points, scalars, N);
      const arkDt = performance.now() - t0;
      console.log(`[bb-msm-test] arkworks single-threaded @ 2^10: ${arkDt.toFixed(2)} ms`);
      console.log('           ark out (first 8 bytes) =', hex(arkOut, 8));

      const eq = hex(bbOut) === hex(arkOut);
      console.log(`[bb-msm-test] parity byte-equal: ${eq ? 'PASS' : 'FAIL'}`);
      if (!eq) {
        console.log('   bb  full =', hex(bbOut));
        console.log('   ark full =', hex(arkOut));
        process.exitCode = 1;
      }
    }
  } finally {
    await bb.destroy();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
