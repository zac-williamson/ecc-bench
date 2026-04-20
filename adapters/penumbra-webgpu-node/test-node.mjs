// Penumbra / td-kwj BLS12-377 WebGPU MSM — minimal Node smoke test.
//
// CONSENT-GATED: this script launches Google Dawn via @kmamal/gpu, which
// creates a real WebGPU device. Zac's machine has a known history of
// hard-freezing 3× during WebGPU runs on macOS arm64, so we require an
// explicit env var before touching the loader.
//
// Run with:
//   ECC_WEBGPU_CONSENT=1 node adapters/penumbra-webgpu-node/test-node.mjs

if (process.env.ECC_WEBGPU_CONSENT !== '1') {
  console.error('WebGPU consent required: re-run with ECC_WEBGPU_CONSENT=1');
  process.exit(2);
}

// Defer loader import until AFTER the consent gate, otherwise merely running
// this script would execute module-load-time side effects from the loader.
const { fileURLToPath } = await import('node:url');
const { dirname, resolve } = await import('node:path');
const { readFileSync } = await import('node:fs');

const HERE = dirname(fileURLToPath(import.meta.url));
const VECTOR = resolve(HERE, '../../harness/public/vectors/bls12_377-2p10.bin');

const { msm } = await import('./loader.mjs');

// Vector layout (see harness/src/vectors.ts): N*96 point bytes (x_48le||y_48le
// per point) followed by N*32 scalar bytes. For bls12_377-2p10 with N=1024:
//   points  = 1024 * 96 =  98304 bytes
//   scalars = 1024 * 32 =  32768 bytes
const bin = readFileSync(VECTOR);
const N = 1024;
const POINT_BYTES = N * 96;
const SCALAR_BYTES = N * 32;
if (bin.length < POINT_BYTES + SCALAR_BYTES) {
  throw new Error(`vector too small: ${bin.length} < ${POINT_BYTES + SCALAR_BYTES}`);
}
const points = bin.subarray(0, POINT_BYTES);
const scalars = bin.subarray(POINT_BYTES, POINT_BYTES + SCALAR_BYTES);

const result = await msm({ points, scalars });
const hex = Buffer.from(result.subarray(0, 16)).toString('hex');
console.log(`msm result (first 16 bytes): ${hex}`);
