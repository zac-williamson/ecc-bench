# constantine-threaded adapter (BN254 G1 MSM, pthreaded WASM)

Multi-threaded Constantine MSM built with Emscripten's pthread / SharedArrayBuffer
runtime. Designed to mirror the real-world "browser with COOP/COEP + Web Workers"
execution model and provide apples-to-apples comparability with Barretenberg's
pthreaded backend. This is ADDITIVE to the single-threaded build in
`../constantine/` — that adapter is untouched.

## Toolchain (known-good)

| Tool          | Version      | How to install                                                 |
|---------------|--------------|----------------------------------------------------------------|
| Nim           | 2.2.8        | `curl https://nim-lang.org/choosenim/init.sh -sSf \| sh` then `choosenim stable` |
| Emscripten    | 5.0.4-git    | `brew install emscripten`                                      |
| Node.js       | >= 20 (tested on 24.13.0) | worker_threads + SAB required                     |
| vendor/constantine | `vendor/constantine` checkout at repo root                            |

## Canonical ABI (identical to ../constantine/)

```
int ctt_msm_bn254_g1(
    uint8_t*   out_xy64,       // 64 bytes out: [x_le || y_le]
    uint8_t*   points_64N,     // N * 64 bytes: N affine points [x_le || y_le], standard form
    uint8_t*   scalars_32N,    // N * 32 bytes: N LE scalars
    size_t     n,              // number of (scalar, point) pairs
    int        numThreads      // Weave/Constantine threadpool size; <=1 means serial
);
```

- Points and scalars are in **standard (non-Montgomery)** form, little-endian.
- Output is 64 bytes, `[x_le || y_le]`, affine, standard form.
- Return value: `0` on success, negative on error (e.g. `-2` = threadpool alloc failed).
- `numThreads <= 1` falls back to the single-threaded `multiScalarMul_vartime`
  path, so callers can toggle threading without re-linking.

## Build recipe

```bash
# From repo root, with ~/.nimble/bin on PATH and emcc reachable:
bash adapters/constantine-threaded/build.sh
```

What `build.sh` does:

1. **Nim -> C** (wasm32, threaded). Key flags:
   - `--cpu:wasm32 --os:linux` — `--os:linux` is necessary so Nim selects
     `futexes_linux.nim`, `topology_linux.nim`, and `barriers_posix.nim` for
     Constantine's Weave/threadpool. (`--os:any` does not provide these.)
   - `--threads:on` — required by `constantine/threadpool/threadpool.nim`.
   - `--mm:arc -d:useMalloc --tlsEmulation:off --panics:on -d:noSignalHandler`.
   - `-d:release -d:CTT_ASM=false -d:CTT_32`.
   - `--noMain --app:staticlib --nimMainPrefix:ctt_init_ --compileOnly`.

2. **Patch emitted C** (`patch_futexes.py`):
   - Constantine's `futexes_linux.nim` uses `syscall(SYS_futex=202, ...)`, which
     Emscripten does not provide. We post-process the emitted `.nim.c` files
     (threadpool + ec_multi_scalar_mul_parallel, where `sysFutex` gets inlined)
     and replace the `syscall(202, addr, op, expected, ...)` calls with a tiny
     shim that dispatches to `emscripten_futex_wait` / `emscripten_futex_wake`
     from `<emscripten/threading.h>`. `topology_linux.nim` uses
     `get_nprocs()` from `<sys/sysinfo.h>`, which Emscripten implements, so no
     patch is required there. Callers pass an explicit `numThreads` anyway.

3. **emcc link**:
   - `-pthread -s USE_PTHREADS=1 -s PTHREAD_POOL_SIZE=8`
   - `-s ENVIRONMENT=node,web,worker` (so the emitted ES module can be loaded
     by Node via `worker_threads` in addition to the browser).
   - `-s INITIAL_MEMORY=134217728` (128 MiB — threaded wants more than the
     single-threaded 64 MiB baseline to comfortably host the Nim heap + worker
     stacks).
   - `-s ALLOW_MEMORY_GROWTH=1`, `-s MODULARIZE=1 -s EXPORT_ES6=1`
     `-s EXPORT_NAME=createConstantineThreadedModule`.
   - Exported functions: `_ctt_msm_bn254_g1`, `_malloc`, `_free`,
     `_ctt_init_NimMain`. Exported runtime: `HEAPU8`, `ccall`, `cwrap`.

Emscripten 5.x no longer emits a separate `.worker.js`; the main
`ctt_bn254_msm_threaded.mjs` is reused as its own worker entry (the file
self-invokes when loaded as an `em-pthread` worker). Keep it co-located with
`ctt_bn254_msm_threaded.wasm`.

## Self-test

```bash
node adapters/constantine-threaded/test-node-pthreads.mjs
```

Loads the 2^10 vector from `harness/public/vectors/bn254-2p10.bin`, runs the
MSM with 4 threads (median of 3 trials), then cross-checks the output against
the single-threaded adapter byte-for-byte.

## Node loader snippet (paste into bench/node-bench.mjs)

```javascript
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);

// Adapter paths relative to the .mjs that ends up calling makeConstantineThreaded():
const ADAPTER_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "adapters",
  "constantine-threaded"
);

export async function makeConstantineThreaded({ numThreads = 4 } = {}) {
  // ENVIRONMENT=node is baked into the module; it autodetects
  // worker_threads via `await import("node:worker_threads")`. No extra
  // options are required, but passing `locateFile` keeps cwd-agnostic:
  const factory = (
    await import(resolve(ADAPTER_DIR, "ctt_bn254_msm_threaded.mjs"))
  ).default;

  const Module = await factory({
    locateFile: (p) => resolve(ADAPTER_DIR, p),
    // Optional: silence emscripten's default printErr in bench output.
    // printErr: () => {},
  });
  Module._ctt_init_NimMain?.();

  // Pointer-to-wasm-heap copy helpers.
  function msm(points /* Uint8Array(N*64) */, scalars /* Uint8Array(N*32) */) {
    const n = scalars.byteLength / 32;
    const ptsPtr = Module._malloc(points.byteLength);
    const sclPtr = Module._malloc(scalars.byteLength);
    const outPtr = Module._malloc(64);
    try {
      Module.HEAPU8.set(points, ptsPtr);
      Module.HEAPU8.set(scalars, sclPtr);
      const rc = Module._ctt_msm_bn254_g1(
        outPtr, ptsPtr, sclPtr, n, numThreads
      );
      if (rc !== 0) throw new Error(`ctt_msm_bn254_g1 rc=${rc}`);
      return Module.HEAPU8.slice(outPtr, outPtr + 64);
    } finally {
      Module._free(ptsPtr);
      Module._free(sclPtr);
      Module._free(outPtr);
    }
  }

  return { msm, numThreads };
}
```

## Gotchas encountered

- **`--os:any` cannot express threading.** Constantine's threadpool primitives
  (`futexes`, `barriers`, `topology`) branch on `defined(linux|windows|osx|bsd)`
  and static-error otherwise. You must pick a concrete OS (`--os:linux` is the
  right choice for wasm + emscripten pthreads).
- **`syscall(SYS_futex, ...)` is not available under emscripten.** Addressed
  via `patch_futexes.py` which rewrites those call sites to
  `emscripten_futex_wait/wake` from `<emscripten/threading.h>`. Do NOT skip
  this step — linking will fail with "undefined symbol: syscall".
- **Do not hand Constantine `getNumThreadsOS()` in wasm.** Topology detection
  reads `/sys/devices/system/cpu/cpu%d/topology/thread_siblings` which is not
  present under MEMFS. Always pass an explicit `numThreads` to
  `Threadpool.new(int)`. The Nim shim (`ctt_bn254_msm.nim`) enforces this.
- **INITIAL_MEMORY=64MiB is too low for pthreaded builds.** The main thread
  Nim heap plus per-worker stacks (64KiB each by default) plus Weave's
  task-queues push peak live memory past the single-threaded budget. 128MiB
  initial + `ALLOW_MEMORY_GROWTH=1` has headroom for 2^18 vectors.
- **SharedArrayBuffer is required.** Node >= 16 provides it by default; Node
  24 was used here. In the browser you need COOP/COEP headers
  (`Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Embedder-Policy:
  require-corp`) for the host page.
