import { G, R, jacMixedAdd, batchToAffine, type Jac } from './bn254';
import {
  G as G_BLS,
  R as R_BLS,
  jacMixedAdd as jacMixedAdd_BLS,
  batchToAffine as batchToAffine_BLS,
  type Jac as Jac_BLS,
} from './bls12_377';
import type { MsmInput } from './types';

function xorshift64(s: bigint): bigint {
  let x = s;
  x ^= (x << 13n) & ((1n << 64n) - 1n);
  x ^= x >> 7n;
  x ^= (x << 17n) & ((1n << 64n) - 1n);
  return x;
}

function bytesToBigintLE(b: Uint8Array, off = 0, len = 32): bigint {
  let x = 0n;
  for (let i = len - 1; i >= 0; i--) x = (x << 8n) | BigInt(b[off + i]);
  return x;
}
function bigintToLE(x: bigint, out: Uint8Array, off: number, len = 32) {
  let v = x;
  for (let i = 0; i < len; i++) { out[off + i] = Number(v & 0xffn); v >>= 8n; }
}

// BLS12-377 point encoding: 96 bytes per point ([x_48_le || y_48_le]), since the
// 377-bit base field does not fit in 32 bytes. Scalar encoding: 32 bytes LE,
// same as BN254 (253-bit scalar field fits in 32 bytes). Libraries that want
// BLS12-377 vectors should branch on curve === 'BLS12-377' and use stride 96
// for points. Adapters are expected to handle any further format conversion.
export function generateVectorsBls12_377(size: number, seed = 0x1234_5678_abcd_ef01n): MsmInput {
  const points = new Uint8Array(size * 96);
  const scalars = new Uint8Array(size * 32);

  const jacs: Jac_BLS[] = new Array(size);
  let running: Jac_BLS = { x: G_BLS.x, y: G_BLS.y, z: 1n };
  for (let i = 0; i < size; i++) {
    jacs[i] = running;
    running = jacMixedAdd_BLS(running, G_BLS);
  }
  const aff = batchToAffine_BLS(jacs);

  let s = seed || 1n;
  const buf = new Uint8Array(32);
  for (let i = 0; i < size; i++) {
    bigintToLE(aff[i].x, points, i * 96, 48);
    bigintToLE(aff[i].y, points, i * 96 + 48, 48);
    for (let j = 0; j < 32; j += 8) {
      s = xorshift64(s);
      for (let k = 0; k < 8; k++) buf[j + k] = Number((s >> BigInt(k * 8)) & 0xffn);
    }
    const scal = bytesToBigintLE(buf) % R_BLS;
    bigintToLE(scal, scalars, i * 32);
  }
  return { curve: 'BLS12-377', size, points, scalars };
}

const bn254Cache = new Map<number, MsmInput>();

/** Load N=2^k BN254 vectors from /vectors/bn254-2p{k}.bin if Vite serves it,
 *  else fall back to on-the-fly generation. Results cached per session. */
export async function loadOrGenerateVectorsBn254(size: number): Promise<MsmInput> {
  const hit = bn254Cache.get(size);
  if (hit) return hit;
  const k = Math.log2(size);
  if (Number.isInteger(k)) {
    try {
      const url = `/vectors/bn254-2p${k}.bin`;
      const res = await fetch(url);
      if (res.ok) {
        const buf = new Uint8Array(await res.arrayBuffer());
        const expected = size * 64 + size * 32;
        if (buf.byteLength === expected) {
          const points = buf.subarray(0, size * 64);
          const scalars = buf.subarray(size * 64);
          const input: MsmInput = { curve: 'BN254', size, points, scalars };
          bn254Cache.set(size, input);
          return input;
        }
      }
    } catch {
      /* fall through to on-the-fly gen */
    }
  }
  const input = generateVectorsBn254(size);
  bn254Cache.set(size, input);
  return input;
}

export function generateVectorsBn254(size: number, seed = 0x1234_5678_abcd_ef01n): MsmInput {
  const points = new Uint8Array(size * 64);
  const scalars = new Uint8Array(size * 32);

  const jacs: Jac[] = new Array(size);
  let running: Jac = { x: G.x, y: G.y, z: 1n };
  for (let i = 0; i < size; i++) {
    jacs[i] = running;
    running = jacMixedAdd(running, G);
  }
  const aff = batchToAffine(jacs);

  let s = seed || 1n;
  const buf = new Uint8Array(32);
  for (let i = 0; i < size; i++) {
    bigintToLE(aff[i].x, points, i * 64);
    bigintToLE(aff[i].y, points, i * 64 + 32);
    for (let j = 0; j < 32; j += 8) {
      s = xorshift64(s);
      for (let k = 0; k < 8; k++) buf[j + k] = Number((s >> BigInt(k * 8)) & 0xffn);
    }
    const scal = bytesToBigintLE(buf) % R;
    bigintToLE(scal, scalars, i * 32);
  }
  return { curve: 'BN254', size, points, scalars };
}
