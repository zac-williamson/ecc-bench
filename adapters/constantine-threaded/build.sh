#!/usr/bin/env bash
# Multi-threaded BN254 G1 MSM for constantine, compiled to WASM with
# emscripten pthreads (USE_PTHREADS=1 / SharedArrayBuffer + Atomics).
#
# Prereqs (same as the single-threaded build at ../constantine/build.sh):
#   - Nim 2.2.8 via choosenim (export PATH="$HOME/.nimble/bin:$PATH")
#   - Emscripten 5.0.4+ on PATH (brew install emscripten)
#   - vendor/constantine cloned at the repo root
#
# Output: ctt_bn254_msm_threaded.{mjs,wasm} (+ .worker artifacts emscripten may emit).

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CONSTANTINE_DIR="${SCRIPT_DIR}/../../vendor/constantine"
NIMCACHE_DIR="${SCRIPT_DIR}/nimcache_wasm"
# Resolve Nim lib dir. `nim dump` prints the compiler's own lib path which
# works whether `nim` is a symlink (choosenim) or the raw binary.
NIM_LIB=""
NIM_BIN="$(command -v nim)"
if [ -n "${NIM_BIN}" ] && [ -f "$(dirname "${NIM_BIN}")/../lib/nimbase.h" ]; then
  NIM_LIB="$(cd "$(dirname "${NIM_BIN}")/../lib" && pwd)"
fi
if [ -z "${NIM_LIB}" ]; then
  # choosenim layout: ~/.choosenim/toolchains/nim-X.Y.Z/lib
  for cand in "$HOME/.choosenim/toolchains/"*/lib; do
    [ -f "${cand}/nimbase.h" ] && NIM_LIB="${cand}" && break
  done
fi
if [ -z "${NIM_LIB}" ] || [ ! -f "${NIM_LIB}/nimbase.h" ]; then
  echo "error: could not locate Nim lib dir (nimbase.h)" >&2
  exit 1
fi
echo "==> NIM_LIB=${NIM_LIB}"

if [ ! -d "${CONSTANTINE_DIR}" ]; then
  echo "error: ${CONSTANTINE_DIR} missing. git clone --depth 1 https://github.com/mratsim/constantine ${CONSTANTINE_DIR}"
  exit 1
fi

echo "==> Nim: emit C for wasm32 (threaded, --os:linux to pick futex/barrier backends)"
rm -rf "${NIMCACHE_DIR}"
(
  cd "${CONSTANTINE_DIR}"
  # --os:linux selects futexes_linux + topology_linux + barriers_posix.
  # We post-process the emitted futex shim below to call emscripten's
  # __wasi_futex equivalents instead of raw linux syscall(SYS_futex,...).
  nim c --cc:clang --cpu:wasm32 --os:linux \
    -d:release -d:CTT_ASM=false -d:CTT_32 \
    --mm:arc -d:useMalloc --panics:on -d:noSignalHandler \
    --tlsEmulation:off --threads:on \
    --noMain --app:staticlib --nimMainPrefix:ctt_init_ \
    --path:. --compileOnly --forceBuild:on \
    --nimcache:"${NIMCACHE_DIR}" \
    "${SCRIPT_DIR}/ctt_bn254_msm.nim"
)

echo "==> Patch emitted C: replace linux syscall futex with emscripten_futex_wait/wake"
python3 "${SCRIPT_DIR}/patch_futexes.py" "${NIMCACHE_DIR}"

echo "==> emcc: link to pthreaded ES module wasm"
(
  cd "${NIMCACHE_DIR}"
  emcc \
    -I"${NIM_LIB}" \
    -I"${SCRIPT_DIR}" \
    -O3 -w -fno-strict-aliasing \
    -pthread \
    -Wno-incompatible-pointer-types \
    -Wno-implicit-function-declaration \
    -s USE_PTHREADS=1 \
    -s PTHREAD_POOL_SIZE=8 \
    -s EXPORTED_FUNCTIONS='["_ctt_msm_bn254_g1","_malloc","_free","_ctt_init_NimMain"]' \
    -s INITIAL_MEMORY=134217728 -s ALLOW_MEMORY_GROWTH=1 \
    -s MODULARIZE=1 -s EXPORT_ES6=1 -s EXPORT_NAME=createConstantineThreadedModule \
    -s ENVIRONMENT=node,web,worker \
    -s EXPORTED_RUNTIME_METHODS='["HEAPU8","ccall","cwrap"]' \
    --no-entry \
    -o "${SCRIPT_DIR}/ctt_bn254_msm_threaded.mjs" \
    *.c
)

echo "==> Done: ${SCRIPT_DIR}/ctt_bn254_msm_threaded.mjs + ctt_bn254_msm_threaded.wasm"
ls -la "${SCRIPT_DIR}"/ctt_bn254_msm_threaded.*
