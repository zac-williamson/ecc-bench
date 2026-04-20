# icme-webgpu-node

Node-side adapter around [ICME-Lab/msm-webgpu](https://github.com/ICME-Lab/msm-webgpu)
(BN254 cuZK MSM, wasm-bindgen + WGSL) driven by [Google Dawn](https://dawn.googlesource.com/dawn/)
via [@kmamal/gpu](https://www.npmjs.com/package/@kmamal/gpu).

Wraps `/Users/zac/ecc-tests/vendor/icme-msm-webgpu/pkg/` for execution from
Node without a browser. Uses the same engine Chrome ships (Dawn), packaged
as a native Node addon with a prebuilt arm64 macOS binary.

## Runtime pin

- `@kmamal/gpu@0.2.1` (published 2025-08-28) — the *only* WebGPU runtime
  dependency. Prebuilt `dawn.node` binary (~9.4 MB Mach-O dylib, arm64) is
  dropped in `node_modules/@kmamal/gpu/dist/` by `npm install`. No native
  build occurs.

Do NOT substitute `webgpu`, `webgpu-native`, `@webgpu/*`, or any other
runtime. Chrome's engine is the only target because this adapter exists to
mirror browser behaviour from Node.

## Consent gate

Zac's machine has hard-frozen 3x during WebGPU runs on macOS arm64. Every
Node entry point in this adapter that touches Dawn checks an explicit
env var before importing the loader:

```js
if (process.env.ECC_WEBGPU_CONSENT !== '1') {
  console.error('WebGPU consent required: re-run with ECC_WEBGPU_CONSENT=1');
  process.exit(2);
}
```

Run `test-node.mjs` with:

```sh
ECC_WEBGPU_CONSENT=1 node adapters/icme-webgpu-node/test-node.mjs
```

Without the env var the script exits with code 2 before touching any
WebGPU API.

## Node loader snippet

For future bench integration (e.g. `bench/node-bench.mjs`), copy-paste:

```js
// 1. Consent gate — MUST run before any WebGPU import.
if (process.env.ECC_WEBGPU_CONSENT !== '1') {
  console.error('WebGPU consent required: ECC_WEBGPU_CONSENT=1');
  process.exit(2);
}

// 2. Load the adapter (does not touch GPU yet).
const { init, msm } = await import(
  '../adapters/icme-webgpu-node/loader.mjs'
);

// 3. Gate the actual GPU warm-up separately. init() is where Dawn is
//    created and the wasm module boots.
const state = await init();
console.log('adapter info:', state.adapterInfo);

// 4. Run MSM. Inputs: Uint8Array, `size * 64` point bytes [x_le||y_le] and
//    `size * 32` scalar bytes (little-endian, non-Montgomery). Returns a
//    64-byte Uint8Array [x_le||y_le]; affine infinity is all-zero.
const pointsBytes = /* from harness/public/vectors/bn254-2pK.bin */;
const scalarBytes = /* idem */;
const out = await msm({
  points: pointsBytes,
  scalars: scalarBytes,
  size: 1 << 10,
});
```

DO NOT paste this snippet into `bench/node-bench.mjs` yet — this adapter
has not been executed end-to-end. Integration is user-gated.

## Exports

- `init(): Promise<State>` — installs @kmamal/gpu globals, wires
  `navigator.gpu`, loads the wasm module from disk, and requests a Dawn
  adapter. Idempotent.
- `msm({ points, scalars, size }): Promise<Uint8Array>` — convenience
  wrapper that awaits init and returns the 64-byte MSM result.
- `run_webgpu_msm_bytes_raw(points, scalars): Promise<Uint8Array>` —
  direct passthrough to the upstream wasm-bindgen export after init.

## File layout

- `package.json` — pins `@kmamal/gpu@0.2.1`, nothing else.
- `loader.mjs` — module-load-safe (no WebGPU at import time).
- `test-node.mjs` — consent-gated smoke test.
- `README.md` — this file.
