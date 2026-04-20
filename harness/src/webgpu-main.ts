// Dedicated WebGPU-only entry. Two cards, one button per lib, one size at a
// time. Each button: warmup + 1 timed trial. Result written to the DOM.
//
// No automation, no loops, no batching — user clicks when they want. If
// the browser's GPU process hangs, close the tab.

import { icmeWebgpuLib } from './libs/icme-webgpu';
import { penumbraWebgpuLib } from './libs/penumbra-webgpu';
import { loadOrGenerateVectorsBn254, generateVectorsBls12_377 } from './vectors';
import { runProbe, PROBE_NAMES, type ProbeName } from './probes/registry';

const warnEl = document.getElementById('warn')!;
const gpuInfoEl = document.getElementById('gpu-info')!;

async function checkWebGpu() {
  const nav = globalThis.navigator as Navigator & { gpu?: unknown };
  const win = globalThis as unknown as {
    isSecureContext?: boolean;
    crossOriginIsolated?: boolean;
  };
  const diag: string[] = [];
  diag.push(`URL:                  ${location.href}`);
  diag.push(`userAgent:            ${nav?.userAgent ?? '(undefined)'}`);
  diag.push(`isSecureContext:      ${win.isSecureContext}`);
  diag.push(`crossOriginIsolated:  ${win.crossOriginIsolated}`);
  diag.push(`typeof navigator:     ${typeof nav}`);
  diag.push(`typeof navigator.gpu: ${typeof nav?.gpu}`);
  diag.push(`navigator.gpu:        ${nav?.gpu ? '[object GPU]' : String(nav?.gpu)}`);

  if (!nav?.gpu) {
    diag.push('');
    diag.push('navigator.gpu is missing. Most common causes on Chrome/Edge:');
    diag.push('  1. Browser older than 113. Check chrome://version.');
    diag.push('  2. WebGPU disabled in chrome://flags/#enable-unsafe-webgpu. Set to Enabled.');
    diag.push('  3. GPU blocklisted. Open chrome://gpu and search for "WebGPU" — if it says');
    diag.push('     "Disabled" or "Software only", that\'s your answer.');
    diag.push('  4. Enterprise policy disabling WebGPU.');
    diag.push('  5. Page loaded via an IP other than localhost/127.0.0.1 over http.');
    diag.push('');
    diag.push('In DevTools console: try `navigator.gpu` — if undefined, issue is in the browser, not this page.');
    gpuInfoEl.innerHTML = `<pre class="error">${diag.join('\n')}</pre>`;
    return false;
  }

  try {
    const adapter = await (nav.gpu as GPU).requestAdapter();
    if (!adapter) {
      diag.push('');
      diag.push('adapter = null — browser has WebGPU but no adapter is available.');
      gpuInfoEl.innerHTML = `<pre class="error">${diag.join('\n')}</pre>`;
      return false;
    }
    const info = (adapter as unknown as { info?: Record<string, string> }).info ?? {};
    diag.push('');
    diag.push(`adapter.info.vendor:       ${info.vendor ?? '(empty)'}`);
    diag.push(`adapter.info.architecture: ${info.architecture ?? '(empty)'}`);
    diag.push(`adapter.info.device:       ${info.device ?? '(empty)'}`);
    diag.push(`adapter.info.description:  ${info.description ?? '(empty)'}`);
    gpuInfoEl.innerHTML = `<pre class="ok">${diag.join('\n')}</pre>`;
    return true;
  } catch (e) {
    diag.push('');
    diag.push(`adapter probe threw: ${(e as Error).message}`);
    gpuInfoEl.innerHTML = `<pre class="error">${diag.join('\n')}</pre>`;
    return false;
  }
}

function setRunning(button: HTMLButtonElement, resultEl: HTMLElement, message: string) {
  button.disabled = true;
  resultEl.className = 'result';
  resultEl.textContent = message;
}

function setResult(button: HTMLButtonElement, resultEl: HTMLElement, ok: boolean, text: string) {
  button.disabled = false;
  resultEl.className = ok ? 'result ok' : 'result error';
  resultEl.textContent = text;
}

function toHex(u8: Uint8Array, n = 16) {
  return Array.from(u8.slice(0, n), (b) => b.toString(16).padStart(2, '0')).join('');
}

async function runIcme() {
  const sizeK = +((document.getElementById('icme-size') as HTMLSelectElement).value);
  const button = document.getElementById('icme-run') as HTMLButtonElement;
  const resultEl = document.getElementById('icme-result')!;
  const size = 1 << sizeK;

  setRunning(button, resultEl, `loading vectors 2^${sizeK} (N=${size})…`);
  try {
    const vectors = await loadOrGenerateVectorsBn254(size);
    setRunning(button, resultEl, `init (wasm + WGSL pipeline compile, one-time warmup)…`);
    if (!(await icmeWebgpuLib.available())) {
      setResult(button, resultEl, false, 'unavailable');
      return;
    }
    await icmeWebgpuLib.init();

    setRunning(button, resultEl, `running MSM at 2^${sizeK}…`);
    const t0 = performance.now();
    const out = await icmeWebgpuLib.msm(vectors);
    const dt = performance.now() - t0;

    const throughput = Math.round(size / (dt / 1000));
    setResult(
      button,
      resultEl,
      true,
      `OK · 2^${sizeK}: ${dt.toFixed(1)} ms · ${throughput.toLocaleString()} pts/s\noutput[0..16]: ${toHex(out)}`,
    );
  } catch (e) {
    setResult(button, resultEl, false, `ERROR: ${(e as Error).message ?? String(e)}`);
  }
}

async function runPenumbra() {
  const sizeK = +((document.getElementById('penumbra-size') as HTMLSelectElement).value);
  const button = document.getElementById('penumbra-run') as HTMLButtonElement;
  const resultEl = document.getElementById('penumbra-result')!;
  const size = 1 << sizeK;

  setRunning(button, resultEl, `loading BLS12-377 vectors 2^${sizeK} (N=${size})…`);
  try {
    // Prefer pre-generated file; fall back to on-the-fly bigint gen.
    let vectors;
    try {
      const res = await fetch(`/vectors/bls12_377-2p${sizeK}.bin`);
      if (!res.ok) throw new Error(`fetch failed ${res.status}`);
      const buf = new Uint8Array(await res.arrayBuffer());
      const expected = size * 96 + size * 32;
      if (buf.byteLength !== expected) throw new Error(`size mismatch: ${buf.byteLength} != ${expected}`);
      const points = buf.subarray(0, size * 96);
      const scalars = buf.subarray(size * 96);
      vectors = { curve: 'BLS12-377' as const, size, points, scalars };
    } catch {
      setRunning(button, resultEl, `pre-gen not found; generating BLS12-377 vectors 2^${sizeK} in browser (slow)…`);
      vectors = generateVectorsBls12_377(size);
    }

    setRunning(button, resultEl, `init (may take several seconds on first run — WGSL pipeline compile)…`);
    if (!(await penumbraWebgpuLib.available())) {
      setResult(button, resultEl, false, 'unavailable');
      return;
    }
    await penumbraWebgpuLib.init();

    setRunning(button, resultEl, `running MSM at 2^${sizeK}…`);
    const t0 = performance.now();
    const out = await penumbraWebgpuLib.msm(vectors);
    const dt = performance.now() - t0;

    const throughput = Math.round(size / (dt / 1000));
    setResult(
      button,
      resultEl,
      true,
      `OK · 2^${sizeK}: ${dt.toFixed(1)} ms · ${throughput.toLocaleString()} pts/s\noutput[0..16]: ${toHex(out)}`,
    );
  } catch (e) {
    setResult(button, resultEl, false, `ERROR: ${(e as Error).message ?? String(e)}`);
  }
}

async function runAddTwo() {
  const button = document.getElementById('addtwo-run') as HTMLButtonElement;
  const resultEl = document.getElementById('addtwo-result')!;
  const a = Number((document.getElementById('addtwo-a') as HTMLInputElement).value) | 0;
  const b = Number((document.getElementById('addtwo-b') as HTMLInputElement).value) | 0;

  setRunning(button, resultEl, 'requesting adapter + device…');
  try {
    const gpu = (navigator as unknown as { gpu?: GPU }).gpu;
    if (!gpu) { setResult(button, resultEl, false, 'navigator.gpu missing'); return; }
    const adapter = await gpu.requestAdapter();
    if (!adapter) { setResult(button, resultEl, false, 'no adapter'); return; }
    const device = await adapter.requestDevice();

    const WGSL = `
      @group(0) @binding(0) var<storage, read_write> data: array<u32, 3>;
      @compute @workgroup_size(1) fn main() { data[2] = data[0] + data[1]; }
    `;
    setRunning(button, resultEl, 'compiling shader…');
    const shader = device.createShaderModule({ code: WGSL });
    // Surface any compile errors explicitly; otherwise a bad WGSL is silent.
    const compInfo = await shader.getCompilationInfo?.();
    for (const m of compInfo?.messages ?? []) {
      if (m.type === 'error') throw new Error(`WGSL compile error: ${m.message}`);
    }

    setRunning(button, resultEl, 'creating buffers + pipeline…');
    const storage = device.createBuffer({
      size: 12,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST,
    });
    const readback = device.createBuffer({
      size: 12,
      usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(storage, 0, new Uint32Array([a >>> 0, b >>> 0, 0]).buffer);

    const pipeline = device.createComputePipeline({
      layout: 'auto',
      compute: { module: shader, entryPoint: 'main' },
    });
    const bindGroup = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer: storage } }],
    });

    setRunning(button, resultEl, 'dispatching (1 workgroup)…');
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginComputePass();
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.dispatchWorkgroups(1);
    pass.end();
    encoder.copyBufferToBuffer(storage, 0, readback, 0, 12);
    device.queue.submit([encoder.finish()]);

    setRunning(button, resultEl, 'awaiting queue + mapping readback…');
    await readback.mapAsync(GPUMapMode.READ);
    const out = new Uint32Array(readback.getMappedRange().slice(0));
    readback.unmap();

    storage.destroy();
    readback.destroy();
    (device as unknown as { destroy?: () => void }).destroy?.();

    const expected = (a >>> 0) + (b >>> 0);
    const ok = out[2] === expected;
    setResult(
      button,
      resultEl,
      ok,
      ok
        ? `OK · ${a} + ${b} = ${out[2]} (computed on GPU) · raw buffer: [${out[0]}, ${out[1]}, ${out[2]}]`
        : `FAIL · ${a} + ${b} expected ${expected}, got ${out[2]} · raw buffer: [${out[0]}, ${out[1]}, ${out[2]}]`,
    );
  } catch (e) {
    setResult(button, resultEl, false, `ERROR: ${(e as Error).message ?? String(e)}`);
  }
}

async function runKernelProbe(name: ProbeName) {
  const button = document.getElementById(`probe-${name}-run`) as HTMLButtonElement;
  const resultEl = document.getElementById(`probe-${name}-result`)!;

  setRunning(button, resultEl, `starting probe '${name}' (N=16, workgroup_size=1, 5s cap)…`);
  try {
    const result = await runProbe(name, {
      onLog: (s) => {
        // Live log into the result div so the user sees progress before the
        // final settle. Each line is appended on its own row.
        resultEl.textContent = `running ${name}… ${s}`;
      },
    });
    const logLines = result.logs.length > 0 ? `\nlogs:\n  ${result.logs.join('\n  ')}` : '';
    const preview = result.outputPreview ? `\noutput[0..32]: ${result.outputPreview}` : '';
    const header = `${result.status.toUpperCase()} · ${name} · ${result.elapsedMs.toFixed(1)} ms`;
    const err = result.error ? `\n${result.error}` : '';
    setResult(button, resultEl, result.status === 'ok', `${header}${err}${preview}${logLines}`);
  } catch (e) {
    setResult(button, resultEl, false, `ERROR: ${(e as Error).message ?? String(e)}`);
  }
}

(async () => {
  const ok = await checkWebGpu();
  if (!ok) {
    warnEl.style.display = 'block';
    warnEl.textContent = 'WebGPU unavailable. Buttons will error immediately.';
  }
  document.getElementById('addtwo-run')!.addEventListener('click', () => void runAddTwo());
  document.getElementById('icme-run')!.addEventListener('click', () => void runIcme());
  document.getElementById('penumbra-run')!.addEventListener('click', () => void runPenumbra());

  for (const name of PROBE_NAMES) {
    const btn = document.getElementById(`probe-${name}-run`);
    if (btn) {
      btn.addEventListener('click', () => void runKernelProbe(name));
    }
  }
})();
