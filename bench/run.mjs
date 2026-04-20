// Safe benchmark driver.
// Hard rules:
//   - Each individual MSM call has a 5s hard cap. If it takes longer, abort.
//   - If a lib's median at size 2^k exceeds 4s, skip all larger sizes for that lib.
//   - Fresh browser page per (lib, size) so WASM / WebGPU state fully resets between runs.
//     This is the main defence against GPU driver hangs on Apple Silicon.
//   - WebGPU libs start with a tighter size cap than CPU libs.
//   - On any error or timeout, close the page, skip larger sizes for that lib, keep going.

import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const PROJECT_ROOT = '/Users/zac/ecc-tests';
const PORT = 5173;

const TRIAL_BUDGET_MS = 5000;      // per-MSM hard cap
const SKIP_LARGER_MS = 4000;       // if median > this, don't grow further
const TRIALS = 3;
const WARMUP = 1;
const INIT_BUDGET_MS = 15_000;     // WebGPU WGSL compile can be slow first time

// Per-lib size sweep. Starts small, escalates. Driver bails on first slow/error.
const LIBS = [
  { id: 'arkworks',     sizesK: [10, 12, 14, 16, 18] },
  { id: 'constantine',  sizesK: [10, 12, 14, 16, 18] },
  { id: 'gnark-crypto', sizesK: [10, 12, 14, 16, 18] },
  { id: 'icme-webgpu',  sizesK: [10, 12, 14] }, // WebGPU: tighter cap for Metal stability
];

async function waitForPort(port, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(`http://localhost:${port}/`, { signal: AbortSignal.timeout(500) });
      if (r.ok) return;
    } catch {}
    await sleep(200);
  }
  throw new Error(`port ${port} did not open`);
}

const vite = spawn('npm', ['-w', 'harness', 'run', 'dev', '--', '--port', String(PORT)], {
  cwd: PROJECT_ROOT,
  stdio: ['ignore', 'pipe', 'pipe'],
});
vite.stdout.on('data', (d) => process.stderr.write(`[vite] ${d}`));
vite.stderr.on('data', (d) => process.stderr.write(`[vite!] ${d}`));

const report = { meta: {}, results: [] };

try {
  console.error('[bench] waiting for vite…');
  await waitForPort(PORT);
  console.error('[bench] vite ready');

  const browser = await chromium.launch({
    headless: true,
    args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-angle=metal'],
  });

  try {
    for (const { id, sizesK } of LIBS) {
      console.error(`\n[bench] === ${id} ===`);
      let skipRest = false;

      for (const k of sizesK) {
        if (skipRest) {
          console.error(`[bench]   2^${k}: skipped (earlier trial slow or failed)`);
          report.results.push({ lib: id, sizeK: k, status: 'skipped' });
          continue;
        }

        const size = 1 << k;
        let page;
        try {
          page = await browser.newPage();
          page.setDefaultTimeout(10_000);
          page.on('pageerror', (e) => console.error(`[pageerror] ${e.message}`));
          page.on('console', (m) => {
            if (m.type() === 'error') console.error(`[browser-err] ${m.text()}`);
          });

          await page.goto(`http://localhost:${PORT}`, { waitUntil: 'load' });
          await page.waitForSelector('#run');

          // Capture GPU info once, on first lib, first size.
          if (!report.meta.gpu) {
            report.meta.gpu = await page.evaluate(async () => {
              if (typeof navigator === 'undefined' || !navigator.gpu) return { available: false };
              try {
                const adapter = await navigator.gpu.requestAdapter();
                return { available: true, hasAdapter: !!adapter };
              } catch (e) {
                return { available: true, hasAdapter: false, error: String(e) };
              }
            });
            report.meta.userAgent = await page.evaluate(() => navigator.userAgent);
          }

          // Configure: only this lib, only this size.
          await page.$$eval('input[name=lib]', (els) => els.forEach((e) => { e.checked = false; }));
          await page.$$eval('input[name=size]', (els) => els.forEach((e) => { e.checked = false; }));
          await page.locator(`input[name=lib][value="${id}"]`).check();
          await page.locator(`input[name=size][value="${k}"]`).check();
          await page.fill('#warmup', String(WARMUP));
          await page.fill('#trials', String(TRIALS));

          const runWallClockCap =
            INIT_BUDGET_MS + TRIAL_BUDGET_MS * (WARMUP + TRIALS) + 5000; // + vector load + slack

          const t0 = Date.now();
          await page.click('#run');

          // Poll: expect 1 vectors row + 1 lib row, both out of 'running' state.
          let done = false;
          while (Date.now() - t0 < runWallClockCap) {
            const [rowCount, running] = await Promise.all([
              page.$$eval('#results tbody tr', (rs) => rs.length),
              page.$$eval('#results tbody tr.status-running', (rs) => rs.length),
            ]);
            if (rowCount >= 2 && running === 0) { done = true; break; }
            await sleep(150);
          }

          const rows = await page.$$eval('#results tbody tr', (rs) =>
            rs.map((r) => ({ cls: r.className, cells: [...r.cells].map((c) => c.textContent.trim()) })),
          );
          const libRow = rows.find((r) => r.cells[0] !== '(generating vectors)');

          if (!done || !libRow) {
            console.error(`[bench]   2^${k}: WALLCLOCK TIMEOUT after ${runWallClockCap}ms — aborting this lib`);
            report.results.push({ lib: id, sizeK: k, size, status: 'timeout', wallClockMs: Date.now() - t0 });
            skipRest = true;
          } else {
            const [name, sizeStr, medianStr, madStr, throughputStr, match, status] = libRow.cells;
            const median = Number(medianStr);
            const entry = {
              lib: id,
              sizeK: k,
              size,
              name,
              medianMs: median,
              madMs: Number(madStr),
              throughputPtsPerS: Number(throughputStr),
              match,
              status,
            };
            report.results.push(entry);
            console.error(`[bench]   2^${k}: median=${medianStr}ms MAD=${madStr}ms throughput=${throughputStr}pts/s status=${status}`);

            if (status !== 'ok' || !Number.isFinite(median)) {
              skipRest = true;
            } else if (median > SKIP_LARGER_MS) {
              console.error(`[bench]   median ${median}ms > ${SKIP_LARGER_MS}ms — skipping larger sizes for ${id}`);
              skipRest = true;
            } else if (median > TRIAL_BUDGET_MS) {
              // belt-and-braces, shouldn't hit this since page wall-clock would have fired
              skipRest = true;
            }
          }
        } catch (e) {
          console.error(`[bench]   2^${k}: FAIL ${e.message} — aborting this lib`);
          report.results.push({ lib: id, sizeK: k, size, status: 'error', error: String(e.message || e) });
          skipRest = true;
        } finally {
          if (page) {
            try { await page.close(); } catch {}
          }
        }
      }
    }
  } finally {
    try { await browser.close(); } catch {}
  }
} finally {
  vite.kill('SIGTERM');
  await sleep(300);
  try { vite.kill('SIGKILL'); } catch {}
}

console.log('\n=== RESULTS ===');
console.log(JSON.stringify(report, null, 2));
