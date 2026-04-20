# Barretenberg threaded BN254 G1 MSM adapter

Pthread-enabled WASM build of barretenberg's Pippenger MSM, wired up as a
raw `WASM_EXPORT` so the benchmark measures algorithm cost only (no msgpack,
no bbapi dispatch).

## Files modified / added in `aztec-packages`

One new file (auto-picked up by the module glob — **no CMakeLists.txt edit**):

- `/Users/zac/aztec-packages/barretenberg/cpp/src/barretenberg/ecc/scalar_multiplication/bench_c_bind.cpp`

Exports:

```cpp
WASM_EXPORT void pippenger_msm_bn254_bench(uint8_t const* points_bytes,
                                           uint8_t const* scalars_bytes,
                                           uint32_t size,
                                           uint8_t* out_bytes);
```

Canonical I/O encoding (matches the ecc-tests harness exactly):
- `points_bytes`: `N*64` bytes, `[x_le || y_le]` non-Montgomery; `(0, 0)` == infinity
- `scalars_bytes`: `N*32` bytes, LE non-Montgomery
- `out_bytes`: 64 bytes, same affine encoding

Internally: converts inputs to Montgomery form via `bb::fq(uint256_t{...})` /
`bb::fr(uint256_t{...})`, calls `bb::scalar_multiplication::pippenger<curve::BN254>`
with `handle_edge_cases=true` (safe variant — matches arkworks/constantine
semantics), normalises the jacobian result, and writes back LE non-Montgomery.

## Build recipe

Prerequisites already present on Zac's machine:
- `wasi-sdk 25` at `/opt/homebrew/wasi-sdk`
- `cmake` 4.2.3
- Existing `build-wasm-threads/` dir (already configured with the `wasm-threads` preset)

```bash
cd /Users/zac/aztec-packages/barretenberg/cpp
WASI_SDK_PREFIX=/opt/homebrew/wasi-sdk cmake --build --preset wasm-threads --target barretenberg.wasm -j
```

Wasi-sdk clang version: `19.1.5-wasi-sdk` targeting `wasm32-wasi-threads`.
From-clean full build time: ~2 min on M-series. Incremental rebuilds of just
the new file: <10s.

Output: `cpp/build-wasm-threads/bin/barretenberg.wasm` (10.2 MiB, stripped).

Copied to: `/Users/zac/ecc-tests/adapters/barretenberg/threaded/barretenberg-msm.wasm`

## Self-test (node)

```bash
cd /Users/zac/ecc-tests/adapters/barretenberg
node test-node.mjs
```

Produces output like:

```
[bb-msm-test] sanity 1*G + 1*G completed in 2.03 ms
           sanity cross-check: PASS
[bb-msm-test] trials @ 2^10 (ms): 4.23, 4.14, 4.15
[bb-msm-test] median @ 2^10 (4 threads): 4.15 ms
[bb-msm-test] parity byte-equal: PASS
```

Tweak threads with `BB_THREADS=N`.

## Node loader snippet (for `bench/node-bench.mjs`)

Drop the following factory into `bench/node-bench.mjs` to produce a
`{ msm(input) }` driver compatible with the existing harness. Depends on
`adapters/barretenberg/loader.mjs` (which implements WASI preview1 imports +
`wasi:thread-spawn` via Node `worker_threads`).

```js
// makeBarretenbergThreaded.mjs — ~30 LOC, zero external deps.
import { loadBarretenbergThreaded } from '../adapters/barretenberg/loader.mjs';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const ADAPTER_DIR = dirname(fileURLToPath(import.meta.url)) + '/../adapters/barretenberg';
const WASM_PATH = resolve(ADAPTER_DIR, 'threaded/barretenberg-msm.wasm');

export async function makeBarretenbergThreaded({ threads = 4 } = {}) {
  const bb = await loadBarretenbergThreaded(WASM_PATH, { threads });
  return {
    id: 'barretenberg-threaded',
    name: `barretenberg (wasi-threads, ${threads}t)`,
    curve: 'BN254',
    backend: 'wasm',
    async msm({ size, points, scalars }) {
      const ptsPtr = bb.call('bbmalloc', points.byteLength);
      const scsPtr = bb.call('bbmalloc', scalars.byteLength);
      const outPtr = bb.call('bbmalloc', 64);
      try {
        const mem = bb.getMemory();
        mem.set(points, ptsPtr);
        mem.set(scalars, scsPtr);
        bb.call('pippenger_msm_bn254_bench', ptsPtr, scsPtr, size, outPtr);
        return new Uint8Array(bb.getMemory().subarray(outPtr, outPtr + 64)).slice();
      } finally {
        bb.call('bbfree', ptsPtr);
        bb.call('bbfree', scsPtr);
        bb.call('bbfree', outPtr);
      }
    },
    async dispose() {
      await bb.destroy();
    },
  };
}
```
