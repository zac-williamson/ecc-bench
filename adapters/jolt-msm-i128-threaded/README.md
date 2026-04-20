# jolt-msm-i128-threaded

BN254 G1 MSM with **i128 scalars**, using the a16z/arkworks-algebra
`dev/twist-shout` fork's `msm_i128` small-scalar kernel. This is the kernel
that `a16z/jolt`'s prover dispatches to for i128-valued witness polynomials
(via `jolt-core/src/msm/mod.rs`).

Threaded via `wasm-bindgen-rayon` over Node `worker_threads`
(SharedArrayBuffer memory). Same build pattern as
`adapters/arkworks-threaded/`.

## Canonical input/output format (this adapter only)

- `points`:  `N * 64` bytes — affine `[x_le(32) || y_le(32)]`, standard
  (non-Montgomery) form. `(0, 0)` encodes the point at infinity. Matches every
  other adapter in this repo.
- `scalars`: **`N * 16` bytes** — each is a little-endian, two's-complement
  `i128`. **New format — does NOT match the `N*32` Fr layout used by every
  other adapter.**
- Output:    `64` bytes — affine `[x_le || y_le]`, same encoding as input.

## i128 range caveat (important)

The fork's `msm_i128` (see `ec/src/scalar_mul/variable_base/mod.rs:579`)
contains:

```rust
let absolute_val = s.unsigned_abs();
debug_assert!(
    absolute_val <= u64::MAX as u128,
    "msm_i128 only supports scalars in the range [-u64::MAX, u64::MAX]"
);
```

So although the scalar *container* is `i128`, the magnitude is capped at 64
bits. In debug builds, out-of-range scalars panic; in release they silently
truncate. The self-test generates scalars with 32-bit magnitudes ± sign, well
within range.

## Pinned upstream revision

- Fork: https://github.com/a16z/arkworks-algebra  branch `dev/twist-shout`
- Rev:  `76bb3a4518928f1ff7f15875f940d614bb9845e6` (= tip of `dev/twist-shout`
  at time of vendoring; also what `a16z/jolt` master pins via
  `[patch.crates-io]` + its `Cargo.lock`, per
  `/tmp/jolt/Cargo.lock` at clone time).
- Symbol: `ark_ec::scalar_mul::variable_base::msm_i128::<G1Projective>`.
- The `jolt-optimizations` crate in the fork does NOT contain `msm_i128`; it
  lives in `ark-ec` itself. We do not depend on `jolt-optimizations`.

## Toolchain (known-good, matches `adapters/arkworks-threaded/`)

- Rust nightly with `rust-src` (for `-Z build-std`)
- `wasm32-unknown-unknown` target
- `wasm-pack 0.14.0`
- `wasm-opt 129`
- Node 24.x (SharedArrayBuffer on by default)

```sh
rustup toolchain install nightly
rustup +nightly component add rust-src
rustup +nightly target add wasm32-unknown-unknown
```

A `rust-toolchain.toml` in this directory pins to nightly automatically.

## Build recipe

Build configuration (rustflags + `-Z build-std`) lives in
`.cargo/config.toml` — identical to `adapters/arkworks-threaded/`:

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

Build:

```sh
cd adapters/jolt-msm-i128-threaded
wasm-pack build --target web --out-dir pkg

# Overlay the Node-compatible worker-helpers shim.
cp node-worker-helpers.js \
   pkg/snippets/wasm-bindgen-rayon-*/src/workerHelpers.no-bundler.js
```

Notes:
- `default-features = false` is required on every `ark-*` dep: the default
  set pulls in `ark-ff/asm` (x86_64 inline asm) which breaks
  `wasm32-unknown-unknown`. We enable only `parallel` (and `curve` on
  `ark-bn254`).
- `parallel` feature ⇒ the kernel uses rayon internally, which plugs into
  the wasm-bindgen-rayon pool once `initThreadPool(n)` has resolved.

## Self-test

```sh
node adapters/jolt-msm-i128-threaded/test-node-pthreads.mjs
```

It:
1. Seeds a deterministic (xorshift64, seed=0x1234) 1024-element i128 scalar
   vector with 32-bit magnitudes ± sign, and pairs them with the first 1024
   BN254 points from `harness/public/vectors/bn254-2p10.bin`. Caches both at
   `vectors-2p10.bin` (`1024*64 + 1024*16` bytes).
2. Loads `adapters/arkworks/pkg/` (single-threaded, full 254-bit Fr MSM).
   Converts each i128 → Fr (negatives are reduced mod r) and runs
   `arkworks_msm.msm(points, frScalars, SIZE)` as the reference.
3. Loads this crate's threaded build, `initThreadPool(4)`, runs 1 warmup + 3
   trials of `msm_i128(points, i128Scalars, SIZE)`, and asserts byte-equality
   of the output vs the arkworks reference.

Representative output (Apple Silicon M-series, Node 24.x, 4 threads):

```
[reference] output[0..8]=66354e7b6421cb2f elapsed=21.12ms
[threaded ] output[0..8]=66354e7b6421cb2f
[threaded ] trials(ms)=2.40, 2.40, 2.36 median=2.40ms
[OK] jolt msm_i128 byte-matches arkworks full-Fr MSM
```

Wasm size: **~150 KB** (`pkg/jolt_msm_i128_threaded_bg.wasm`, post-`wasm-opt`).

## Node loader snippet (paste into `bench/node-bench.mjs`)

```js
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

/**
 * Loads the threaded jolt msm_i128 adapter. Note the SCALAR FORMAT DIFFERS
 * from every other adapter: scalars must be `N * 16` bytes of little-endian
 * i128 (two's complement), not `N * 32` bytes of Fr. Magnitudes must satisfy
 * |s| <= 2^64 - 1 (enforced by debug_assert in the underlying fork).
 */
async function makeJoltMsmI128({ threads = 4 } = {}) {
  const pkgUrl = new URL(
    '../adapters/jolt-msm-i128-threaded/pkg/jolt_msm_i128_threaded.js',
    import.meta.url,
  );
  const wasmUrl = new URL(
    '../adapters/jolt-msm-i128-threaded/pkg/jolt_msm_i128_threaded_bg.wasm',
    import.meta.url,
  );
  const pkg = await import(pkgUrl.href);
  const wasmBytes = await readFile(fileURLToPath(wasmUrl));
  await pkg.default({ module_or_path: wasmBytes });
  await pkg.initThreadPool(threads);

  return {
    name: `jolt-msm-i128 (threaded x${threads})`,
    // NB: `scalars` here is a Uint8Array of length size*16 (not size*32).
    msm(points, scalars, size) {
      return pkg.msm_i128(points, scalars, size);
    },
    // Rayon pool workers keep the event loop alive; bench driver should call
    // process.exit(...) when done. No public shutdown API.
  };
}
```

## Files

- `Cargo.toml` — pins the a16z fork at
  `76bb3a4518928f1ff7f15875f940d614bb9845e6`.
- `rust-toolchain.toml` — nightly + `rust-src`.
- `.cargo/config.toml` — atomics + shared-memory + TLS export flags,
  `-Z build-std`.
- `src/lib.rs` — wasm-bindgen bindings calling
  `ark_ec::scalar_mul::variable_base::msm_i128::<G1Projective>`.
- `node-worker-helpers.js` — Node-compatible `workerHelpers.no-bundler.js`
  overlay (copy of `adapters/arkworks-threaded/node-worker-helpers.js`).
- `test-node-pthreads.mjs` — self-test.
- `vectors-2p10.bin` — cached 2^10 vector (points 64*1024 + i128 scalars
  16*1024 = 81920 bytes).
- `pkg/` — wasm-pack output (after `wasm-pack build` + overlay step).
