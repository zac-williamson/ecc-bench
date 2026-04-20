// Node-only loader for the Penumbra / td-kwj ZPrize 2023 BLS12-377 MSM.
//
// Responsibilities:
//   1. Install Dawn's GPU* enum globals (GPUBufferUsage, GPUMapMode,
//      GPUShaderStage, GPUTextureUsage, ...) via @kmamal/gpu so the vendored
//      submission.ts — which treats them as browser globals — resolves them
//      at module-load time.
//   2. Install `navigator.gpu` so `await navigator.gpu.requestAdapter()` in
//      the submission picks our Dawn adapter.
//   3. Dynamically import submission.bundle.mjs (built by build.mjs) and
//      expose a Node-friendly `compute_msm(pointsBuffer, scalarsBuffer)`.
//
// This file PREPARES the environment only. Globals install happens lazily in
// init(). The caller is expected to gate init() on explicit WebGPU consent
// (see test-node.mjs for the ECC_WEBGPU_CONSENT=1 pattern).
//
// Runtime pin: `@kmamal/gpu@0.2.1` (WebGPU for Node.js via Google Dawn,
// published 2025-08-28, prebuilt binary for arm64 macOS).

import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const HERE = dirname(fileURLToPath(import.meta.url));
const BUNDLE = resolve(HERE, 'submission.bundle.mjs');

let _state = null;
let _globalsInstalled = null;

/**
 * Install @kmamal/gpu's GPU enum/constructor globals and wire navigator.gpu.
 *
 * Does NOT call requestAdapter. The returned `gpu` is the factory object
 * equivalent to the browser's `navigator.gpu`; callers choose when to call
 * `gpu.requestAdapter()`.
 *
 * @kmamal/gpu's module shape (per node_modules/@kmamal/gpu/src/index.js):
 *   { create, destroy, renderGPUDeviceToWindow, ...globals }
 * where `globals` is the full Dawn-exposed set (GPUBufferUsage, GPUMapMode,
 * GPUShaderStage, GPUTextureUsage, GPU*, WGSL*, etc.) spread onto the top
 * level. We copy every GPU*/WGSL* key onto globalThis.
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

  // Create a single GPU factory instance; equivalent to browser's
  // `navigator.gpu`. Empty flags array = verbose=0.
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

  _globalsInstalled = { gpu, destroy };
  return _globalsInstalled;
}

/**
 * Initialise the Penumbra BLS12-377 MSM. Returns an opaque handle with:
 *   - adapterInfo: { vendor, architecture, device, description }
 *   - compute_msm(pointsBuf: Buffer|Uint8Array, scalarsBuf: Buffer|Uint8Array)
 *       -> Promise<{ x: bigint, y: bigint }>
 *
 * Idempotent: multiple init() calls share one GPU instance. Calls
 * `navigator.gpu.requestAdapter()` exactly once; every downstream
 * compute_msm() reuses that adapter via the bundled submission.
 *
 * THIS function is where WebGPU code first runs. Callers must gate on
 * explicit consent (ECC_WEBGPU_CONSENT=1) before calling init().
 */
export async function init() {
  if (_state) return _state;
  if (!existsSync(BUNDLE)) {
    throw new Error(
      `submission.bundle.mjs missing at ${BUNDLE} — run \`node adapters/penumbra-webgpu-node/build.mjs\` first`,
    );
  }
  const { gpu } = installGlobals();

  const adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) throw new Error('navigator.gpu.requestAdapter() returned null');
  const info = adapter.info ?? {};

  const bundle = await import(BUNDLE);
  if (typeof bundle.compute_msm !== 'function') {
    throw new Error('submission bundle did not export compute_msm');
  }
  const compute_msm = async (points, scalars) => {
    // The upstream accepts `Buffer | bigint[] | Uint32Array[]`. It uses
    // `.length`, `.slice()`, and indexed access — all compatible with
    // Uint8Array. It expects `scalars.length / 32` inputs and
    // `points.length / 2` halves, so the binary layout must be the canonical
    // BLS12-377 shape (N*96 points [x_48le||y_48le], N*32 scalars LE).
    return bundle.compute_msm(points, scalars, /*log_result=*/ false, /*force_recompile=*/ false);
  };
  _state = {
    gpu,
    adapter,
    adapterInfo: {
      vendor: info.vendor ?? '',
      architecture: info.architecture ?? '',
      device: info.device ?? '',
      description: info.description ?? '',
    },
    compute_msm,
  };
  return _state;
}

/** Convenience: init then run one MSM and return 64-byte output. */
export async function msm({ points, scalars }) {
  const s = await init();
  const r = await s.compute_msm(points, scalars);
  const out = new Uint8Array(64);
  let vx = r.x;
  let vy = r.y;
  for (let i = 0; i < 32; i++) { out[i] = Number(vx & 0xffn); vx >>= 8n; }
  for (let i = 0; i < 32; i++) { out[32 + i] = Number(vy & 0xffn); vy >>= 8n; }
  return out;
}
