#!/usr/bin/env python3
"""
Post-process Nim-emitted C for Constantine's futexes_linux.nim so it compiles
under Emscripten. Constantine's futex implementation uses the raw Linux
`syscall(SYS_futex, ...)` ABI, which Emscripten does NOT provide. Emscripten
ships an SAB-aware `emscripten_futex_wait(addr, val, timeout_ms)` /
`emscripten_futex_wake(addr, count)` API that is the drop-in equivalent.

We also stub out topology_linux.nim's /sys/devices/system/cpu file scanning,
which would otherwise try to touch MEMFS with no siblings info at runtime.
"""
import os
import sys
import re
import glob

NIMCACHE = sys.argv[1]

# Nim inlines futexes_linux's sysFutex at call sites, so the syscall(202, ...)
# invocations live inside the importers (threadpool.nim.c and
# ec_multi_scalar_mul_parallel.nim.c), not inside a standalone futexes_linux.c.
FUTEX_IMPORTER_GLOBS = [
    os.path.join(NIMCACHE, "*threadpool*.nim.c"),
    os.path.join(NIMCACHE, "*multi_scalar_mul_parallel*.nim.c"),
]

# --- futex patch -----------------------------------------------------------
# The emitted C contains something like:
#   static N_INLINE(NI32, sysFutex__...)(void* futexAddr_p0, NU32 operation_p1,
#                                         NU32 expected_p2, ...) {
#       result = syscall(((NI) 202), futexAddr_p0, operation_p1, ...);
#   }
# We replace the syscall(...) call with a dispatch based on `operation`
# (128 = FUTEX_WAIT_PRIVATE, 129 = FUTEX_WAKE_PRIVATE) routed to
# emscripten_futex_wait / emscripten_futex_wake.

EMSCRIPTEN_FUTEX_SHIM = r"""
/* --- emscripten futex compat shim (auto-injected by patch_futexes.py) --- */
#include <math.h>           /* for INFINITY */
#include <emscripten/threading.h>
static int ctt_emscripten_futex_dispatch(void* addr, unsigned int op,
                                          unsigned int expected) {
  /* FUTEX_WAIT_PRIVATE = 128, FUTEX_WAKE_PRIVATE = 129 (see futexes_linux.nim) */
  if (op == 128u) {
    return (int)emscripten_futex_wait(addr, (double)expected, INFINITY);
  } else if (op == 129u) {
    return (int)emscripten_futex_wake(addr, (int)expected);
  }
  return 0;
}
/* ------------------------------------------------------------------------ */
"""

SYSCALL_CALL_RE = re.compile(
    r"syscall\(\s*\(\(NI\)\s*202\)\s*,\s*([^,]+?)\s*,\s*([^,]+?)\s*,\s*([^,]+?)\s*,"
    r"[^;]*?\)"
)

def patch_futex(path):
    with open(path, "r") as f:
        src = f.read()

    original = src

    if "ctt_emscripten_futex_dispatch" not in src:
        # Inject shim right after the last #include block (safe location).
        # Find the first `#include ` and append the shim after the includes block.
        m = list(re.finditer(r"^#include [^\n]+\n", src, flags=re.MULTILINE))
        if m:
            insert_at = m[-1].end()
            src = src[:insert_at] + EMSCRIPTEN_FUTEX_SHIM + src[insert_at:]
        else:
            src = EMSCRIPTEN_FUTEX_SHIM + src

    # Replace syscall(NR_Futex=202, addr, op, expected, ...) invocation(s).
    def _repl(m):
        addr, op, expected = m.group(1), m.group(2), m.group(3)
        return f"ctt_emscripten_futex_dispatch((void*)({addr}), (unsigned)({op}), (unsigned)({expected}))"

    new_src, count = SYSCALL_CALL_RE.subn(_repl, src)
    if count == 0:
        print(f"  warning: no syscall(202,...) site matched in {path}", file=sys.stderr)
    else:
        print(f"  patched {count} futex syscall site(s) in {os.path.basename(path)}")
    src = new_src

    if src != original:
        with open(path, "w") as f:
            f.write(src)


# --- topology patch --------------------------------------------------------
# topology_linux.nim tries to fopen("/sys/devices/system/cpu/...") in a loop.
# Under emscripten MEMFS those paths don't exist, and the function returns
# early. That's harmless for our use case because we pass an explicit
# numThreads to Threadpool.new(). But the emitted C also calls get_nprocs()
# from <sys/sysinfo.h>. Emscripten DOES implement get_nprocs()
# (returns emscripten_num_logical_cores()), so no patch is required there.
# We leave topology_linux.nim.c alone.

def main():
    targets = []
    for g in FUTEX_IMPORTER_GLOBS:
        targets.extend(glob.glob(g))
    if not targets:
        print("error: no futex-importing .nim.c files found", file=sys.stderr)
        sys.exit(1)
    patched_any = False
    for fp in targets:
        with open(fp, "r") as f:
            if "syscall" not in f.read():
                continue
        patched_any = True
        patch_futex(fp)
    if not patched_any:
        print("warning: no syscall() calls found in futex importers", file=sys.stderr)

if __name__ == "__main__":
    main()
