import type { MsmLib, MsmInput } from '../types';

/*
 * mitschabaude ZPrize 2022 WASM MSM — BN254 retarget
 * ===================================================
 *
 * Source: https://github.com/z-prize/2022-entries/tree/main/open-division/prize4-msm-wasm/mitschabaude
 * Vendored copy at: vendor/mitschabaude-msm/submission
 *
 * STATUS: partial port. Field multiplication is functional; modular inverse,
 * GLV decomposition, and msm.js top-level entry are NOT yet working for BN254.
 * See vendor/mitschabaude-msm/BN254-PORT-PROGRESS.md for details.
 *
 * What has been done:
 *   - Vendored the submission under vendor/mitschabaude-msm/.
 *   - Replaced the base field prime p with BN254's p (254 bits) in:
 *     submission/src/finite-field.js, finite-field-js.js, scalar-glv.js,
 *     finite-field-compile.js.
 *   - Replaced the scalar-field prime q = r with BN254's r.
 *   - Replaced the endomorphism cube roots (beta in Fp, lambda in Fr) with
 *     BN254's matched pair: lambda = 0xb3c4...c90dd (192-bit) and
 *     beta = 0x59e2...fffe, verified so that [lambda] G == (beta*G.x, G.y)
 *     for G = (1,2).
 *   - Fixed a hard-coded "381" in finite-field-generate.js to use log2(p).
 *   - Regenerated WAT/WASM: `cd vendor/mitschabaude-msm/submission && npm run build`
 *     yields limb schedule w=30, n=9, K=270 (correct for BN254).
 *   - Smoke tests pass for Montgomery multiplication & squaring.
 *
 * What is still blocked (see BN254-PORT-PROGRESS.md):
 *   1. `inverse` post-correction is off by a factor of 2^K for BN254 (calibration
 *      depends on N = log2(p) and K = n*w; the formulas in wasmInverse that compute
 *      R2corr and the leftShift amount need recalibration or a sign fix).
 *   2. GLV decomposition (scalar-glv.js, `decompose`) uses a Barrett reduction mod
 *      lambda that is only balanced when q ~ lambda^2 (BLS12-381). BN254 has
 *      lambda ~ 2^192 while q ~ 2^254, so a 2-D lattice Babai decomposition is
 *      needed instead. This is not implemented.
 *   3. msm.js hard-codes GLV; the entrypoint needs either a correct BN254 GLV
 *      adapter or a GLV-free variant (which doubles the bucket work).
 *
 * When the above are resolved, the final plumbing to expose an MSM from this
 * adapter is ~30 lines: instantiate the wasm module, copy points/scalars into
 * wasm memory, call msmAffine, read back the accumulated affine output.
 */

export const mitschabaudeLib: MsmLib = {
  id: 'mitschabaude',
  name: 'mitschabaude (ZPrize 2022, WASM SIMD)',
  curve: 'BN254',
  backend: 'wasm',
  notes:
    'Partial BN254 retarget. Field mul works; inverse + GLV + msm.js still need work. See vendor/mitschabaude-msm/BN254-PORT-PROGRESS.md.',
  async available() {
    return false;
  },
  async init() {
    throw new Error(
      'mitschabaude BN254 port is incomplete: inverse (R2corr calibration) and GLV decomposition still blocking. See vendor/mitschabaude-msm/BN254-PORT-PROGRESS.md',
    );
  },
  async msm(_: MsmInput) {
    throw new Error('mitschabaude BN254 port not runnable yet');
  },
};
