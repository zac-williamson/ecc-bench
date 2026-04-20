#![allow(clippy::too_many_arguments)]

pub mod cuzk;

use crate::cuzk::msm::compute_msm;
use cuzk::utils::debug;
use ff::PrimeField;
use group::{Curve, Group};
use halo2curves::bn256::Fr;
use halo2curves::bn256::G1Affine;
use halo2curves::{msm::msm_best, CurveAffine};
use rand::thread_rng;
use js_sys::Array;
use rand::Rng;          

use crate::cuzk::utils::field_to_bytes;
use wasm_bindgen::prelude::*;
use wasm_bindgen_futures;
/// Sample random scalars
pub fn sample_scalars<F: PrimeField>(n: usize) -> Vec<F> {
    let mut rng = thread_rng();
    (0..n).map(|_| F::random(&mut rng)).collect::<Vec<_>>()
}

/// Sample random scalars
pub fn sample_32_bit_scalars<F: PrimeField>(n: usize) -> Vec<F> {
    let mut rng = thread_rng();

    (0..n).map(|_| {
        let random_u32: u32 = rng.gen_range(0..=u32::MAX);
        F::from(random_u32 as u64)
    }).collect::<Vec<_>>()
}

/// Sample random affine points
pub fn sample_points<C: CurveAffine>(n: usize) -> Vec<C> {
    let mut rng = thread_rng();
    (0..n)
        // .map(|_| C::identity())
        .map(|_| C::Curve::random(&mut rng).to_affine())
        .collect::<Vec<_>>()
}

/// Run CPU MSM computation
pub fn cpu_msm<C: CurveAffine>(g: &[C], v: &[C::Scalar]) -> C::Curve {
    msm_best(v, g)
}

/// Convert scalars to bytes
pub fn scalars_to_bytes<F: PrimeField>(v: &[F]) -> Vec<u8> {
    v.iter().flat_map(|x| field_to_bytes(x)).collect::<Vec<_>>()
}

/// Convert points to bytes as [x0, y0, x1, y1, ...]
pub fn points_to_bytes<C: CurveAffine>(g: &[C]) -> Vec<u8> {
    let ps = g.iter()
        .flat_map(|affine| {
            let coords = affine.coordinates().unwrap();
            let x = field_to_bytes(coords.x());
            let y = field_to_bytes(coords.y());
            [x, y].concat()
        })
        .collect::<Vec<_>>();
    ps
}

#[wasm_bindgen]
extern "C" {
    #[wasm_bindgen(js_namespace = performance)]
    fn now() -> f64;
}



/// Run WebGPU MSM computation asynchronously
pub async fn run_webgpu_msm<C: CurveAffine>(
    g: &[C],
    v: &[C::Scalar],
) -> C::Curve {
        let result = compute_msm(g, v).await;
        result
}

/// MSM from raw canonical byte inputs. This is the entry point used by
/// ecc-tests/harness. Points: `n * 64` bytes as `[x_le || y_le]` per point.
/// Scalars: `n * 32` bytes, little-endian, non-Montgomery. Returns 64 bytes
/// `[x_le || y_le]`. Affine infinity is returned as all-zero.
#[wasm_bindgen]
pub async fn run_webgpu_msm_bytes(
    points_bytes: Vec<u8>,
    scalars_bytes: Vec<u8>,
) -> Vec<u8> {
    console_error_panic_hook::set_once();
    use ff::{Field, PrimeField as _};
    use group::prime::PrimeCurveAffine;
    use halo2curves::bn256::{Fq, Fr, G1, G1Affine};
    use halo2curves::CurveExt;

    assert!(points_bytes.len() % 64 == 0, "points must be multiple of 64 bytes");
    assert!(scalars_bytes.len() % 32 == 0, "scalars must be multiple of 32 bytes");
    let n_points = points_bytes.len() / 64;
    let n_scalars = scalars_bytes.len() / 32;
    assert_eq!(n_points, n_scalars, "points and scalars must have same length");

    let mut points = Vec::with_capacity(n_points);
    for i in 0..n_points {
        let off = i * 64;
        let mut x_bytes = [0u8; 32];
        let mut y_bytes = [0u8; 32];
        x_bytes.copy_from_slice(&points_bytes[off..off + 32]);
        y_bytes.copy_from_slice(&points_bytes[off + 32..off + 64]);
        // Identity encoding (0,0) — BN254's point-at-infinity representation for our harness.
        if x_bytes.iter().all(|b| *b == 0) && y_bytes.iter().all(|b| *b == 0) {
            points.push(G1Affine::identity());
            continue;
        }
        let x = Fq::from_repr(x_bytes.into()).expect("invalid x coordinate");
        let y = Fq::from_repr(y_bytes.into()).expect("invalid y coordinate");
        // Construct via Jacobian (x, y, 1) → affine. new_jacobian validates on-curve.
        let proj = G1::new_jacobian(x, y, Fq::ONE).expect("point not on curve");
        points.push(proj.to_affine());
    }

    let mut scalars = Vec::with_capacity(n_scalars);
    for i in 0..n_scalars {
        let off = i * 32;
        let mut s_bytes = [0u8; 32];
        s_bytes.copy_from_slice(&scalars_bytes[off..off + 32]);
        let s = Fr::from_repr(s_bytes.into()).expect("invalid scalar");
        scalars.push(s);
    }

    let result = compute_msm(&points, &scalars).await;
    let affine = result.to_affine();

    let mut out = vec![0u8; 64];
    if bool::from(affine.is_identity()) {
        return out;
    }
    let coords = affine.coordinates().unwrap();
    out[..32].copy_from_slice(coords.x().to_repr().as_ref());
    out[32..].copy_from_slice(coords.y().to_repr().as_ref());
    out
}

#[wasm_bindgen]
pub async fn run_webgpu_msm_web(
    sample_size: usize,
    _callback: js_sys::Function,
) -> Array {
    let start = now();
    debug(&format!("Testing with sample size: {sample_size}"));
    let points = sample_points::<G1Affine>(sample_size);
    let scalars = sample_scalars::<Fr>(sample_size);
    debug(&format!("Sampling points and scalars took {} ms", now() - start));

    let start = now();
    let result = compute_msm(&points, &scalars).await;
    let msm_elapsed = now() - start;
    debug(&format!("GPU MSM Elapsed: {} ms", msm_elapsed));
    let coords = result.to_affine().coordinates().unwrap();

    let x_str = format!("{:?}", coords.x());
    let y_str = format!("{:?}", coords.y());

    let arr = Array::new();
    arr.push(&JsValue::from(x_str));
    arr.push(&JsValue::from(y_str));
    arr.push(&JsValue::from(msm_elapsed));
    arr
}

#[wasm_bindgen]
pub async fn run_cpu_msm_web(
    sample_size: usize,
    _callback: js_sys::Function,
) -> Array {
    let start = now();
    debug(&format!("Testing with sample size: {sample_size}"));
    let points = sample_points::<G1Affine>(sample_size);
    let scalars = sample_scalars::<Fr>(sample_size);
    debug(&format!("Sampling points and scalars took {} ms", now() - start));


    let start = now();
    let result = cpu_msm(&points, &scalars);
    let cpu_elapsed = now() - start;
    debug(&format!("CPU MSM Elapsed: {} ms", cpu_elapsed));
    let coords = result.to_affine().coordinates().unwrap();

    let x_str = format!("{:?}", coords.x());
    let y_str = format!("{:?}", coords.y());

    let arr = Array::new();
    arr.push(&JsValue::from(x_str));
    arr.push(&JsValue::from(y_str));
    arr.push(&JsValue::from(cpu_elapsed));
    arr
}


pub mod tests_wasm_pack {
    use super::*;

    use halo2curves::bn256::{Fr, G1Affine};


    #[wasm_bindgen]
    extern "C" {
        #[wasm_bindgen(js_namespace = performance)]
        fn now() -> f64;
    }

    pub async fn test_webgpu_msm_cuzk(sample_size: usize) {
        debug(&format!("Testing with sample size: {sample_size}"));
        let points = sample_points::<G1Affine>(sample_size);
        let scalars = sample_scalars::<Fr>(sample_size);

        let cpu_start = now();
        let fast = cpu_msm(&points, &scalars);
        debug(&format!("CPU Elapsed: {} ms", now() - cpu_start));

        let result_start = now();
        let result = run_webgpu_msm::<G1Affine>(&points, &scalars).await;
        debug(&format!("GPU Elapsed: {} ms", now() - result_start));

        debug(&format!("Result: {result:?}"));
        assert_eq!(fast, result);
    }

    #[test]
    fn test_webgpu_msm_cuzk_cpu() {
        let input_size =  65537;
        let scalars = sample_scalars::<Fr>(input_size);
        let points = sample_points::<G1Affine>(input_size);

        let result = pollster::block_on(run_webgpu_msm::<G1Affine>(&points, &scalars));
    }
}
