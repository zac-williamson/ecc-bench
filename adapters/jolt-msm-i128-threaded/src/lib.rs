//! BN254 G1 MSM with **i128 scalars**, matching the small-scalar MSM kernel
//! that the a16z/jolt prover dispatches to for i128-valued witness polynomials.
//!
//! Threaded via `wasm-bindgen-rayon` (same pattern as `arkworks-threaded`).
//!
//! # Canonical input/output format (specific to this adapter)
//!
//! * `points`:  `N * 64` bytes — affine `[x_le || y_le]`, standard (non-Montgomery) form.
//!              `(0, 0)` encodes the point at infinity (identity). Matches every
//!              other adapter in this repo.
//! * `scalars`: `N * 16` bytes — `i128` little-endian, two's complement. *NEW*
//!              format — does NOT match the existing N*32 layout used elsewhere.
//! * Output:    `64` bytes — affine `[x_le || y_le]`, same encoding as input.
//!
//! # Implementation
//!
//! Calls `ark_ec::scalar_mul::variable_base::msm_i128::<G1Projective>(bases, scalars, /*serial=*/ false)`.
//! This is the symbol re-exported by `jolt-core/src/msm/mod.rs` — it lives in
//! the a16z fork of `ark-ec`, not in a separate `jolt-optimizations` crate.
//!
//! # i128 range caveat
//!
//! The fork's `msm_i128` contains `debug_assert!(abs(s) <= u64::MAX)` — it
//! partitions by sign and then casts magnitudes to `u64`. So in *debug* builds,
//! scalars outside `[-(2^64 - 1), 2^64 - 1]` will panic. In release, large
//! magnitudes will silently truncate. Test vectors are generated within range.

use ark_bn254::{Fq, G1Affine, G1Projective};
use ark_ec::scalar_mul::variable_base::msm_i128 as ark_msm_i128;
use ark_ec::{AffineRepr, CurveGroup};
// Note: `AffineRepr` provides `G1Affine::identity()` as a trait method; even
// though some compilers report it as "unused" (inherent + trait lookup),
// keeping the import is correct across ark-ec versions.
use ark_ff::{BigInteger, PrimeField};
use wasm_bindgen::prelude::*;

// Re-export `init_thread_pool` from wasm-bindgen-rayon. Callers MUST await the
// returned Promise<()> before invoking `msm_i128` to ensure the rayon thread
// pool is ready. Under the hood wasm-bindgen-rayon spawns Workers (browser)
// or worker_threads (Node, via the `no-bundler` target + manual glue) that
// share a SharedArrayBuffer-backed linear memory.
pub use wasm_bindgen_rayon::init_thread_pool;

fn deserialize_point(bytes: &[u8]) -> G1Affine {
    // Encoded as [x_le(32) || y_le(32)], standard (non-Montgomery) form.
    // (0,0) == identity (point at infinity).
    let x_is_zero = bytes[..32].iter().all(|&b| b == 0);
    let y_is_zero = bytes[32..].iter().all(|&b| b == 0);
    if x_is_zero && y_is_zero {
        return G1Affine::identity();
    }
    let x = Fq::from_le_bytes_mod_order(&bytes[..32]);
    let y = Fq::from_le_bytes_mod_order(&bytes[32..64]);
    G1Affine::new_unchecked(x, y)
}

fn serialize_affine(p: &G1Affine) -> Vec<u8> {
    let mut out = vec![0u8; 64];
    if p.infinity {
        // Identity encoded as (0,0).
        return out;
    }
    let xb = p.x.into_bigint().to_bytes_le();
    let yb = p.y.into_bigint().to_bytes_le();
    out[..xb.len()].copy_from_slice(&xb);
    out[32..32 + yb.len()].copy_from_slice(&yb);
    out
}

/// MSM over BN254 G1 with `i128` scalars.
///
/// * `points`:  `size * 64` bytes, affine `[x_le || y_le]`, standard form.
/// * `scalars`: `size * 16` bytes, each a little-endian two's-complement `i128`.
/// * returns `64` bytes, affine `[x_le || y_le]`.
#[wasm_bindgen(js_name = msm_i128)]
pub fn msm_i128_bn254(points: &[u8], scalars: &[u8], size: usize) -> Vec<u8> {
    assert_eq!(points.len(), size * 64, "points buffer size mismatch");
    assert_eq!(scalars.len(), size * 16, "scalars buffer size mismatch");

    let mut pts: Vec<G1Affine> = Vec::with_capacity(size);
    for i in 0..size {
        pts.push(deserialize_point(&points[i * 64..(i + 1) * 64]));
    }

    let mut scs: Vec<i128> = Vec::with_capacity(size);
    for i in 0..size {
        let mut buf = [0u8; 16];
        buf.copy_from_slice(&scalars[i * 16..(i + 1) * 16]);
        scs.push(i128::from_le_bytes(buf));
    }

    // `serial = false` lets the internal rayon chunked path run across the
    // wasm-bindgen-rayon thread pool.
    let result: G1Projective = ark_msm_i128::<G1Projective>(&pts, &scs, false);
    let aff: G1Affine = result.into_affine();

    serialize_affine(&aff)
}
