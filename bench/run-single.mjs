// Single-lib, single-(or few-)size benchmark driver.
//
// Usage (run from project root):
//   node bench/run-single.mjs [libId] [sizeK1] [sizeK2] ...
//
// Examples:
//   node bench/run-single.mjs barretenberg 10
//   node bench/run-single.mjs arkworks 10 12 14
//   node bench/run-single.mjs constantine 16
//
// libId must be one of the ids in harness/src/registry.ts:
//   barretenberg, arkworks, mitschabaude, gnark-crypto, constantine,
//   icme-webgpu, penumbra-webgpu, zkmopro-metal.
//
// Safety guarantees (these are enforced even if the adapter/GPU hangs):
//   - OVERALL 90s wall-clock cap: whole script force-exits if exceeded.
//   - 15s cap on lib.init() (soft — Promise.race against the init promise).
//   - 5s cap on each individual lib.msm() call (soft — Promise.race).
//   - Only ONE browser page, closed at the end. No checkbox / button DOM
//     driving — benchmark is invoked by importing the adapter module
//     directly via the dev server.
//   - Vite dev server is spawned and SIGKILL'd on exit.
//
// Notes on soft caps:
//   Promise.race with a setTimeout cannot actually cancel a synchronous
//   WASM call that's blocking the JS thread. The overall wall-clock cap is
//   the only true hard stop. For WebGPU libs, a driver hang on Apple
//   Silicon can in principle still freeze the compositor; if that is a
//   concern, pass a non-WebGPU libId.

import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const ROOT = '/Users/zac/ecc-tests';
const PORT = 5173;

const [, , LIB_ID_RAW, ...sizeArgs] = process.argv;
const LIB_ID = LIB_ID_RAW ?? 'barretenberg';
const SIZE_KS = sizeArgs.length ? sizeArgs.map(Number) : [10];

const TRIALS = 3;
const WARMUP = 1;
const PER_MSM_CAP_MS = 5_000;
const INIT_CAP_MS = 15_000;
const OVERALL_CAP_MS = 90_000;

console.error(`[bench] lib=${LIB_ID} sizeKs=[${SIZE_KS.join(',')}] trials=${TRIALS} warmup=${WARMUP}`);
console.error(`[bench] caps: per-msm=${PER_MSM_CAP_MS}ms per-init=${INIT_CAP_MS}ms overall=${OVERALL_CAP_MS}ms`);

// ---- hard overall kill switch ------------------------------------------
let forceExitFired = false;
const overallKill = setTimeout(() => {
  forceExitFired = true;
  console.error(`[bench] !! OVERALL CAP ${OVERALL_CAP_MS}ms — force-exiting`);
  process.exit(2);
}, OVERALL_CAP_MS);
overallKill.unref();

// ---- child process cleanup ---------------------------------------------
let vite;
function killVite() {
  if (!vite) return;
  try { vite.kill('SIGTERM'); } catch {}
  setTimeout(() => { try { vite.kill('SIGKILL'); } catch {} }, 300).unref();
}
process.on('SIGINT', () => { killVite(); process.exit(130); });
process.on('SIGTERM', () => { killVite(); process.exit(143); });

// ---- wait for vite -----------------------------------------------------
async function waitForPort(port, timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(`http://localhost:${port}/`, { signal: AbortSignal.timeout(500) });
      if (r.ok) return;
    } catch {}
    await sleep(200);
  }
  throw new Error(`vite did not start on :${port} within ${timeoutMs}ms`);
}

// ---- spawn vite --------------------------------------------------------
vite = spawn('npm', ['-w', 'harness', 'run', 'dev', '--', '--port', String(PORT), '--host', '127.0.0.1'], {
  cwd: ROOT,
  stdio: ['ignore', 'pipe', 'pipe'],
});
vite.stdout.on('data', (d) => process.stderr.write(`[vite] ${d}`));
vite.stderr.on('data', (d) => process.stderr.write(`[vite!] ${d}`));

let report;
try {
  await waitForPort(PORT);
  console.error('[bench] vite ready');

  const browser = await chromium.launch({
    headless: true,
    args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-angle=metal'],
  });

  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(10_000);
    page.on('pageerror', (e) => console.error(`[pageerror] ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') console.error(`[browser ${m.type()}] ${m.text()}`);
    });

    await page.goto(`http://localhost:${PORT}`, { waitUntil: 'load' });

    // Drive the benchmark by importing the adapter module directly from the
    // dev server inside the page. No DOM clicking — the whole UI is skipped.
    report = await page.evaluate(
      async ({ libId, sizeKs, trials, warmup, perMsmCapMs, initCapMs }) => {
        function withTimeout(p, ms, label) {
          return new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error(`${label} > ${ms}ms (soft cap)`)), ms);
            p.then(
              (v) => { clearTimeout(timer); resolve(v); },
              (e) => { clearTimeout(timer); reject(e); },
            );
          });
        }
        function median(xs) {
          if (!xs.length) return NaN;
          const s = [...xs].sort((a, b) => a - b);
          const m = s.length >> 1;
          return s.length & 1 ? s[m] : (s[m - 1] + s[m]) / 2;
        }

        const registry = await import('/src/registry.ts');
        const vectorsMod = await import('/src/vectors.ts');
        const lib = registry.libs.find((l) => l.id === libId);
        if (!lib) {
          return {
            fatal: `unknown lib "${libId}". known: ${registry.libs.map((l) => l.id).join(', ')}`,
          };
        }
        const libMeta = { id: lib.id, name: lib.name, curve: lib.curve, backend: lib.backend };

        const available = await lib.available();
        if (!available) {
          return { lib: libMeta, available: false, note: 'lib.available() returned false (blocked or missing runtime feature)' };
        }

        try {
          await withTimeout(lib.init(), initCapMs, 'init');
        } catch (e) {
          return { lib: libMeta, available: true, initError: String(e.message || e) };
        }

        const sizeResults = [];
        for (const k of sizeKs) {
          const size = 1 << k;
          let vectors;
          try {
            const vecP = lib.curve === 'BLS12-377'
              ? Promise.resolve(vectorsMod.generateVectorsBls12_377(size))
              : vectorsMod.loadOrGenerateVectorsBn254(size);
            vectors = await withTimeout(vecP, 10_000, `vectors(2^${k})`);
          } catch (e) {
            sizeResults.push({ k, size, vectorError: String(e.message || e) });
            break;
          }

          const times = [];
          let abortReason = null;

          for (let t = 0; t < warmup + trials; t++) {
            const t0 = performance.now();
            try {
              await withTimeout(lib.msm(vectors), perMsmCapMs, `msm(2^${k}, trial ${t})`);
            } catch (e) {
              abortReason = String(e.message || e);
              break;
            }
            const dt = performance.now() - t0;
            if (t >= warmup) times.push(dt);
            if (dt > perMsmCapMs) { abortReason = `trial ${t} took ${dt.toFixed(0)}ms > ${perMsmCapMs}ms`; break; }
          }

          const entry = { k, size, trials: times };
          if (times.length) {
            entry.medianMs = median(times);
            entry.throughputPtsPerS = Math.round(size / (entry.medianMs / 1000));
          }
          if (abortReason) entry.abortReason = abortReason;
          sizeResults.push(entry);
          if (abortReason) break;
        }

        return { lib: libMeta, available: true, sizes: sizeResults };
      },
      { libId: LIB_ID, sizeKs: SIZE_KS, trials: TRIALS, warmup: WARMUP, perMsmCapMs: PER_MSM_CAP_MS, initCapMs: INIT_CAP_MS },
    );
  } finally {
    try { await browser.close(); } catch {}
  }
} catch (e) {
  console.error(`[bench] FATAL: ${e.message}`);
  report = { fatal: String(e.message || e) };
} finally {
  clearTimeout(overallKill);
  killVite();
  if (!forceExitFired) {
    await sleep(300);
  }
}

console.log('\n=== RESULT ===');
console.log(JSON.stringify(report, null, 2));
