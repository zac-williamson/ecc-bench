// Debug: just load the harness, click run for one small size, capture everything.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { writeFileSync } from 'node:fs';

const PORT = 5173;

async function waitForPort(port) {
  for (let i = 0; i < 300; i++) {
    try { const r = await fetch(`http://localhost:${port}/`, { signal: AbortSignal.timeout(500) }); if (r.ok) return; } catch {}
    await sleep(200);
  }
  throw new Error('vite did not start');
}

const vite = spawn('npm', ['-w', 'harness', 'run', 'dev', '--', '--port', String(PORT)], {
  cwd: '/Users/zac/ecc-tests',
  stdio: ['ignore', 'pipe', 'pipe'],
});
vite.stdout.on('data', (d) => process.stderr.write(`[vite] ${d}`));
vite.stderr.on('data', (d) => process.stderr.write(`[vite!] ${d}`));

try {
  await waitForPort(PORT);

  // First, verify vectors are served
  const vectorResp = await fetch(`http://localhost:${PORT}/vectors/bn254-2p10.bin`);
  console.error(`[debug] vectors fetch: ${vectorResp.status}, bytes=${vectorResp.ok ? (await vectorResp.clone().arrayBuffer()).byteLength : 'N/A'}`);

  const browser = await chromium.launch({
    headless: true,
    args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-angle=metal'],
  });

  const page = await browser.newPage();
  page.on('console', (m) => console.error(`[browser ${m.type()}] ${m.text()}`));
  page.on('pageerror', (e) => console.error(`[pageerror] ${e.message}\n${e.stack}`));
  page.on('requestfailed', (r) => console.error(`[reqfailed] ${r.url()} ${r.failure()?.errorText}`));

  await page.goto(`http://localhost:${PORT}`, { waitUntil: 'load' });
  await page.waitForSelector('#run');
  console.error('[debug] page loaded');

  // Config: only arkworks, only 2^10, 1 warmup, 1 trial
  await page.$$eval('input[name=lib]', (els) => els.forEach((e) => { e.checked = false; }));
  await page.$$eval('input[name=size]', (els) => els.forEach((e) => { e.checked = false; }));
  await page.locator(`input[name=lib][value="arkworks"]`).check();
  await page.locator(`input[name=size][value="10"]`).check();
  await page.fill('#warmup', '0');
  await page.fill('#trials', '1');

  console.error('[debug] clicking run');
  await page.click('#run');

  // Watch for 10 seconds, log state every second
  for (let i = 0; i < 15; i++) {
    await sleep(1000);
    const rows = await page.$$eval('#results tbody tr', (rs) =>
      rs.map((r) => ({ cls: r.className, cells: [...r.cells].map((c) => c.textContent.trim()) })),
    );
    console.error(`[debug] t+${i + 1}s: rows=${rows.length}`);
    for (const r of rows) console.error(`  [${r.cls}] ${r.cells.join(' | ')}`);
    if (rows.length >= 2 && rows.every((r) => !r.cls.includes('running'))) {
      console.error('[debug] done');
      break;
    }
  }

  // Final dump
  const html = await page.content();
  writeFileSync('/tmp/bench-debug-page.html', html);
  await page.screenshot({ path: '/tmp/bench-debug.png', fullPage: true });
  console.error('[debug] html -> /tmp/bench-debug-page.html, screenshot -> /tmp/bench-debug.png');

  await browser.close();
} finally {
  vite.kill('SIGTERM');
  await sleep(300);
  try { vite.kill('SIGKILL'); } catch {}
}
