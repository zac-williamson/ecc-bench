// ICME-Lab msm-webgpu BN254 — minimal Node smoke test.
//
// CONSENT-GATED: this script launches Google Dawn via @kmamal/gpu, which
// creates a real WebGPU device. Zac's machine has a known history of
// hard-freezing 3x during WebGPU runs on macOS arm64, so we require an
// explicit env var before touching the loader.
//
// Deliberately minimal: loads bn254-2p10.bin, runs one MSM, prints the
// 16-byte hex prefix. No warmup, no trials loop — the smallest possible
// surface area to reduce crash risk.
//
// Run with:
//   ECC_WEBGPU_CONSENT=1 node adapters/icme-webgpu-node/test-node.mjs

if (process.env.ECC_WEBGPU_CONSENT !== '1') {
  console.error('WebGPU consent required: re-run with ECC_WEBGPU_CONSENT=1');
  process.exit(2);
}

// Defer loader import until AFTER the consent gate.
const { fileURLToPath } = await import('node:url');
const { dirname, resolve } = await import('node:path');
const { readFileSync } = await import('node:fs');

const HERE = dirname(fileURLToPath(import.meta.url));
const VECTOR = resolve(HERE, '../../harness/public/vectors/bn254-2p10.bin');

const { msm } = await import('./loader.mjs');

// Vector layout (see harness/src/vectors.ts): N*64 point bytes (x_le||y_le)
// followed by N*32 scalar bytes. For bn254-2p10 with N=1024:
//   points  = 1024 * 64 =  65536 bytes
//   scalars = 1024 * 32 =  32768 bytes
const bin = readFileSync(VECTOR);
const N = 1024;
const POINT_BYTES = N * 64;
const SCALAR_BYTES = N * 32;
if (bin.length < POINT_BYTES + SCALAR_BYTES) {
  throw new Error(`vector too small: ${bin.length} < ${POINT_BYTES + SCALAR_BYTES}`);
}
const points = bin.subarray(0, POINT_BYTES);
const scalars = bin.subarray(POINT_BYTES, POINT_BYTES + SCALAR_BYTES);

const result = await msm({ points, scalars, size: N });
const hex = Buffer.from(result.subarray(0, 16)).toString('hex');
console.log(`msm result (first 16 bytes): ${hex}`);
