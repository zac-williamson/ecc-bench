# arkworks-msm-threaded

Multi-threaded BN254 MSM adapter using `arkworks` + `wasm-bindgen-rayon`. This
is the representative ("real-world") arkworks configuration: it uses rayon
worker threads and SharedArrayBuffer-backed shared wasm memory, matching the
"browser with COOP/COEP + Web Workers" execution model used by
barretenberg's pthreaded story.

The sibling `adapters/arkworks/` crate remains the single-threaded reference
build and is untouched.

## Canonical input/output format

Identical to `adapters/arkworks/`:

- `points`:  `N * 64` bytes — affine `[x_le || y_le]`, standard (non-Montgomery) form
- `scalars`: `N * 32` bytes — `Fr`, little-endian, standard form
- Output:    `64` bytes — `[x_le || y_le]`
- Identity: all-zero 64 bytes both on input and output

## Toolchain (known-good)

- `rustc 1.97.0-nightly (e22c616e4 2026-04-19)` via `rustup toolchain install nightly`
- `nightly` `rust-src` component (for `-Z build-std`)
- `wasm-pack 0.14.0`
- `wasm-opt 129` (used by wasm-pack post-process)
- Node 24.13.0 (24.x required; SharedArrayBuffer is on by default)

Install:

```sh
rustup toolchain install nightly
rustup +nightly component add rust-src
rustup +nightly target add wasm32-unknown-unknown
```

A `rust-toolchain.toml` in this directory pins to `nightly` automatically.

## Build

All build configuration (rustflags + build-std) lives in `.cargo/config.toml`.

```sh
cd adapters/arkworks-threaded
wasm-pack build --target web --out-dir pkg

# Post-build: overlay the Node-compatible worker-helpers shim so the package
# also works under `node:worker_threads` (not just browser Web Workers).
cp node-worker-helpers.js pkg/snippets/wasm-bindgen-rayon-*/src/workerHelpers.no-bundler.js
```

The `.cargo/config.toml` sets:

```toml
[target.wasm32-unknown-unknown]
rustflags = [
  "-C", "target-feature=+atomics,+bulk-memory,+mutable-globals",
  "-C", "link-arg=--shared-memory",
  "-C", "link-arg=--import-memory",
  "-C", "link-arg=--max-memory=4294967296",
  "-C", "link-arg=--export=__wasm_init_tls",
  "-C", "link-arg=--export=__tls_size",
  "-C", "link-arg=--export=__tls_align",
  "-C", "link-arg=--export=__tls_base",
]

[unstable]
build-std = ["panic_abort", "std"]
```

These are non-negotiable: `--shared-memory` + `--max-memory` + `--import-memory`
are required for wasm-bindgen's thread transform to accept the module, and the
explicit `__tls_*` exports are required because `rust-lld` does not export
them by default (wasm-bindgen errors with `failed to find __wasm_init_tls` /
`__tls_align` otherwise).

The `rustflags` from `RUSTFLAGS` env var _replace_ these, so if you prefer a
one-shot command line, pass them all:

```sh
RUSTFLAGS="-C target-feature=+atomics,+bulk-memory,+mutable-globals \
  -C link-arg=--shared-memory -C link-arg=--import-memory \
  -C link-arg=--max-memory=4294967296 \
  -C link-arg=--export=__wasm_init_tls \
  -C link-arg=--export=__tls_size \
  -C link-arg=--export=__tls_align \
  -C link-arg=--export=__tls_base" \
  rustup run nightly wasm-pack build --target web --out-dir pkg \
  -- -Z build-std=panic_abort,std
```

Build output: `pkg/` containing `arkworks_msm_threaded.js`,
`arkworks_msm_threaded_bg.wasm`, `.d.ts`, and `snippets/`. Current wasm size
is ~158 KB (vs ~66 KB for the single-threaded build — normal 2-3x blow-up
for shared-memory builds).

## Why we overlay `workerHelpers.no-bundler.js`

The stock file that wasm-pack ships in `snippets/.../workerHelpers.no-bundler.js`
is written for browser Web Workers only — it uses `self.addEventListener`,
`fetch(import.meta.url)`, `URL.createObjectURL`, and `new Worker(url, {type:'module'})`.

`node-worker-helpers.js` is a drop-in replacement that:

1. Detects Node vs browser at runtime.
2. In Node, uses `node:worker_threads.Worker` with the module URL as the entry
   point (Node natively supports ESM Workers) and passes the
   `{ module, memory, receiver, mainJS }` bundle via `workerData` — this is
   necessary because `Worker.postMessage` can NOT structured-clone a
   `WebAssembly.Memory` through a nested object, but `workerData` (which goes
   through v8 advanced serialization) can.
3. In the browser, keeps the original behavior bit-for-bit.

So the same `pkg/` works in both environments.

## Node loader snippet (for `bench/node-bench.mjs`)

```js
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

async function makeArkworksThreaded({ threads = 4 } = {}) {
  // Import the threaded build. pkg/ must have the Node-compatible
  // workerHelpers.no-bundler.js overlay applied (see README "Build" section).
  const pkgUrl = new URL(
    '../adapters/arkworks-threaded/pkg/arkworks_msm_threaded.js',
    import.meta.url,
  );
  const wasmUrl = new URL(
    '../adapters/arkworks-threaded/pkg/arkworks_msm_threaded_bg.wasm',
    import.meta.url,
  );
  const pkg = await import(pkgUrl.href);
  const wasmBytes = await readFile(fileURLToPath(wasmUrl));
  await pkg.default({ module_or_path: wasmBytes });
  await pkg.initThreadPool(threads);

  return {
    name: `arkworks-wasm (threaded x${threads})`,
    msm(points, scalars, size) {
      return pkg.msm(points, scalars, size);
    },
    // Rayon pool workers keep the event loop alive; call this (or process.exit)
    // when the bench is done if you want clean shutdown.
    // No public teardown API — `process.exit(0)` is the usual move.
  };
}
```

Note: once `initThreadPool(N)` is called, the rayon worker threads hold the
Node event loop open indefinitely. The bench driver should either call
`process.exit(...)` or accept that the process must be SIGKILL'd. There is no
public "shutdown rayon pool" API in wasm-bindgen-rayon at present.

## Self-test

`test-node-pthreads.mjs` loads BOTH `adapters/arkworks/pkg/` (single-threaded)
and `adapters/arkworks-threaded/pkg/` (threaded), runs the 2^10 MSM with the
canonical vectors file at `harness/public/vectors/bn254-2p10.bin`, and asserts
byte-equality of the outputs.

```sh
node adapters/arkworks-threaded/test-node-pthreads.mjs
```

Representative output (Apple Silicon, Node 24.13.0, 4 threads, 3 trials):

```
[self-test] vectors: .../bn254-2p10.bin (size=1024)
[self-test] threads=4 trials=3
[single-threaded] output[0..8]=8ae8b783c4216a46
[threaded]        output[0..8]=8ae8b783c4216a46
[threaded]        trials(ms)=8.87, 8.77, 8.72 median=8.77ms
[OK] threaded output byte-matches single-threaded output
```
