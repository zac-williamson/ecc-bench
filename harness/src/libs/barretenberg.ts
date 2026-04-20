import type { MsmLib, MsmInput } from '../types';

/*
 * barretenberg (bb.js) adapter — STATUS: blocked on upstream patch.
 *
 * ---------------------------------------------------------------------------
 * INVESTIGATION SUMMARY (bb.js @ 4.2.0, npm pack + inspect of dest/browser)
 * ---------------------------------------------------------------------------
 * The public bb.js surface is the msgpack RPC API generated into
 *   dest/browser/cbind/generated/{async,sync,api_types}.{d.ts,js}
 *
 * The full set of ECC-related commands exposed is:
 *   - bn254G1Mul({ point, scalar })            -> { point }   // SINGLE mul, WNAF/endo
 *   - bn254G2Mul({ point, scalar })            -> { point }   // SINGLE mul
 *   - bn254G1IsOnCurve, bn254G1FromCompressed
 *   - bn254FrSqrt, bn254FqSqrt
 *   - grumpkinMul, grumpkinAdd, grumpkinReduce512
 *   - grumpkinBatchMul({ points[], scalar })  -> { points[] } // N points * ONE scalar
 *                                                             // (NOT an MSM)
 *   - pedersenCommit({ inputs[], hashIndex })  -> { point }   // MSM over FIXED
 *                                                             // pedersen generators,
 *                                                             // returns grumpkin::g1,
 *                                                             // not usable for arbitrary
 *                                                             // BN254 G1 points.
 *
 * There is NO Bn254G1 MSM (pippenger) entry point in the public bb.js API.
 * The underlying C++ does have it — see
 *   barretenberg/cpp/src/barretenberg/ecc/scalar_multiplication/scalar_multiplication.hpp:
 *     template <typename Curve>
 *     typename Curve::Element pippenger(PolynomialSpan<const typename Curve::ScalarField>,
 *                                       std::span<const typename Curve::AffineElement>,
 *                                       bool handle_edge_cases = true) noexcept;
 *     extern template class MSM<curve::BN254>;
 * — but it is not wired through the bbapi/msgpack dispatcher, so we cannot
 * reach it from TS without a C++ + bindings patch.
 *
 * Looping `bn254G1Mul` N times would produce misleading signal: each call goes
 * through WNAF double-and-add, not Pippenger's bucket method, so it measures
 * the wrong algorithm (and eats an msgpack round trip per point).
 *
 * Therefore this adapter stays disabled until a `Bn254G1Msm` command is added
 * upstream. The exact upstream changes are written up in
 *   adapters/barretenberg/PATCH.md
 * with diff-ready C++ + a build command. Once that ships in a bb.js release,
 * this file should be replaced with the implementation sketched in the
 * `msm(...)` body below.
 *
 * ---------------------------------------------------------------------------
 * INTENDED IMPLEMENTATION (post-patch)
 * ---------------------------------------------------------------------------
 *   import { Barretenberg } from '@aztec/bb.js';
 *   const bb = await Barretenberg.new({ threads: navigator.hardwareConcurrency });
 *   // Canonical harness encoding -> msgpack fields:
 *   //   points: Uint8Array of N*64 bytes [x_le||y_le]  ->  Bn254G1Point[]
 *   //   scalars: Uint8Array of N*32 bytes le          ->  Uint8Array[] length N
 *   const ptsArr: { x: Uint8Array; y: Uint8Array }[] = [];
 *   for (let i = 0; i < size; i++) {
 *     ptsArr.push({
 *       x: points.subarray(i * 64, i * 64 + 32),
 *       y: points.subarray(i * 64 + 32, i * 64 + 64),
 *     });
 *   }
 *   const scArr: Uint8Array[] = [];
 *   for (let i = 0; i < size; i++) {
 *     scArr.push(scalars.subarray(i * 32, (i + 1) * 32));
 *   }
 *   const { point } = await bb.bn254G1Msm({ points: ptsArr, scalars: scArr });
 *   const out = new Uint8Array(64);
 *   out.set(point.x, 0);
 *   out.set(point.y, 32);
 *   return out;
 *
 * Note: the msgpack wrapping per-point/per-scalar will add non-trivial
 * overhead. If that turns out to dominate at large N, the patch should grow
 * a flat-buffer variant (concatenated raw bytes) — see PATCH.md §"Fast path".
 */
export const barretenbergLib: MsmLib = {
  id: 'barretenberg',
  name: 'barretenberg (bb.js)',
  curve: 'BN254',
  backend: 'wasm',
  notes:
    'Blocked: bb.js 4.2.0 exposes only single-point bn254G1Mul and fixed-generator pedersenCommit. ' +
    'Need a Bn254G1Msm command upstream; see adapters/barretenberg/PATCH.md.',
  async available() {
    return false;
  },
  async init() {
    throw new Error(
      'barretenberg adapter blocked: bb.js 4.2.0 does not expose BN254 G1 MSM. ' +
        'See adapters/barretenberg/PATCH.md for the concrete upstream patch needed.',
    );
  },
  async msm(_: MsmInput) {
    throw new Error('not implemented');
  },
};
