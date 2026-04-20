import type { MsmLib, MsmInput } from '../types';
import init, { msm } from '../../../adapters/arkworks/pkg/arkworks_msm';

/*
 * arkworks (ark-bn254) adapter.
 *
 * Built via:
 *   cd adapters/arkworks && wasm-pack build --target web --release
 *
 * The crate exports `msm(points, scalars, size) -> Uint8Array` via wasm-bindgen.
 * Single-threaded by default; wasm-bindgen-rayon + COOP/COEP would be required
 * for threads (COOP/COEP are already set in vite.config.ts).
 */

let initialized = false;

export const arkworksLib: MsmLib = {
  id: 'arkworks',
  name: 'arkworks (ark-bn254)',
  curve: 'BN254',
  backend: 'wasm',
  notes: 'Built from adapters/arkworks via wasm-pack. Single-threaded by default; enable wasm-bindgen-rayon for threads.',
  async available() { return true; },
  async init() {
    if (initialized) return;
    await init();
    initialized = true;
  },
  async msm(input: MsmInput) {
    if (!initialized) {
      await init();
      initialized = true;
    }
    return msm(input.points, input.scalars, input.size);
  },
};
