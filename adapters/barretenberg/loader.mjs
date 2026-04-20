// Minimal Node.js loader for barretenberg's wasi-threads WASM.
//
// Why a bespoke loader?
// bb.js ships a complete loader, but it layers comlink + msgpack on top of
// the WASM, which we don't need (and which interferes with measuring raw
// algorithm cost). This loader is ~200 LOC and implements just enough of
// WASI preview1 + the bb env imports + wasi:thread-spawn to run barretenberg
// on Node with N worker threads, then exposes `call(name, ...args)` to invoke
// arbitrary WASM_EXPORT functions directly.
//
// Based on the import contract documented in:
//   @aztec/bb.js >= v3: dest/node/barretenberg_wasm/barretenberg_wasm_base/index.js
//                       dest/node/barretenberg_wasm/barretenberg_wasm_main/index.js

import { readFile } from 'node:fs/promises';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const WASM_PAGE = 64 * 1024;

/** Helper: convert signed wasm i32 return to unsigned ptr. */
const u32 = (v) => v >>> 0;

/** Decode C string (null-terminated) from WASM memory at `addr`. */
function cstr(mem, addr) {
  const bytes = new Uint8Array(mem.buffer, addr);
  let end = 0;
  while (bytes[end] !== 0) end++;
  return new TextDecoder().decode(bytes.subarray(0, end));
}

/**
 * Build the standard bb env + wasi_snapshot_preview1 imports.
 * `onThreadSpawn(arg)` is called when main thread's wasi:thread-spawn fires.
 * Returning the thread-id that was spawned.
 */
function buildImports(memory, { onThreadSpawn, numThreads, logger = () => {} }) {
  const memStore = {};
  return {
    wasi_snapshot_preview1: {
      random_get: (out, length) => {
        const mem = new Uint8Array(memory.buffer);
        const rand = crypto.randomBytes(length);
        mem.set(rand, u32(out));
        return 0;
      },
      clock_time_get: (_a1, _a2, out) => {
        const view = new DataView(memory.buffer);
        view.setBigUint64(u32(out), BigInt(Date.now()) * 1_000_000n, true);
        return 0;
      },
      proc_exit: (code) => {
        throw new Error(`proc_exit(${code})`);
      },
      // Minimal no-op stubs for anything else wasi-libc might pull in.
      fd_close: () => 0,
      fd_seek: () => 0,
      fd_write: (_fd, iovs, iovs_len, nwritten) => {
        // Collect + print what was written (useful for C++ panics); report full length.
        const view = new DataView(memory.buffer);
        const mem = new Uint8Array(memory.buffer);
        let total = 0;
        const parts = [];
        for (let i = 0; i < iovs_len; i++) {
          const p = view.getUint32(iovs + i * 8, true);
          const l = view.getUint32(iovs + i * 8 + 4, true);
          parts.push(new TextDecoder().decode(mem.subarray(p, p + l)));
          total += l;
        }
        view.setUint32(u32(nwritten), total, true);
        const s = parts.join('');
        if (s.length > 0) process.stderr.write(s);
        return 0;
      },
      fd_fdstat_get: () => 0,
      fd_prestat_get: () => 8, // WASI_EBADF — no preopened dirs
      fd_prestat_dir_name: () => 8,
      environ_get: () => 0,
      environ_sizes_get: (cp, bp) => {
        const view = new DataView(memory.buffer);
        view.setUint32(u32(cp), 0, true);
        view.setUint32(u32(bp), 0, true);
        return 0;
      },
    },
    wasi: {
      'thread-spawn': (arg) => onThreadSpawn(u32(arg)),
    },
    env: {
      logstr: (addr) => {
        const s = cstr(new Uint8Array(memory.buffer), u32(addr));
        logger(s);
      },
      throw_or_abort_impl: (addr) => {
        const s = cstr(new Uint8Array(memory.buffer), u32(addr));
        throw new Error(`bb throw_or_abort: ${s}`);
      },
      get_data: (keyAddr, outAddr) => {
        const key = cstr(new Uint8Array(memory.buffer), u32(keyAddr));
        const data = memStore[key];
        if (!data) return;
        new Uint8Array(memory.buffer).set(data, u32(outAddr));
      },
      set_data: (keyAddr, dataAddr, dataLen) => {
        const key = cstr(new Uint8Array(memory.buffer), u32(keyAddr));
        const slice = new Uint8Array(memory.buffer, u32(dataAddr), dataLen).slice();
        memStore[key] = slice;
      },
      env_hardware_concurrency: () => numThreads,
      memory,
    },
  };
}

// ------------------------- Worker (child thread) side -------------------------

if (!isMainThread && workerData?.kind === 'bb-pthread-worker') {
  const { wasmBytes, memory, numThreads } = workerData;
  // Child thread: no `thread-spawn` will be called from within (only main spawns).
  const imports = buildImports(memory, {
    onThreadSpawn: () => {
      throw new Error('child thread attempted to spawn a thread');
    },
    numThreads,
  });
  const { instance } = await WebAssembly.instantiate(wasmBytes, imports);
  parentPort.on('message', (m) => {
    if (m?.cmd === 'wasi_thread_start') {
      // Kick off the child thread's wasi_thread_start entrypoint.
      try {
        instance.exports.wasi_thread_start(m.threadId, m.arg);
      } catch (e) {
        // Thread finished (either normally via unwind, or panic).
      }
      parentPort.postMessage({ done: true, threadId: m.threadId });
    }
  });
  parentPort.postMessage({ ready: true });
}

// ------------------------- Main thread API -------------------------

export async function loadBarretenbergThreaded(wasmPath, { threads = 4, logger } = {}) {
  const wasmBytes = await readFile(wasmPath);

  // Shared memory. Initial 16 pages (1 MiB), max ~4 GiB (wasm32 cap).
  const memory = new WebAssembly.Memory({
    initial: 256, // 16 MiB
    maximum: 32768, // 2 GiB
    shared: true,
  });

  // Spawn N worker threads (pre-initialized so thread-spawn is O(1)).
  const workerUrl = fileURLToPath(import.meta.url);
  const workers = [];
  for (let i = 0; i < threads; i++) {
    const w = new Worker(workerUrl, {
      workerData: { kind: 'bb-pthread-worker', wasmBytes, memory, numThreads: threads + 1 },
    });
    await new Promise((resolve, reject) => {
      w.once('message', (m) => (m?.ready ? resolve() : reject(new Error('worker not ready'))));
      w.once('error', reject);
    });
    workers.push(w);
  }

  let nextWorker = 0;
  let nextTid = 1;
  const imports = buildImports(memory, {
    onThreadSpawn: (arg) => {
      const tid = nextTid++;
      const w = workers[nextWorker++ % workers.length];
      w.postMessage({ cmd: 'wasi_thread_start', threadId: tid, arg });
      return tid;
    },
    numThreads: threads + 1,
    logger: logger ?? (() => {}),
  });

  const { instance } = await WebAssembly.instantiate(wasmBytes, imports);
  if (typeof instance.exports._initialize === 'function') {
    instance.exports._initialize();
  }

  const call = (name, ...args) => {
    const fn = instance.exports[name];
    if (!fn) throw new Error(`wasm export missing: ${name}`);
    return u32(fn(...args));
  };
  const getMemory = () => new Uint8Array(memory.buffer);

  const destroy = async () => {
    await Promise.all(workers.map((w) => w.terminate()));
  };

  return { call, memory, getMemory, exports: instance.exports, destroy, threads };
}
