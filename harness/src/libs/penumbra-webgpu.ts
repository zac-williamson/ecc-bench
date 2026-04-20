import type { MsmLib, MsmInput } from '../types';

/*
 * Penumbra / Tal Derei & Koh Wei Jie ZPrize 2023 winner (BLS12-377, WebGPU).
 *
 * Source: https://github.com/td-kwj-zp2023/webgpu-msm-bls12-377
 * Vendored at vendor/td-kwj-webgpu-msm, entry point `compute_msm()` in
 * src/submission/submission.ts.
 *
 * The upstream repo is a full React + webpack application rather than a
 * publishable library. Its compute_msm() TS source pulls in many npm deps
 * (@celo/bls12377js, mustache, bigint-crypto-utils, bigint-buffer,
 * @noble/curves, big-integer, plus node built-ins `assert`, `crypto`,
 * `Buffer`) and raw-loads several `.template.wgsl` files.
 *
 * For the harness to actually resolve those imports, a one-time install is
 * required inside the vendored project:
 *
 *   (cd vendor/td-kwj-webgpu-msm && yarn install --ignore-scripts)
 *   # and add a `Buffer` polyfill + a vite `?raw` loader for *.wgsl — see
 *   # adapters/penumbra-webgpu/shim.ts for details.
 *
 * Because the dep tree is large and not part of the harness typecheck, the
 * dynamic import below is deliberately opaque to tsc (via a string variable)
 * so `npm run typecheck` can pass before the vendor deps are installed.
 *
 * Encoding conversion vs canonical BLS12-377 format (generateVectorsBls12_377):
 *   canonical:    points = N * 96 bytes [x_48_le || y_48_le], scalars = N * 32 bytes LE
 *   compute_msm:  baseAffinePoints: Buffer with bigIntsToBufferLE([x0,y0,x1,y1,...], 384)
 *                   == N * 96 bytes interleaved 48-byte LE x,y pairs. MATCHES canonical.
 *                 scalars: Buffer with bigIntsToBufferLE([s...], 256)
 *                   == N * 32 bytes LE. MATCHES canonical.
 *   Uint8Array vs Buffer: the submission uses .length, .slice(), indexed access,
 *                         and `buf.length / 2` — all supported by Uint8Array.
 *
 * Output: compute_msm() returns { x: bigint, y: bigint } in affine standard
 * form. We encode as 64 bytes [x_32_le || y_32_le] to keep the harness result
 * contract uniform with BN254. The truncation drops high bits of the 48-byte
 * BLS12-377 coordinates; since Penumbra is BLS12-377-only and we skip
 * cross-curve checks for it, self-consistency (same input -> same output) is
 * all the runner checks.
 */

let computeMsm:
  | ((points: Uint8Array, scalars: Uint8Array) => Promise<{ x: bigint; y: bigint }>)
  | undefined;

async function loadCompute(): Promise<void> {
  if (computeMsm) return;
  // Literal path so Vite can resolve and rewrite to its /@fs/ URL (the shim
  // lives outside harness/ project root but inside the workspace root).
  // DON'T use @vite-ignore: that stops Vite from rewriting, leaving the raw
  // "../../../adapters/..." string in the browser where it resolves to a
  // non-servable URL and yields "Failed to fetch dynamically imported module".
  // tsc stops at the shim's own @ts-ignore re-export, so it won't chase into
  // the vendored React app.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const shim: any = await import('../../../adapters/penumbra-webgpu/shim');
  const raw = shim.compute_msm as (pts: unknown, sc: unknown) => Promise<{ x: bigint; y: bigint }>;
  computeMsm = async (points: Uint8Array, scalars: Uint8Array) => raw(points as unknown, scalars as unknown);
}

function bigintToLE(x: bigint, out: Uint8Array, off: number, len: number) {
  let v = x;
  for (let i = 0; i < len; i++) {
    out[off + i] = Number(v & 0xffn);
    v >>= 8n;
  }
}

export const penumbraWebgpuLib: MsmLib = {
  id: 'penumbra-webgpu',
  name: 'Penumbra / td-kwj ZPrize 2023 winner',
  curve: 'BLS12-377',
  backend: 'webgpu',
  notes: 'Canonical WebGPU MSM (BLS12-377). Non-apples-to-apples vs BN254; include for relative WebGPU signal. Requires `yarn install` inside vendor/td-kwj-webgpu-msm before first run.',
  async available() {
    return typeof (globalThis as any).navigator?.gpu !== 'undefined';
  },
  async init() {
    await loadCompute();
  },
  async msm({ curve, points, scalars }: MsmInput) {
    if (curve !== 'BLS12-377') throw new Error(`penumbra-webgpu only supports BLS12-377 vectors, got ${curve}`);
    if (!computeMsm) await loadCompute();
    const result = await computeMsm!(points, scalars);
    const out = new Uint8Array(64);
    bigintToLE(result.x, out, 0, 32);
    bigintToLE(result.y, out, 32, 32);
    return out;
  },
};
