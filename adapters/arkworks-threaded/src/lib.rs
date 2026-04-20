use ark_bn254::{Fr, G1Affine, G1Projective};
use ark_ec::{CurveGroup, VariableBaseMSM};
use ark_ff::{BigInteger, PrimeField};
use wasm_bindgen::prelude::*;

// Re-export `init_thread_pool` from wasm-bindgen-rayon. Callers MUST await
// the returned Promise<()> before invoking msm() to ensure the rayon thread
// pool is ready. Under the hood wasm-bindgen-rayon spawns Workers (browser)
// or worker_threads (Node, via the `no-bundler` target + manual glue) that
// share a SharedArrayBuffer-backed linear memory.
pub use wasm_bindgen_rayon::init_thread_pool;

// Canonical input format (matches adapters/arkworks/ single-threaded build,
// and harness/src/vectors.ts):
//   points:  N * 64 bytes — affine x || y, each 32-byte little-endian, standard (non-Montgomery) form
//   scalars: N * 32 bytes — Fr element, little-endian, standard form
//   output:  64 bytes — affine x || y, same encoding as input
//
// Behavior MUST stay byte-identical to adapters/arkworks/ — the only delta is
// the internal use of rayon (via ark-ec's `parallel` feature) for Pippenger.
#[wasm_bindgen]
pub fn msm(points: &[u8], scalars: &[u8], size: usize) -> Vec<u8> {
    assert_eq!(points.len(), size * 64);
    assert_eq!(scalars.len(), size * 32);

    let mut pts: Vec<G1Affine> = Vec::with_capacity(size);
    for i in 0..size {
        let x = ark_bn254::Fq::from_le_bytes_mod_order(&points[i * 64..i * 64 + 32]);
        let y = ark_bn254::Fq::from_le_bytes_mod_order(&points[i * 64 + 32..i * 64 + 64]);
        pts.push(G1Affine::new_unchecked(x, y));
    }

    let mut scs: Vec<Fr> = Vec::with_capacity(size);
    for i in 0..size {
        scs.push(Fr::from_le_bytes_mod_order(&scalars[i * 32..i * 32 + 32]));
    }

    let result: G1Projective = VariableBaseMSM::msm(&pts, &scs).expect("msm failed");
    let aff = result.into_affine();

    let mut out = vec![0u8; 64];
    let xb = aff.x.into_bigint().to_bytes_le();
    let yb = aff.y.into_bigint().to_bytes_le();
    out[..xb.len()].copy_from_slice(&xb);
    out[32..32 + yb.len()].copy_from_slice(&yb);
    out
}
