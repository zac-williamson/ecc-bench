#!/usr/bin/env bash
# Build the BN254 G1 MSM shim for constantine as a browser-friendly WASM module.
#
# Prereqs (one-time, per-user):
#   - Nim 2.2.8 via choosenim:
#       curl https://nim-lang.org/choosenim/init.sh -sSf | sh
#       export PATH="$HOME/.nimble/bin:$PATH"
#   - Emscripten (emcc) on PATH (tested: 5.0.4, e.g. `brew install emscripten`).
#   - vendor/constantine cloned at the repo root (already done in this repo).

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CONSTANTINE_DIR="${SCRIPT_DIR}/../../vendor/constantine"
NIMCACHE_DIR="${SCRIPT_DIR}/nimcache_wasm"
NIM_LIB="$(dirname "$(command -v nim)")/../lib"

if [ ! -d "${CONSTANTINE_DIR}" ]; then
  echo "error: ${CONSTANTINE_DIR} missing. git clone --depth 1 https://github.com/mratsim/constantine ${CONSTANTINE_DIR}"
  exit 1
fi

echo "==> Nim: emit C for wasm32"
rm -rf "${NIMCACHE_DIR}"
(
  cd "${CONSTANTINE_DIR}"
  nim c --cc:clang --cpu:wasm32 --os:any \
    -d:release -d:CTT_ASM=false -d:CTT_32 \
    --mm:arc -d:useMalloc --panics:on -d:noSignalHandler \
    --tlsEmulation:off --threads:off \
    --noMain --app:staticlib --nimMainPrefix:ctt_init_ \
    --path:. --compileOnly \
    --nimcache:"${NIMCACHE_DIR}" \
    "${SCRIPT_DIR}/ctt_bn254_msm.nim"
)

echo "==> emcc: link to ES module wasm"
(
  cd "${NIMCACHE_DIR}"
  emcc \
    -I"${NIM_LIB}" \
    -I"${SCRIPT_DIR}" \
    -O3 -w -fno-strict-aliasing \
    -Wno-incompatible-pointer-types \
    -Wno-implicit-function-declaration \
    -s EXPORTED_FUNCTIONS='["_ctt_msm_bn254_g1","_malloc","_free","_ctt_init_NimMain"]' \
    -s INITIAL_MEMORY=67108864 -s ALLOW_MEMORY_GROWTH=1 \
    -s MODULARIZE=1 -s EXPORT_ES6=1 -s EXPORT_NAME=createConstantineModule \
    -s ENVIRONMENT=web,worker \
    -s EXPORTED_RUNTIME_METHODS='["HEAPU8","ccall","cwrap"]' \
    --no-entry \
    -o "${SCRIPT_DIR}/ctt_bn254_msm.mjs" \
    *.c
)

echo "==> Done: ${SCRIPT_DIR}/ctt_bn254_msm.mjs + ctt_bn254_msm.wasm"
ls -la "${SCRIPT_DIR}"/ctt_bn254_msm.*
