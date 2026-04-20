import type { MsmLib, MsmInput } from '../types';

/*
 * Constantine (mratsim/constantine) BN254 G1 MSM adapter.
 *
 * Build:
 *   Nim → C → WASM (emscripten). Toolchain versions known-good:
 *     - Nim 2.2.8 (choosenim stable)
 *     - Emscripten 5.0.4 (Homebrew emscripten formula)
 *
 *   Source shim: adapters/constantine/ctt_bn254_msm.nim
 *   Built artifacts (committed to workspace; do not run npm install here):
 *     - adapters/constantine/ctt_bn254_msm.mjs   (ES-module loader emitted by emcc)
 *     - adapters/constantine/ctt_bn254_msm.wasm  (fetched by the loader via import.meta.url)
 *
 *   Build recipe (run from repo root):
 *     # 1) Emit C files for wasm32 target (no ASM, 32-bit limbs).
 *     cd vendor/constantine && \
 *       nim c --cc:clang --cpu:wasm32 --os:any \
 *             -d:release -d:CTT_ASM=false -d:CTT_32 \
 *             --mm:arc -d:useMalloc --panics:on -d:noSignalHandler \
 *             --tlsEmulation:off --threads:off \
 *             --noMain --app:staticlib --nimMainPrefix:ctt_init_ \
 *             --path:. --compileOnly \
 *             --nimcache:../../adapters/constantine/nimcache_wasm \
 *             ../../adapters/constantine/ctt_bn254_msm.nim
 *
 *     # 2) Link with emcc as an ES module.
 *     cd ../../adapters/constantine/nimcache_wasm && emcc \
 *       -I$(nim dump 2>&1 | grep -Eo '[^"]*nim-2\.2\.8[^"]*lib') \
 *       -I.. -O3 -w -fno-strict-aliasing \
 *       -Wno-incompatible-pointer-types \
 *       -s EXPORTED_FUNCTIONS='["_ctt_msm_bn254_g1","_malloc","_free","_ctt_init_NimMain"]' \
 *       -s INITIAL_MEMORY=67108864 -s ALLOW_MEMORY_GROWTH=1 \
 *       -s MODULARIZE=1 -s EXPORT_ES6=1 -s EXPORT_NAME=createConstantineModule \
 *       -s ENVIRONMENT=web,worker \
 *       -s EXPORTED_RUNTIME_METHODS='["HEAPU8","ccall","cwrap"]' \
 *       --no-entry \
 *       -o ../ctt_bn254_msm.mjs *.c
 *
 * Entry point:
 *   Nim proc `ctt_msm_bn254_g1(out, points, scalars, n)` in ctt_bn254_msm.nim,
 *   wrapping constantine/math/elliptic/ec_multi_scalar_mul.multiScalarMul_vartime
 *   on EC_ShortW_Prj[Fp[BN254_Snarks], G1] with Fr coefficients.
 *
 * Canonical encoding:
 *   points:  N * 64 bytes, [x_le || y_le], standard form.
 *   scalars: N * 32 bytes, little-endian, raw (reduced mod r inside Nim shim).
 *   out:     64 bytes, [x_le || y_le].
 *
 * Known limitations:
 *   - Single-threaded build. Constantine's parallel MSM requires its Weave
 *     threadpool, which in turn needs pthreads / COOP+COEP. Left as follow-up;
 *     the harness vite config already ships the required headers.
 *   - No ASM on wasm32 (falls back to generic C arithmetic via CTT_ASM=false).
 *   - Fresh Uint8Array is copied into/out of wasm memory on every call.
 */

type ConstantineModule = {
  HEAPU8: Uint8Array;
  _malloc: (n: number) => number;
  _free: (p: number) => void;
  _ctt_init_NimMain: () => void;
  _ctt_msm_bn254_g1: (
    outPtr: number,
    pointsPtr: number,
    scalarsPtr: number,
    n: number,
  ) => number;
};

// Dynamic import keeps the WASM off the critical path until init() is invoked.
// The .mjs/.wasm pair lives outside src/; we reference it relative to this file.
// @ts-expect-error: Emscripten-generated module has no bundled types.
const modulePromise = () => import('../../../adapters/constantine/ctt_bn254_msm.mjs');

let mod: ConstantineModule | null = null;

export const constantineLib: MsmLib = {
  id: 'constantine',
  name: 'constantine (Nim → WASM)',
  curve: 'BN254',
  backend: 'wasm',
  notes:
    'mratsim/constantine BN254 G1 MSM via Nim→C→WASM (emscripten). Single-threaded build; Weave/parallel MSM pending.',
  async available() {
    return true;
  },
  async init() {
    if (mod) return;
    const { default: createConstantineModule } = await modulePromise();
    const instance = await createConstantineModule({});
    // Nim emits a prefixed NimMain under --nimMainPrefix:ctt_init_.
    // Called automatically by emscripten runtime via the `d` export, but safe to re-invoke.
    mod = instance as ConstantineModule;
  },
  async msm({ size, points, scalars }: MsmInput): Promise<Uint8Array> {
    if (!mod) throw new Error('constantineLib.init() not called');
    const m = mod;
    if (points.length !== size * 64) {
      throw new Error(`points length ${points.length} != ${size * 64}`);
    }
    if (scalars.length !== size * 32) {
      throw new Error(`scalars length ${scalars.length} != ${size * 32}`);
    }
    const outLen = 64;
    const ptsPtr = m._malloc(points.length);
    const sclPtr = m._malloc(scalars.length);
    const outPtr = m._malloc(outLen);
    try {
      m.HEAPU8.set(points, ptsPtr);
      m.HEAPU8.set(scalars, sclPtr);
      const rc = m._ctt_msm_bn254_g1(outPtr, ptsPtr, sclPtr, size);
      if (rc !== 0) throw new Error(`ctt_msm_bn254_g1 returned ${rc}`);
      return m.HEAPU8.slice(outPtr, outPtr + outLen);
    } finally {
      m._free(outPtr);
      m._free(sclPtr);
      m._free(ptsPtr);
    }
  },
};
