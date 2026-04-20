# ecc-bench

Browser/Node benchmarking harness comparing **barretenberg's BN254 MSM** against competing state-of-the-art multi-scalar-multiplication (MSM) implementations, specifically targeting the **web execution environment** (WASM + WebGPU).

The motivating question: in a browser, how does Aztec's MSM stack hold up against arkworks, gnark-crypto, constantine, the mitschabaude ZPrize 2022 winner, Jolt's specialized small-scalar kernels, and the Penumbra / td-kwj ZPrize 2023 WebGPU winner?

---

## Scope

- **Curve**: BN254 G1 primary. BLS12-377 included as a non-apples-to-apples WebGPU reference (Penumbra).
- **Execution targets**: WASM in Node (stable), WebGPU in Chrome (flaky — see below), WASM in browser (via Vite harness).
- **Sizes**: 2^10 → 2^21 (vector pre-generation at these sizes in `bench/gen-vectors*.mjs`).
- **Threading**: pthreaded wasm where supported (barretenberg, arkworks, constantine) via Node `worker_threads` / browser Web Workers + `SharedArrayBuffer` + COOP/COEP.

---

## Layout

```
harness/                       Vite + TypeScript browser UI (2 pages: /, /webgpu.html)
├── src/libs/                  One MsmLib adapter per library (shared interface, curve-agnostic)
├── src/probes/                Per-kernel WebGPU liveness probes for Penumbra's cuZK pipeline
├── public/vectors/            Pre-generated BN254/BLS12-377 test vectors (gitignored; regenerate via bench/)
└── vite.config.ts             COOP/COEP for SharedArrayBuffer; wgsl raw-loader; node polyfills

adapters/                      Per-library build trees (Rust/Nim/Go/TS), each produces wasm + a loader
├── arkworks/                  Single-thread BN254 via ark-ec VariableBaseMSM (wasm-pack web)
├── arkworks-threaded/         Multi-thread via wasm-bindgen-rayon (atomics + SharedArrayBuffer)
├── barretenberg/              Custom WASM_EXPORT patched into local aztec-packages/barretenberg tree
├── constantine/               Single-thread Nim → C → emscripten wasm
├── constantine-threaded/      Multi-thread via Constantine's Weave threadpool (emscripten -pthread)
├── gnark/                     gnark-crypto v0.20.1 via standard Go (GOOS=js GOARCH=wasm) — Go stdlib
│                              wasm is single-threaded; no way to pthread this
├── jolt-msm-i128-threaded/    a16z/arkworks-algebra fork's msm_i128 small-scalar kernel
├── icme-webgpu-node/          Dawn-via-@kmamal/gpu loader for ICME-Lab BN254 WebGPU MSM
├── penumbra-webgpu/           Shim (shim.js + shim.d.ts) around Penumbra's compute_msm for the browser
└── penumbra-webgpu-node/      Dawn-via-@kmamal/gpu loader around the same (quarantined; see "Problems")

bench/                         Node-only drivers + vector generators
├── node-bench.mjs             Pure-Node WASM bench: barretenberg, arkworks(-threaded), constantine(-threaded), gnark, mitschabaude
├── gen-vectors.mjs            BN254 vector generator (Jacobian + batch-affine, pure bigint)
├── gen-vectors-bls12_377.mjs  BLS12-377 vector generator
├── run-single.mjs             Single-lib browser-driven probe (Playwright)
└── run.mjs                    Legacy Playwright multi-lib driver (deprecated — see "Problems")

vendor/                        Vendored upstream sources (trimmed — tests/examples/docs/workers excluded)
├── constantine/               mratsim/constantine — imported by adapters/constantine*/
├── icme-msm-webgpu/           ICME-Lab msm-webgpu — our patched run_webgpu_msm_bytes export
├── mitschabaude-msm/          ZPrize 2022 submission, partially retargeted to BN254
└── td-kwj-webgpu-msm/         ZPrize 2023 submission (Penumbra / Tal Derei / Koh Wei Jie)
```

---

## Libraries in the bench

| Lib                          | Curve    | Backend  | Threaded? | Status                                                          |
| ---------------------------- | -------- | -------- | --------- | --------------------------------------------------------------- |
| barretenberg                 | BN254    | WASM     | Yes       | Working via local C++ patch (see `adapters/barretenberg/PATCH.md`) |
| arkworks                     | BN254    | WASM     | No        | Working (single-thread baseline)                                |
| arkworks-threaded            | BN254    | WASM     | Yes       | Working via wasm-bindgen-rayon                                  |
| constantine                  | BN254    | WASM     | No        | Working (single-thread)                                         |
| constantine-threaded         | BN254    | WASM     | Yes       | Working via Weave / emscripten `-pthread`                       |
| gnark-crypto                 | BN254    | WASM     | No        | Working; **cannot** be threaded (Go stdlib wasm limitation)     |
| jolt-msm-i128-threaded       | BN254    | WASM     | Yes       | Working; specialised small-scalar kernel (scalars ≤ u64)        |
| mitschabaude                 | BN254    | WASM     | No        | Working; BN254 retarget complete (GLV Babai decomp, inverse)    |
| ICME-Lab msm-webgpu          | BN254    | WebGPU   | N/A       | Built; Node bench runs crash Apple Metal (see Problems)         |
| Penumbra / td-kwj ZPrize     | BLS12-377| WebGPU   | N/A       | Built; in-browser and Node bench crash Apple Metal              |

---

## Progress

### Phase 1 — shortlist (done)

Surveyed state-of-the-art MSM libraries for BN254 targeting the web:

- **barretenberg** (our baseline)
- **arkworks** (ark-bn254 + ark-ec) — the Rust standard, single- and multi-threaded variants
- **constantine** (mratsim) — Nim, known for performance
- **gnark-crypto** (Consensys) — Go, production ZK backend
- **mitschabaude** (o(1) Labs) — ZPrize 2022 WASM winner (originally BLS12-377)
- **Jolt / a16z-arkworks-algebra fork** — specialised `msm_i128` small-scalar kernel for Jolt's witness polys
- **ICME-Lab msm-webgpu** — Rust+WGSL cuZK-based BN254 WebGPU MSM
- **Penumbra / td-kwj** — ZPrize 2023 WebGPU winner, BLS12-377, cuZK

### Phase 2 — harness + adapters (done)

- Canonical input encoding: N × 64B affine BN254 `[x_le || y_le]` standard form, N × 32B scalars LE standard form.
- Node-only `bench/node-bench.mjs` driver with 5s per-MSM soft cap, 2-min wall-clock hard kill, median + MAD stats, automatic 2^10 cross-check against a reference lib.
- Browser harness at `harness/` — two pages:
  - `/` — full lib picker with CSV export.
  - `/webgpu.html` — dedicated WebGPU page with a u32-add smoke test + one button per WebGPU lib + per-kernel Penumbra probes.
- Per-adapter builds (each has its own README with toolchain versions + build recipe):
  - Rust wasm-pack (`arkworks`, `arkworks-threaded`, `jolt-msm-i128-threaded`, `icme-webgpu`)
  - Nim → C → emscripten (`constantine`, `constantine-threaded`) with a `patch_futexes.py` post-processor for Weave's Linux futex calls on wasm
  - Go stdlib `GOOS=js GOARCH=wasm` + wasm_exec.js (`gnark`)
  - Local C++ patch to aztec-packages barretenberg (`pippenger_msm_bn254_bench` as a raw `WASM_EXPORT`), wasi-threads build via `cmake --preset wasm-threads`
  - Mitschabaude BN254 retarget (BN254 GLV Babai decomposition ported from barretenberg's `endomorphism_scalars.py`)

### Phase 3 — WebGPU investigation (in progress)

- **Node + `@kmamal/gpu` (Google Dawn)** runs ICME-Lab and Penumbra, but crashes Apple M-series Metal.
- **Browser Chrome** shows WebGPU as hardware-accelerated (`chrome://gpu`), GPU process crash count 0, and a u32-add smoke test passes cleanly — but the full Penumbra pipeline still wedges Metal.
- Per-kernel liveness probes added at `harness/src/probes/probe-{convert-points,transpose,smvp,bpr}.ts` (only the 4 kernels actually invoked by Penumbra's live `submission.ts`). Each probe dispatches one workgroup at size 1 with N=16 inputs to isolate the wedging kernel.

---

## Problems

### WebGPU hangs Apple M-series Metal

**Symptom.** Running Penumbra / ICME-Lab full MSM pipelines — in any of (Playwright-driven headless Chromium, Node via `@kmamal/gpu`, Node via the abandoned `webgpu@0.4.0` Dawn wrapper, Chrome on the primary machine) — hard-freezes macOS on an Apple M4 Pro. Cursor goes unresponsive; the tab cannot be closed; force-reboot is the only recovery. This has happened many times during development.

**Diagnosis.** WebGPU-on-the-machine is fine at small scale (the u32-add smoke test runs in <100 ms). The crash is specific to cuZK-style MSM compute dispatches on Apple Metal:

- Chrome reports `WebGPU: Hardware accelerated` and `GPU process crash count: 0` — the freeze is happening below Chrome's visibility.
- Chrome's Skia backend on macOS is `GraphiteDawnMetal` — the *same Dawn → Metal* pipeline that WebGPU uses drives the compositor. When Metal wedges on a compute submission, the compositor stalls too. That's why the whole OS freezes instead of just the tab.
- Apple's Metal compute TDR (timeout-detection & recovery) is unreliable on long-running compute kernels — sometimes fires and resets the GPU, sometimes hangs indefinitely.
- Pre-existing community evidence: the same class of issue is reported for cuZK-style MSM kernels across multiple projects on Apple Silicon.

**Current best-guess root cause** (subject to per-kernel probe results): `smvp_bls12_377.template.wgsl`'s `add_points` declares 25+ BigInt locals (each `array<u32, 30>` = 120 bytes). At the production `workgroup_size(256)` that's ~768 KB of private state per workgroup — Metal's WGSL→MSL translator or register allocator may be choking at link time. The per-kernel probe harness tests each kernel in isolation at `workgroup_size(1)` to confirm/deny.

**Workarounds / mitigations in use.**

- `harness/webgpu.html` requires explicit button clicks; no automation, no batching, no loops.
- Dedicated u32-add smoke test card so the user can verify the stack is alive before running anything heavier.
- Per-kernel liveness probes at `harness/src/probes/` so a bad kernel can be isolated without running the full pipeline.
- All Node WebGPU scripts require `ECC_WEBGPU_CONSENT=1` env var to execute — prevents accidental runs.
- Node bench driver (`bench/node-bench.mjs`) is WASM-only; it does not touch WebGPU.

**Recommended runbook.**

1. Run the u32-add smoke test once (close to zero risk).
2. Run per-kernel probes one at a time; watch which one freezes.
3. Once a specific kernel is identified, either patch that WGSL (likely `smvp`) or report upstream.
4. For **production benchmark numbers** on WebGPU, use a different machine. Linux + an NVIDIA/AMD GPU via Dawn's Vulkan backend is dramatically more stable than Apple Metal for long compute dispatches. The built adapter files are portable.

### Barretenberg has no public MSM entry point in bb.js

- `@aztec/bb.js@4.2.0` (stable) and `5.0.0-nightly.20260420` (nightly published during this project) were both inspected. Full command enumeration from `barretenberg/cpp/src/barretenberg/bbapi/bbapi_execute.hpp` confirms: the msgpack surface exposes `bn254G1Mul` (single-point), `bn254G2Mul` (single-point), `grumpkinBatchMul` (N × 1 scalar, not MSM), `pedersenCommit` (fixed Pedersen generators only). **No user-scalar BN254 G1 MSM.**
- The underlying C++ `pippenger<curve::BN254>` is `extern template` instantiated but hidden behind `-fvisibility=hidden`.
- **Workaround**: a one-file patch in the local `aztec-packages/barretenberg/cpp/src/barretenberg/ecc/scalar_multiplication/bench_c_bind.cpp` adds a raw `WASM_EXPORT void pippenger_msm_bn254_bench(...)`. Built with the existing `wasm-threads` cmake preset. The resulting wasm + bespoke Node loader (~200 LOC, WASI preview1 + pthreads via `worker_threads`) lives at `adapters/barretenberg/`.
- **Not pushed upstream.** Kept local per Zac's instruction. A full upstream patch plan (bbapi-integrated, msgpack-exposed) is in `adapters/barretenberg/PATCH.md`.

### gnark-crypto cannot be multi-threaded in WASM

- `gnark-crypto`'s internal Pippenger uses goroutines (`internal/parallel`), but Go's stdlib `GOOS=js GOARCH=wasm` target has no goroutine parallelism — all goroutines multiplex onto a single OS thread cooperatively.
- `GOOS=wasip1 GOARCH=wasm` with the experimental threads proposal is not yet supported by gnark-crypto.
- Gnark's number in the bench therefore represents what a real browser user gets today, but it is **not a fair comparison** against the threaded libs. It's footnoted in the output.

### TinyGo cannot build gnark-crypto v0.20.1

- `sync.WaitGroup.Go` is a Go 1.25 stdlib addition that TinyGo 0.40.1 doesn't yet vendor. Fallback: standard Go toolchain + `wasm_exec.js`. Binary is 3.2 MB (TinyGo would have been < 500 KB).

### Mitschabaude BN254 port: not just a constant swap

- Blocker 1 (inverse R2corr): turned out to resolve after a re-build with correct `pPlus1Div4` bit length.
- Blocker 2 (GLV decomposition): original uses a Barrett-mod-λ reduction balanced for BLS12-381 where `q ≈ λ²`. BN254 has `λ ≈ 2^192`, `q ≈ 2^254` — needs proper **2D lattice Babai rounding**. Ported the algorithm + constants from barretenberg's `endomorphism_scalars.py` small-modulus branch. Short basis computed from the BN254 parameter `x = 0x44e992b44a6909f1`.
- Blocker 3 (msm.js): `scalarBitlength` dropped from 192 to 128; `endoPoint`/`negEndoPoint` swapped to absorb the sign in barretenberg's `k = k1 − λ·k2` convention.

### Penumbra adapter is not a wasm-pack library

- The upstream repo is a full React + webpack application, not a publishable library. `yarn install --ignore-scripts` in `vendor/td-kwj-webgpu-msm/` is required; Vite resolves `@celo/bls12377js`, `mustache`, `bigint-crypto-utils`, `bigint-buffer`, `@noble/curves`, `big-integer` from the vendored tree's node_modules.
- Webpack-style `import wgsl from './foo.template.wgsl'` raw imports required a custom Vite plugin (in `harness/vite.config.ts`).
- Node `assert` / `crypto` / `Buffer` built-ins required `vite-plugin-node-polyfills`.
- Shim is split: `adapters/penumbra-webgpu/shim.js` (executable, re-exports `compute_msm`) + `shim.d.ts` (types) — the `.js` prevents tsc from chasing into the vendored React app's tsconfig.

### Jolt's `msm_i128` has a u64 magnitude cap

- Despite the name, the function has `debug_assert!(abs(s) <= u64::MAX)`. Scalars must fit in signed 64-bit magnitude stored in `i128` containers. Makes sense given Jolt's actual witness polys are u8/u16/u32/u64.

### Vectors are gitignored

- `harness/public/vectors/*.bin` can reach hundreds of MB at 2^20+ sizes. Regenerate from the repo with `node bench/gen-vectors.mjs 10 12 14 16 18 20` (BN254) and `node bench/gen-vectors-bls12_377.mjs 10 12 14` (BLS12-377).

---

## Running

### Node bench (WASM libs)

```bash
npm install                                               # one-time: root + harness
node bench/gen-vectors.mjs 10 12 14 16 18                 # one-time: regenerate BN254 vectors
node bench/node-bench.mjs                                 # defaults: 4 threads, k in [12,14,16,18]
THREADS=8 node bench/node-bench.mjs barretenberg,arkworks-threaded,constantine-threaded 14,16,18,20
```

### Browser harness (all libs)

```bash
npm run dev      # starts Vite
# open http://localhost:5173/          — full lib picker
# open http://localhost:5173/webgpu.html — WebGPU page with u32-add smoke + per-kernel probes
```

### Re-building individual adapters

Each adapter has a README with exact toolchain versions + build recipe. Summary:

| Adapter                      | Tooling                                                      |
| ---------------------------- | ------------------------------------------------------------ |
| `arkworks/`                  | `wasm-pack 0.14.0`, stable Rust                              |
| `arkworks-threaded/`         | `wasm-pack 0.14.0`, Rust **nightly** + rust-src              |
| `barretenberg/`              | Local `aztec-packages` checkout + `wasi-sdk 25` + `cmake`    |
| `constantine/`               | `Nim 2.2.8` + `Emscripten 5.0.4`                             |
| `constantine-threaded/`      | Same + `patch_futexes.py`                                    |
| `gnark/`                     | `go@1.25`                                                    |
| `jolt-msm-i128-threaded/`    | Rust **nightly**, wasm-pack, `a16z/arkworks-algebra@dev/twist-shout` |
| `icme-webgpu/`               | Rust stable + wasm-pack + `RUSTFLAGS="-C target-feature=+simd128"` |
| `penumbra-webgpu/`           | `(cd vendor/td-kwj-webgpu-msm && yarn install --ignore-scripts)` |

---

## Acknowledgements

This harness bundles prior work from (uncommitted, source-only):

- **arkworks-rs/algebra** (Apache-2.0 / MIT)
- **a16z/jolt** + **a16z/arkworks-algebra** fork (MIT / Apache-2.0)
- **mratsim/constantine** (Apache-2.0 / MIT)
- **Consensys/gnark-crypto** (Apache-2.0)
- **ICME-Lab/msm-webgpu** (Apache-2.0 / MIT) — run_webgpu_msm_bytes entry point added locally
- **z-prize/2022-entries/mitschabaude** (MIT) — BN254 port added locally
- **td-kwj-zp2023/webgpu-msm-bls12-377** (MIT) — ZPrize 2023 winner, used as-is
- **AztecProtocol/aztec-packages** (Apache-2.0) — barretenberg C++ source, one new `bench_c_bind.cpp` file added locally (not upstreamed)

Third-party runtimes: `@kmamal/gpu` (Google Dawn wrapper), `vite-plugin-node-polyfills`, `wasm-bindgen-rayon`.
