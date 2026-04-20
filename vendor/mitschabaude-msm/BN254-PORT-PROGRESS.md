# mitschabaude MSM: BLS12-381 -> BN254 Port Progress

This vendored copy of the ZPrize 2022 submission by Gregor Mitscha-Baude
(https://github.com/z-prize/2022-entries/tree/main/open-division/prize4-msm-wasm/mitschabaude)
has been retargeted from BLS12-381 to BN254.

## Status: PASSING. All three previously-identified blockers are fixed. Self-tests pass end-to-end.

Run the self-test from the repo root:

```
node vendor/mitschabaude-msm/test-bn254-port.mjs
```

Expected output:

```
=== Test 1: inverse ===                 PASS (100/100)
=== Test 2: GLV decomposition ===       PASS (105/105)
=== Test 3: end-to-end MSM (N=1024) === PASS (byte-for-byte match against arkworks)
2^10 MSM median: ~13 ms
```

Verified byte-for-byte match against the arkworks single-threaded reference for
`bn254-2p10.bin`, `bn254-2p12.bin`, `bn254-2p14.bin`, `bn254-2p16.bin`.

## Summary of fixes

### Blocker 1 (`inverse`): no code change required.

Re-deriving the correction from first principles:

- Montgomery params for BN254: `N = 254`, `w = 30`, `n = 9`, `K = n*w = 270`.
- `almostInverseMontgomery(a_M)` returns `k` with the invariant `a_M · r ≡ 2^k (mod p)`,
  so `r = a_M^{-1} · 2^k = a^{-1} · 2^{k-K} (mod p)`.
- After `r := p - r` (sign fix) and `leftShift(r, r, 2N-(k+1))` — which is a Montgomery
  multiply by `2^{2N-(k+1)}`, i.e., multiplies the rational value by `2^{2N-(k+1)-K}` —
  `r = a^{-1} · 2^{k + 2N - k - 1 - 2K} = a^{-1} · 2^{2N - 2K - 1}`.
- After `multiply(r, r, R2corr)` where `R2corr = 2^{4K - 2N + 1} (mod p)` and the multiply
  divides by R = 2^K: `r = a^{-1} · 2^{2N - 2K - 1 + 4K - 2N + 1 - K} = a^{-1} · 2^K`. ✓

The existing `R2corr = 2^{4K - 2N + 1} mod p` formula in `finite-field-generate.js`
is correct for any `(N, K)` pair, including BN254. Empirical test: 100/100 random
BN254 Fp elements satisfy `inverse(x)·x = R mod p`.

`R2corr` value for BN254 (K=270, N=254, exponent 573):
```
R2corr = 0x28cb72525b03b6b8871895fe06a720c01b44a8f01cd107462b8e8d1ac9ac9b69
```

The earlier progress notes (which claimed an off-by-2^K mismatch) predated the most
recent `npm run build` in `submission/` and no longer reflect the generated wasm.

### Blocker 2 (GLV): implemented 2-D Babai decomposition per barretenberg.

The previous 1-D Barrett-style decomposition `s = s0 + λ·s1` with `|s0|, |s1| < λ`
does not balance the halves for BN254 (λ ~ 2^192 but r ~ 2^254, so `r/λ² ≈ 2^{-130}`
— one half ends up ~192 bits, the other ~62 bits — no GLV speedup).

The replacement is a **full 2-D Babai-rounding decomposition** ported from
`barretenberg/cpp/src/barretenberg/ecc/fields/endomorphism_scalars.py` (the small-modulus
/ 256-bit-shift branch, sections §1–§5). Implemented in pure JS bigint in
`submission/src/scalar-glv.js` — WAT untouched. The per-scalar cost of bigint arithmetic
is small compared to the per-scalar point processing that follows.

**Short lattice basis for BN254 Fr** (x = `0x44e992b44a6909f1`):

| constant | value (hex)                                               | polynomial in x | bits |
| -------- | --------------------------------------------------------- | --------------- | ---- |
| `a1`     | `0x89d3256894d213e3`                                      | `2x + 1`        | 64   |
| `b1`     | `-0x6f4d8248eeb859fc8211bbeb7d4f1128`                     | `-(6x² + 2x)`   | 127  |
| `a2`     | `0x6f4d8248eeb859fd0be4e1541221250b`                      | `6x² + 4x + 1`  | 127  |
| `b2`     | `0x89d3256894d213e3`                                      | `2x + 1`        | 64   |

These satisfy `a_i + λ·b_i ≡ 0 (mod r)` and `|a1·b2 - a2·b1| = r`.

**Precomputed Babai constants** (`⌊(±b_i) · 2^256 / r⌋`):

| constant        | value (hex)                                                       |
| --------------- | ----------------------------------------------------------------- |
| `endo_g1`       | `0x24ccef014a773d2cf7a7bd9d4391eb18d`                             |
| `endo_g2`       | `0x2d91d232ec7e0b3d7`                                             |
| `endo_minus_b1` | `0x6f4d8248eeb859fc8211bbeb7d4f1128`                              |
| `endo_b2`       | `0x89d3256894d213e3`                                              |

Algorithm (see `splitScalarBigint` in `submission/src/scalar-glv.js`):

```
c1 = (endo_g2 · k) >> 256
c2 = (endo_g1 · k) >> 256
t1 = (c2 · endo_b2 - c1 · endo_minus_b1) mod r
if t1 > 128 bits:  t1 += endo_minus_b1      # negative-k2 fix
t2 = (t1 · λ + k) mod r
return (k1, k2) = (t2 mod 2^128, t1 mod 2^128)
```

Invariant produced: `k ≡ k1 - λ·k2  (mod r)` with `|k1|, |k2| < 2^128`.

Note the **sign convention**: barretenberg decomposes as `k - λ·k2`, whereas the
existing mitschabaude msm.js treats the pair as `s0 + s1·λ`. To absorb the sign,
`msm.js` now stores `-endo(P)` (not `+endo(P)`) in the "positive endo" slot and
`+endo(P)` in the negative slot. Then `s0·P + s1·(-endo(P)) = k1·P - k2·endo(P) = k·P`. ✓

### Blocker 3 (msm.js): `scalarBitlength` tuned to 128; endo-slot sign flipped.

Two small msm.js-visible changes, both driven by (2):

1. `scalarBitlength` exported from `scalar-glv.js` is now **128** (not 192 / 254).
   `msm.js` computes `K = ceil((scalarBitlength + 1) / c)` partitions per half;
   after the Babai split both halves fit in 128 bits, so K = ceil(129/c).
2. `msm.js` preparation-phase-1 stores `-endo(P)` at the `endoPoint` slot and
   `+endo(P)` at the `negEndoPoint` slot (swap of the previous layout).

`cTable` (c, c0 for n = 14/16/18) inherited unchanged from the BLS12-381 tuning;
it already works without modification for BN254 since K only decreases with the
shorter scalar bit length. End-to-end MSM matches arkworks byte-for-byte on all
four vector sizes in `harness/public/vectors/`.

## Byte-layout adapter for the harness

The harness provides `points = [x_le ‖ y_le]` (64 bytes/pt, standard form, not
Montgomery) and `scalars = [s_le]` (32 bytes each). `msmAffine` wants

```js
inputPoints:  Array of [xBytes_32, yBytes_32, isInfinity_boolean]
inputScalars: Array of Uint8Array(32)
```

30-line Node loader (drop into `bench/node-bench.mjs`):

```js
async function makeMitschabaude() {
  const { msmAffine } = await import(
    "../vendor/mitschabaude-msm/submission/src/msm.js"
  );
  return {
    name: "mitschabaude (wasm)",
    available() { return true; },
    async init() {},
    async run({ pointsBytes, scalarsBytes }) {
      const N = scalarsBytes.length / 32;
      const inputPoints = new Array(N);
      const inputScalars = new Array(N);
      for (let i = 0; i < N; i++) {
        inputPoints[i] = [
          pointsBytes.slice(i * 64, i * 64 + 32),
          pointsBytes.slice(i * 64 + 32, i * 64 + 64),
          false,
        ];
        inputScalars[i] = scalarsBytes.slice(i * 32, i * 32 + 32);
      }
      const { result: [x, y, inf] } = msmAffine(inputScalars, inputPoints);
      const out = new Uint8Array(64);
      if (!inf) { out.set(x, 0); out.set(y, 32); }
      return out;
    },
  };
}
```

## Files edited in this port

- `vendor/mitschabaude-msm/submission/src/finite-field.js`           — constants swapped to BN254 Fp
- `vendor/mitschabaude-msm/submission/src/finite-field-js.js`        — BN254 Fp/Fr/β
- `vendor/mitschabaude-msm/submission/src/finite-field-generate.js`  — small log2(p) fixes
- `vendor/mitschabaude-msm/submission/src/finite-field-compile.js`   — BN254 constants for WAT gen
- `vendor/mitschabaude-msm/submission/src/scalar-glv.js`             — **rewritten** to do JS Babai 2-D GLV
- `vendor/mitschabaude-msm/submission/src/msm.js`                    — endo-slot sign flip
- `vendor/mitschabaude-msm/submission/src/wasm/*.wat`, `*.wasm`      — regenerated for BN254

## Regeneration of WAT / Wasm

From `vendor/mitschabaude-msm/submission/`:

```
npm install
npm run build
```

Produces:
- `src/wasm/finite-field.wat` (~148 kB) and `.wasm` (~20 kB) — `generated for w=30, n=9, n*w=270`
- `src/wasm/scalar-glv.wat`   (~31 kB)  and `.wasm` (~4.4 kB)

The `scalar-glv.wasm` module is still compiled (and still provides
`extractBitSlice` / `memory` / `fromPackedBytes` / `toPackedBytes`), but its
`decompose` and `barrett` entry points are no longer used — the JS Babai path
in `scalar-glv.js` writes k1/k2 directly into the wasm memory layout that
`extractBitSlice` reads from.
