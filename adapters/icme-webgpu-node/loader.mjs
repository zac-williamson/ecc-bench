// Node-only loader for ICME-Lab's msm-webgpu (BN254, cuZK MSM) via
// @kmamal/gpu (Google Dawn, Node build). Wraps the upstream wasm-bindgen
// package at /Users/zac/ecc-tests/vendor/icme-msm-webgpu/pkg/.
//
// Responsibilities:
//   1. Install Dawn's GPU* enum globals (GPUBufferUsage, GPUMapMode,
//      GPUShaderStage, GPUTextureUsage, ...) via @kmamal/gpu so the
//      wasm-bindgen shim resolves them when it imports WebGPU handles.
//   2. Install `navigator.gpu` so the wasm module picks our Dawn adapter.
//   3. Pre-load the msm_webgpu_bg.wasm bytes from disk at module top so
//      init() can pass them synchronously — but NOT call init() itself.
//   4. Export `init()` and `msm({points, scalars, size}) -> Promise<Uint8Array>`.
//
// This file PREPARES the environment only. The caller is expected to gate
// init() on explicit WebGPU consent (see test-node.mjs for the
// ECC_WEBGPU_CONSENT=1 pattern).
//
// Runtime pin: `@kmamal/gpu@0.2.1`.

import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const HERE = dirname(fileURLToPath(import.meta.url));
const PKG_DIR = resolve(HERE, '../../vendor/icme-msm-webgpu/pkg');
const WASM_PATH = resolve(PKG_DIR, 'msm_webgpu_bg.wasm');
const JS_PATH = resolve(PKG_DIR, 'msm_webgpu.js');

// Read the wasm bytes eagerly — this is pure disk I/O, no WebGPU involved.
const WASM_BYTES = readFileSync(WASM_PATH);

let _state = null;
let _globalsInstalled = null;
let _initPromise = null;

/**
 * Install @kmamal/gpu's GPU enum/constructor globals and wire navigator.gpu.
 *
 * Does NOT call requestAdapter. Returned object exposes `gpu` (the factory,
 * equivalent to browser's `navigator.gpu`) and `destroy`.
 *
 * @kmamal/gpu's module shape (per node_modules/@kmamal/gpu/src/index.js):
 *   { create, destroy, renderGPUDeviceToWindow, ...globals }
 * We copy every GPU-prefixed / WGSL-prefixed key onto globalThis.
 */
function installGlobals() {
  if (_globalsInstalled) return _globalsInstalled;

  const gpuModule = require('@kmamal/gpu');
  const { create, destroy } = gpuModule;
  if (typeof create !== 'function') {
    throw new Error('@kmamal/gpu did not expose a create() function');
  }

  for (const key of Object.keys(gpuModule)) {
    if (!key.startsWith('GPU') && !key.startsWith('WGSL')) continue;
    if (globalThis[key] === undefined) {
      globalThis[key] = gpuModule[key];
    }
  }

  const gpu = create([]);
  if (!globalThis.navigator) globalThis.navigator = {};
  try {
    Object.defineProperty(globalThis.navigator, 'gpu', {
      value: gpu,
      configurable: true,
      writable: true,
    });
  } catch {
    globalThis.navigator.gpu = gpu;
  }

  // wgpu-rs (used by ICME-Lab) picks between "main thread" and "dedicated
  // worker" by reading globalThis.Window (constructor) and
  // globalThis.WorkerGlobalScope (constructor). If both are undefined, it
  // panics:
  //   "Accessing the GPU is only supported on the main thread or from a
  //    dedicated worker"
  // (wgpu-24.0.5/src/backend/webgpu.rs:1471 `get_browser_gpu_property`;
  //  the wasm_bindgen externs use `js_name = Window` / `WorkerGlobalScope`.)
  //
  // In Node neither constructor exists. Define a trivial Window shim so
  // wgpu takes the main-thread branch, at which point it casts globalThis
  // to web_sys::Window and reads .navigator — which we've already wired.
  // Also define `window` itself for any code path that reads the instance
  // rather than the constructor.
  if (globalThis.Window === undefined) {
    globalThis.Window = function Window() {};
  }
  if (globalThis.window === undefined) {
    globalThis.window = globalThis;
  }

  _globalsInstalled = { gpu, destroy };
  return _globalsInstalled;
}

/**
 * Initialise the ICME-Lab BN254 WebGPU MSM. Idempotent: multiple init()
 * calls share one GPU instance and one wasm module.
 *
 * THIS function is where WebGPU code first runs (Dawn adapter request,
 * wasm-bindgen start). Callers must gate on explicit consent before
 * invoking init().
 */
export async function init() {
  if (_state) return _state;
  if (_initPromise) return _initPromise;

  _initPromise = (async () => {
    const { gpu } = installGlobals();

    // Dynamically import the wasm-bindgen JS glue. The upstream default
    // export is the async init function (`__wbg_init`).
    const mod = await import(JS_PATH);
    const wbgInit = mod.default;
    const { run_webgpu_msm_bytes } = mod;
    if (typeof wbgInit !== 'function') {
      throw new Error('msm_webgpu.js default export is not a function');
    }
    if (typeof run_webgpu_msm_bytes !== 'function') {
      throw new Error('msm_webgpu.js did not export run_webgpu_msm_bytes');
    }

    // Pass the eagerly-read wasm bytes; wasm-bindgen accepts a BufferSource.
    // Node 20+ supports `module_or_path: Uint8Array` directly (see
    // WebAssembly.instantiate fallback in __wbg_init).
    await wbgInit({ module_or_path: WASM_BYTES });

    // Optionally surface adapter info. This requires a separate
    // requestAdapter call; wasm-bindgen's own adapter handle is internal.
    const adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' });
    const info = adapter?.info ?? {};

    _state = {
      gpu,
      adapter,
      adapterInfo: {
        vendor: info.vendor ?? '',
        architecture: info.architecture ?? '',
        device: info.device ?? '',
        description: info.description ?? '',
      },
      run_webgpu_msm_bytes,
    };
    return _state;
  })();

  return _initPromise;
}

/**
 * Compute one BN254 MSM via the ICME-Lab WebGPU pipeline.
 *
 * Input:
 *   - points:  Uint8Array, `size * 64` bytes, layout `[x_le||y_le]` per point.
 *   - scalars: Uint8Array, `size * 32` bytes, non-Montgomery little-endian.
 *   - size:    number of input points (optional; validated against buffers).
 *
 * Returns: Uint8Array(64) — `[x_le || y_le]`, affine infinity is all-zero.
 */
export async function msm({ points, scalars, size }) {
  if (typeof size === 'number') {
    if (points.length !== size * 64) {
      throw new Error(`icme-webgpu-node: points length ${points.length} != ${size} * 64`);
    }
    if (scalars.length !== size * 32) {
      throw new Error(`icme-webgpu-node: scalars length ${scalars.length} != ${size} * 32`);
    }
  }
  const s = await init();
  const out = await s.run_webgpu_msm_bytes(points, scalars);
  return out;
}

// Escape-hatch: if a caller wants to bypass the {points,scalars,size} wrapper
// and call the upstream directly. Available only after init().
export async function run_webgpu_msm_bytes_raw(points, scalars) {
  const s = await init();
  return s.run_webgpu_msm_bytes(points, scalars);
}
