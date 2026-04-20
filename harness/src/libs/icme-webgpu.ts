import type { MsmLib, MsmInput } from '../types';
import init, { run_webgpu_msm_bytes } from '../../../vendor/icme-msm-webgpu/pkg/msm_webgpu';

/*
 * Integration of ICME-Lab/msm-webgpu (Rust + WGSL; cuZK MSM over BN254).
 *
 * Source: https://github.com/ICME-Lab/msm-webgpu
 *
 * Build:
 *   cd vendor/icme-msm-webgpu
 *   RUSTFLAGS="-C target-feature=+simd128" wasm-pack build --target web --release --out-dir pkg
 *
 * The upstream crate only exposes `run_webgpu_msm_web(sample_size, callback)` which
 * generates random inputs internally — useless for an apples-to-apples benchmark with
 * user-supplied vectors. We patched src/lib.rs to add `run_webgpu_msm_bytes(points,
 * scalars)` that accepts the canonical harness encoding (points = N*64 bytes [x_le ||
 * y_le], scalars = N*32 bytes le, standard form) and returns 64 bytes [x_le || y_le].
 * Identity is encoded as all zeros on both input and output sides.
 *
 * Internally halo2curves uses the same `to_repr()` little-endian canonical encoding,
 * so no Montgomery conversion is needed at the TS boundary. All Montgomery work is
 * handled inside the WGSL shaders.
 *
 * Constraints / notes:
 *   - Requires navigator.gpu (WebGPU). Node has no WebGPU by default.
 *   - `compute_msm` pads inputs up to the next power of two using random ±scalars on
 *     generator points, so it accepts any input size but is optimized around 2^16+.
 *     At 2^10 the fixed per-call setup will dominate.
 *   - COOP/COEP headers are already set in vite.config.ts so the web harness works.
 */

let initialized = false;
let warmedUp = false;

export const icmeWebgpuLib: MsmLib = {
  id: 'icme-webgpu',
  name: 'ICME-Lab msm-webgpu',
  curve: 'BN254',
  backend: 'webgpu',
  notes: 'cuZK-based WebGPU MSM over BN254 (patched wasm-bindgen entry point).',
  async available() {
    return typeof (globalThis as any).navigator?.gpu !== 'undefined';
  },
  async init() {
    if (initialized) return;
    await init();
    initialized = true;
    // Warm up the WGSL pipeline compilation so it doesn't pollute the first trial.
    // Use a tiny vector of BN254 generators (1, 2) with scalar 1. compute_msm still
    // pads to the next power of two internally.
    try {
      const warmSize = 1 << 10;
      const points = new Uint8Array(warmSize * 64);
      const scalars = new Uint8Array(warmSize * 32);
      for (let i = 0; i < warmSize; i++) {
        // x = 1 LE
        points[i * 64 + 0] = 1;
        // y = 2 LE
        points[i * 64 + 32] = 2;
        // scalar = 1 LE
        scalars[i * 32 + 0] = 1;
      }
      await run_webgpu_msm_bytes(points, scalars);
      warmedUp = true;
    } catch (e) {
      // Warmup may fail on some environments; defer compilation to first real call.
      warmedUp = false;
    }
  },
  async msm(input: MsmInput): Promise<Uint8Array> {
    if (!initialized) {
      await init();
      initialized = true;
    }
    if (input.curve !== 'BN254') {
      throw new Error(`icme-webgpu: unsupported curve ${input.curve}`);
    }
    if (input.points.length !== input.size * 64) {
      throw new Error(`icme-webgpu: points length ${input.points.length} != ${input.size} * 64`);
    }
    if (input.scalars.length !== input.size * 32) {
      throw new Error(`icme-webgpu: scalars length ${input.scalars.length} != ${input.size} * 32`);
    }
    const out: Uint8Array = await run_webgpu_msm_bytes(input.points, input.scalars);
    if (out.length !== 64) {
      throw new Error(`icme-webgpu: unexpected output length ${out.length}`);
    }
    void warmedUp;
    return out;
  },
};
