/**
 * BLS12-377 parameters for Penumbra per-kernel probes.
 *
 * Values mirror the Penumbra cuZK submission exactly so that rendered shaders
 * are bit-identical to what the full pipeline compiles and dispatches.
 * Sources in vendor/td-kwj-webgpu-msm:
 *   - src/submission/submission.ts
 *       word_size   = 13            (line 80)
 *       chunk_size  = 4             (line 97, when input_size < 65536)
 *       input_size  = N             (the number of points / scalars we feed)
 *   - src/submission/implementation/cuzk/bls12_377.ts
 *       p (BLS12-377 base field modulus) = base_field_modulus[Curve.BLS12_377]
 *       r (BLS12-377 scalar field prime) = Edwards_BLS12 base field modulus
 *       (this equality holds because Edwards-BLS12 is the twisted-Edwards form
 *        of the inner curve whose base field IS BLS12-377's scalar field.)
 *   - src/submission/implementation/cuzk/utils.ts
 *       compute_misc_params(p, word_size) derives num_words, r_mont, rinv, n0.
 *
 * For p_width = 377 and word_size = 13:
 *   calc_num_words: starts at floor(377/13) = 29, then bumps while
 *   num_words * word_size <= 377, giving num_words = 30 (30 * 13 = 390).
 *
 * BLS12-377 short Weierstrass curve parameter b = 1 (y^2 = x^3 + 1).
 */

import type { Bls12_377Params } from './framework';

export const BLS12_377_P: bigint = BigInt(
  '0x01ae3a4617c510eac63b05c06ca1493b1a22d9f300f5138f1ef3622fba094800170b5d44300000008508c00000000001',
);

export const BLS12_377_R: bigint = BigInt(
  '0x12ab655e9a2ca55660b44d1e5c37b00159aa76fed00000010a11800000000001',
);

export const WORD_SIZE = 13;
export const NUM_WORDS = 30;
export const CHUNK_SIZE = 4;
export const BLS12_377_B: bigint = 1n;

/**
 * Shared BLS12-377 parameter block used by every probe. Probes may override
 * individual fields (e.g. a probe that wants workgroup_size = 1 just sets it
 * on the rendered template ctx, not here).
 */
export const bls12_377: Bls12_377Params = {
  word_size: WORD_SIZE,
  num_words: NUM_WORDS,
  chunk_size: CHUNK_SIZE,
  bls12_377_b: BLS12_377_B,
  p: BLS12_377_P,
  r: BLS12_377_R,
};
