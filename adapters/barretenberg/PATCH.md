# Patch plan: expose BN254 G1 MSM from bb.js

Target repo: `AztecProtocol/aztec-packages`, specifically the `barretenberg/` tree.
Verified against `@aztec/bb.js` v4.2.0 (published npm). Paths below are relative to
the repo root.

## Why

bb.js 4.2.0 exposes only scalar-multiplication primitives: single-point
`Bn254G1Mul`/`Bn254G2Mul` (WNAF, one point at a time) and the multi-point but
single-scalar `GrumpkinBatchMul` (`[s]P_1 .. [s]P_n`). The only MSM-like entry
point, `PedersenCommit`, uses fixed precomputed Pedersen generators on Grumpkin,
so it cannot benchmark arbitrary BN254 G1 MSM.

The fast Pippenger implementation is already in C++ and explicitly instantiated
for BN254:

```cpp
// barretenberg/cpp/src/barretenberg/ecc/scalar_multiplication/scalar_multiplication.hpp
template <typename Curve>
typename Curve::Element pippenger(
    PolynomialSpan<const typename Curve::ScalarField> scalars,
    std::span<const typename Curve::AffineElement> points,
    bool handle_edge_cases = true) noexcept;

extern template class MSM<curve::BN254>;
```

It just isn't routed through the `bbapi` msgpack dispatcher. This patch adds a
`Bn254G1Msm` command that does.

## Patch

All changes live under `barretenberg/cpp/src/barretenberg/bbapi/`. The existing
`Bn254G1Mul` / `GrumpkinBatchMul` commands are the template — we follow the
exact same pattern so the TS codegen picks it up automatically.

### 1. `bbapi_ecc.hpp` — declare the command

Add next to `Bn254G1Mul`:

```cpp
/**
 * @struct Bn254G1Msm
 * @brief Multi-scalar multiplication over BN254 G1: sum_i scalars[i] * points[i].
 */
struct Bn254G1Msm {
    static constexpr const char MSGPACK_SCHEMA_NAME[] = "Bn254G1Msm";

    struct Response {
        static constexpr const char MSGPACK_SCHEMA_NAME[] = "Bn254G1MsmResponse";
        bb::g1::affine_element point;
        SERIALIZATION_FIELDS(point);
        bool operator==(const Response&) const = default;
    };

    std::vector<bb::g1::affine_element> points;
    std::vector<bb::fr> scalars;
    Response execute(BBApiRequest& request) &&;
    SERIALIZATION_FIELDS(points, scalars);
    bool operator==(const Bn254G1Msm&) const = default;
};
```

### 2. `bbapi_ecc.cpp` — implement execute()

Add the include at the top of the file (next to the existing `bbapi_ecc.hpp`
include):

```cpp
#include "barretenberg/ecc/scalar_multiplication/scalar_multiplication.hpp"
#include "barretenberg/polynomials/polynomial.hpp"
```

And the implementation, next to `Bn254G1Mul::execute`:

```cpp
Bn254G1Msm::Response Bn254G1Msm::execute(BBApiRequest& request) &&
{
    if (points.size() != scalars.size()) {
        BBAPI_ERROR(request, "points and scalars must have equal length");
    }
    for (const auto& p : points) {
        if (!p.on_curve()) {
            BBAPI_ERROR(request, "Input point must be on the curve");
        }
    }
    // pippenger() wants a PolynomialSpan of scalars + a span of affine points.
    bb::PolynomialSpan<const bb::fr> scalar_span{ 0, { scalars.data(), scalars.size() } };
    std::span<const bb::g1::affine_element> point_span{ points.data(), points.size() };
    bb::g1::element acc = bb::scalar_multiplication::pippenger<curve::BN254>(
        scalar_span, point_span, /*handle_edge_cases=*/true);
    return { bb::g1::affine_element(acc) };
}
```

Notes:
- `pippenger` with `handle_edge_cases=true` handles zero scalars / point-at-infinity
  safely; use `false` only if the harness guarantees well-formed inputs.
- No SRS initialization is required — pippenger operates on arbitrary input points.

### 3. `bbapi_execute.hpp` — register in the `Command` union

Find the `using Command = NamedUnion<...>` list. Add `Bn254G1Msm,` adjacent to
`Bn254G1Mul`:

```cpp
                           Bn254G1Mul,
                           Bn254G1Msm,         // <-- add this line
                           Bn254G2Mul,
```

The `CommandResponse` union right below it likewise needs `Bn254G1Msm::Response,`.

### 4. Regenerate TS bindings

The bb.js TypeScript bindings in
`barretenberg.js/src/cbind/generated/{api_types,async,sync}.ts` are auto-generated
from the C++ schema via the codegen under
`barretenberg/cpp/src/barretenberg/bbapi` + `barretenberg.js/cbind/*`. Run the
project's standard codegen (typically a `yarn build` in `barretenberg.js` or a
bootstrap step — Zac will know which). After codegen:

- `async.d.ts` gets `bn254G1Msm(command: Bn254G1Msm): Promise<Bn254G1MsmResponse>;`
- `api_types.d.ts` gets `interface Bn254G1Msm { points: Bn254G1Point[]; scalars: Uint8Array[]; }`
  and `interface Bn254G1MsmResponse { point: Bn254G1Point; }`

### 5. Rebuild the WASM

```bash
cd barretenberg/cpp
# Wasm build (the target used for the published bb.js wasm):
cmake --preset wasm-threads
cmake --build --preset wasm-threads
# then rebuild the JS wrapper + copy the wasm in:
cd ../ts
yarn build
# or the bootstrap.sh in barretenberg.js that does this end-to-end
```

For local testing without publishing, `yarn link` (or `yalc add`) the freshly
built `@aztec/bb.js` package into `ecc-tests/harness` and flip
`barretenbergLib.available()` to return `true`.

## TS adapter body (post-patch)

Drop this into `harness/src/libs/barretenberg.ts` (replacing the current stub).
Assumes `Bn254G1Msm` is available on `bb.bn254G1Msm`:

```ts
import type { MsmLib, MsmInput } from '../types';
import { Barretenberg } from '@aztec/bb.js';

let bb: Barretenberg | null = null;

export const barretenbergLib: MsmLib = {
  id: 'barretenberg',
  name: 'barretenberg (bb.js)',
  curve: 'BN254',
  backend: 'wasm',
  async available() { return true; },
  async init() {
    if (!bb) bb = await Barretenberg.new({});
  },
  async msm({ size, points, scalars }: MsmInput) {
    if (!bb) bb = await Barretenberg.new({});
    const pts = new Array(size);
    const scs = new Array(size);
    for (let i = 0; i < size; i++) {
      pts[i] = {
        x: points.subarray(i * 64, i * 64 + 32),
        y: points.subarray(i * 64 + 32, i * 64 + 64),
      };
      scs[i] = scalars.subarray(i * 32, (i + 1) * 32);
    }
    const { point } = await bb.bn254G1Msm({ points: pts, scalars: scs });
    const out = new Uint8Array(64);
    out.set(point.x, 0);
    out.set(point.y, 32);
    return out;
  },
  async dispose() { if (bb) { await bb.destroy(); bb = null; } },
};
```

## Fast path (optional follow-up)

The msgpack path serializes each point/scalar as its own typed array, which at
N ~ 2^20 is ~3.3M individual vectors — non-trivial overhead. If that dominates
measurement, add a second command `Bn254G1MsmRaw` that takes two flat
`std::vector<uint8_t>` buffers (N*64 and N*32 bytes) and a `uint32_t size`, and
`memcpy`s directly into `std::vector<affine_element>` / `std::vector<fr>` before
calling pippenger. This matches the canonical encoding the ecc-tests harness
already uses and removes per-element overhead.

## Sanity check against existing C++

- `bbapi_ecc.cpp` already includes `bn254.hpp` and already references `bb::fr`,
  `bb::g1::affine_element`, etc. — no new heavyweight includes required beyond
  `scalar_multiplication.hpp` + `polynomial.hpp`.
- `handle_edge_cases=true` is the same default as `GrumpkinBatchMul` /
  `pedersen_commit` use internally, so behavior is consistent with the rest of
  `bbapi`.
- `MSM<curve::BN254>` is already `extern template class`-instantiated, so the
  new call site doesn't force any extra template instantiation.
