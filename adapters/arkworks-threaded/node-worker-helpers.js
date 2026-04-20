// Node-compatible replacement for wasm-bindgen-rayon's workerHelpers.no-bundler.js.
//
// After running `wasm-pack build`, copy this file over
//   pkg/snippets/wasm-bindgen-rayon-*/src/workerHelpers.no-bundler.js
// to make the package usable in Node via `node:worker_threads` while staying
// compatible with browser Workers.
//
// This file is also valid as the Worker entry module in both environments.

// ---- Detect environment -----------------------------------------------------
const IS_NODE =
  typeof process !== 'undefined' &&
  process.versions != null &&
  process.versions.node != null;

// ---- Worker-side bootstrap --------------------------------------------------
// Browser Worker path: `self` is a DedicatedWorkerGlobalScope.
// Node worker_threads path: `parentPort` is provided by `node:worker_threads`.
// In Node we transfer the shared wasm module+memory+receiver via `workerData`
// because `postMessage` cannot structured-clone a `WebAssembly.Memory`.

if (IS_NODE) {
  (async () => {
    const { parentPort, isMainThread, workerData } = await import('node:worker_threads');
    if (isMainThread || parentPort == null) return; // main thread, not a worker
    if (workerData == null || workerData.type !== 'wasm_bindgen_worker_init') return;
    const data = workerData;
    const pkg = await import(data.mainJS);
    await pkg.default({ module_or_path: data.module, memory: data.memory });
    parentPort.postMessage({ type: 'wasm_bindgen_worker_ready' });
    pkg.wbg_rayon_start_worker(data.receiver);
  })();
} else {
  const waitForMsgType = (target, type) =>
    new Promise((resolve) => {
      target.addEventListener('message', function onMsg({ data }) {
        if (data == null || data.type !== type) return;
        target.removeEventListener('message', onMsg);
        resolve(data);
      });
    });
  waitForMsgType(self, 'wasm_bindgen_worker_init').then(async (data) => {
    const pkg = await import(data.mainJS);
    await pkg.default(data.module, data.memory);
    postMessage({ type: 'wasm_bindgen_worker_ready' });
    pkg.wbg_rayon_start_worker(data.receiver);
  });
}

// Keep workers alive so they aren't GC'd (Firefox bug workaround).
let _workers;

// ---- Main-thread spawn entry point -----------------------------------------
export async function startWorkers(module, memory, builder) {
  if (builder.numThreads() === 0) {
    throw new Error('num_threads must be > 0.');
  }

  const workerInit = {
    type: 'wasm_bindgen_worker_init',
    module,
    memory,
    receiver: builder.receiver(),
    mainJS: builder.mainJS(),
  };

  if (IS_NODE) {
    const { Worker } = await import('node:worker_threads');
    const here = new URL(import.meta.url);
    _workers = await Promise.all(
      Array.from({ length: builder.numThreads() }, () => {
        return new Promise((resolve, reject) => {
          const worker = new Worker(here, { workerData: workerInit });
          worker.once('message', (msg) => {
            if (msg && msg.type === 'wasm_bindgen_worker_ready') resolve(worker);
            else reject(new Error('unexpected worker message: ' + JSON.stringify(msg)));
          });
          worker.once('error', reject);
        });
      }),
    );
  } else {
    _workers = await Promise.all(
      Array.from({ length: builder.numThreads() }, async () => {
        const scriptBlob = await fetch(import.meta.url).then((r) => r.blob());
        const url = URL.createObjectURL(scriptBlob);
        const worker = new Worker(url, { type: 'module' });
        worker.postMessage(workerInit);
        await new Promise((resolve) => {
          worker.addEventListener('message', function onMsg({ data }) {
            if (data == null || data.type !== 'wasm_bindgen_worker_ready') return;
            worker.removeEventListener('message', onMsg);
            resolve();
          });
        });
        URL.revokeObjectURL(url);
        return worker;
      }),
    );
  }
  builder.build();
}
