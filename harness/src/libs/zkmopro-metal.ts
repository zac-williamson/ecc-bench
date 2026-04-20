import type { MsmLib, MsmInput } from '../types';

/*
 * Integration plan for zkmopro/gpu-acceleration (Metal-MSM v2):
 *
 * Source: https://github.com/zkmopro/gpu-acceleration
 * BN254 via Metal shaders — Apple-only, not WebGPU. Cannot run in-browser directly.
 *
 * Options:
 *   (A) Wait for the WGSL port zkmopro has on their roadmap.
 *   (B) Run out-of-process via a native Swift/Rust host that speaks to the harness over
 *       WebSocket/HTTP — include as an external benchmark rather than an in-browser lib.
 *
 * For Phase 2 this adapter is a placeholder; available() always returns false.
 */
export const zkmoproMetalLib: MsmLib = {
  id: 'zkmopro-metal',
  name: 'zkmopro Metal-MSM v2',
  curve: 'BN254',
  backend: 'metal',
  notes: 'Apple Metal only — not WebGPU. Requires native host for benchmark; Safari in-browser support pending WGSL port.',
  async available() { return false; },
  async init() { throw new Error('zkmopro-metal: no browser path today; awaiting WGSL port'); },
  async msm(_: MsmInput) { throw new Error('not implemented'); },
};
