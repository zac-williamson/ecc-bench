import type { MsmLib, MsmInput } from '../types';
// Vite `?url` asset imports: wasm_exec.js is a classic script that assigns
// `globalThis.Go`, and gnark-msm.wasm is the standard-Go (GOOS=js GOARCH=wasm)
// build of adapters/gnark/main.go.
import wasmExecUrl from '../../../adapters/gnark/wasm_exec.js?url';
import wasmUrl from '../../../adapters/gnark/gnark-msm.wasm?url';

/*
 * gnark-crypto adapter (Go → stdlib wasm).
 *
 * Build path (see adapters/gnark/main.go):
 *   GOOS=js GOARCH=wasm go build -trimpath -ldflags="-s -w" \
 *     -o gnark-msm.wasm ./adapters/gnark
 *
 * Note: TinyGo 0.40.1 + gnark-crypto v0.20.1 fails to compile because
 * gnark-crypto's internal/parallel package calls `sync.WaitGroup.Go`
 * (a Go 1.25 stdlib addition) that TinyGo's vendored stdlib does not yet
 * provide. Hence we use the stdlib Go toolchain + wasm_exec.js instead.
 *
 * Memory interchange: wasm_exec.js's js.CopyBytesToGo / CopyBytesToJS
 * copy bytes between JS Uint8Arrays and Go []byte slices. The Go side
 * registers a single global function `gnarkMsm(points, scalars, size)`
 * which returns a Uint8Array(64) of [x_le || y_le].
 */

interface GoConstructor {
  new (): {
    importObject: WebAssembly.Imports;
    run(instance: WebAssembly.Instance): Promise<void>;
  };
}

declare global {
  // eslint-disable-next-line no-var
  var Go: GoConstructor | undefined;
  // eslint-disable-next-line no-var
  var gnarkMsm: ((points: Uint8Array, scalars: Uint8Array, size: number) => Uint8Array) | undefined;
}

let initPromise: Promise<void> | null = null;

async function loadWasmExecScript(): Promise<void> {
  if (typeof globalThis.Go === 'function') return;
  // Fetch wasm_exec.js as text and evaluate it. This is equivalent to injecting
  // a <script> tag but works in both browser and worker contexts and avoids
  // depending on a DOM document being present.
  const res = await fetch(wasmExecUrl);
  if (!res.ok) throw new Error(`failed to fetch wasm_exec.js: ${res.status}`);
  const src = await res.text();
  // The file is an IIFE that assigns `globalThis.Go`. Running it via
  // `new Function` keeps it out of module strict-mode scoping issues and
  // executes with `globalThis` as the binding target for bare assignments.
  new Function(src)();
  if (typeof globalThis.Go !== 'function') {
    throw new Error('wasm_exec.js did not define globalThis.Go');
  }
}

async function doInit(): Promise<void> {
  await loadWasmExecScript();
  const GoCtor = globalThis.Go;
  if (!GoCtor) throw new Error('Go constructor missing after wasm_exec.js load');
  const go = new GoCtor();
  const res = await fetch(wasmUrl);
  if (!res.ok) throw new Error(`failed to fetch gnark-msm.wasm: ${res.status}`);
  const bytes = await res.arrayBuffer();
  const { instance } = await WebAssembly.instantiate(bytes, go.importObject);
  // go.run resolves when the Go program exits. main() in our adapter blocks
  // forever on `select {}`, so we intentionally do not await this promise.
  // We swallow its eventual rejection (e.g. on dispose) to avoid unhandled
  // rejections in the browser console.
  void go.run(instance).catch(() => {});
  // Poll briefly for the global to appear. main() runs synchronously up to
  // the blocking `select {}`, so this is effectively immediate.
  const deadline = Date.now() + 2000;
  while (typeof globalThis.gnarkMsm !== 'function') {
    if (Date.now() > deadline) {
      throw new Error('gnarkMsm global not registered by wasm module');
    }
    await new Promise((r) => setTimeout(r, 0));
  }
}

export const gnarkLib: MsmLib = {
  id: 'gnark-crypto',
  name: 'gnark-crypto (Go → WASM)',
  curve: 'BN254',
  backend: 'wasm',
  notes:
    'Standard Go toolchain (GOOS=js GOARCH=wasm) + wasm_exec.js. ' +
    'TinyGo currently cannot build gnark-crypto v0.20.1 (internal/parallel uses sync.WaitGroup.Go, Go 1.25+).',
  async available() {
    return true;
  },
  async init() {
    if (!initPromise) initPromise = doInit();
    await initPromise;
  },
  async msm({ points, scalars, size }: MsmInput) {
    if (!initPromise) initPromise = doInit();
    await initPromise;
    const fn = globalThis.gnarkMsm;
    if (!fn) throw new Error('gnark adapter: gnarkMsm not registered');
    return fn(points, scalars, size);
  },
};
