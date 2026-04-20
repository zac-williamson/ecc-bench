import { libs } from './registry';
import { runBench, resultsEqual } from './runner';
import { loadOrGenerateVectorsBn254, generateVectorsBls12_377 } from './vectors';
import type { Curve, MsmInput, TrialResult } from './types';

const SIZE_EXPONENTS = [10, 12, 14, 16, 17, 18, 19, 20, 21];

const app = document.getElementById('app')!;
app.innerHTML = `
  <fieldset>
    <legend>Curve (for vector generation)</legend>
    <label><input type="radio" name="curve" value="BN254" checked> BN254 (default)</label>
    <label><input type="radio" name="curve" value="BLS12-377"> BLS12-377</label>
    <div class="notes">Runner will skip libraries whose curve does not match the selected curve.</div>
  </fieldset>
  <fieldset>
    <legend>Libraries</legend>
    ${libs.map((l) => `
      <label>
        <input type="checkbox" name="lib" value="${l.id}" ${l.id === 'arkworks' ? 'checked' : ''}>
        <strong>${l.name}</strong>
        <code>[${l.curve} · ${l.backend}]</code>
        ${l.notes ? `<div class="notes">${l.notes}</div>` : ''}
      </label><br>
    `).join('')}
  </fieldset>
  <fieldset>
    <legend>Sizes (2^k)</legend>
    ${SIZE_EXPONENTS.map((k) => `
      <label><input type="checkbox" name="size" value="${k}" ${k === 10 ? 'checked' : ''}> 2^${k}</label>
    `).join(' ')}
    <div class="notes">Vectors are loaded from /vectors/bn254-2p{k}.bin if present (see bench/gen-vectors.mjs). Falls back to pure-TS bigint generation (~1s at 2^14, ~30s at 2^18).</div>
  </fieldset>
  <div class="controls">
    <label>Warmup: <input id="warmup" type="number" value="1" min="0" style="width:4em"></label>
    <label>Trials: <input id="trials" type="number" value="5" min="1" style="width:4em"></label>
    <button id="run">Run</button>
    <button id="export" disabled>Export CSV</button>
  </div>
  <h2>Results</h2>
  <table id="results">
    <thead>
      <tr><th>Library</th><th>Size</th><th>Median (ms)</th><th>MAD (ms)</th><th>Throughput (pts/s)</th><th>Match</th><th>Status</th></tr>
    </thead>
    <tbody></tbody>
  </table>
`;

const results: TrialResult[] = [];

async function run() {
  const libIds = [...document.querySelectorAll<HTMLInputElement>('input[name=lib]:checked')].map((e) => e.value);
  const sizeKs = [...document.querySelectorAll<HTMLInputElement>('input[name=size]:checked')].map((e) => +e.value);
  const curve: Curve = (document.querySelector<HTMLInputElement>('input[name=curve]:checked')?.value ?? 'BN254') as Curve;
  const warmup = +(document.getElementById('warmup') as HTMLInputElement).value;
  const trials = +(document.getElementById('trials') as HTMLInputElement).value;
  const tbody = document.querySelector<HTMLElement>('#results tbody')!;
  tbody.innerHTML = '';
  results.length = 0;

  for (const k of sizeKs) {
    const size = 1 << k;
    const vectorsRow = appendRow(tbody, '(generating vectors)', size, 'running');
    const t0 = performance.now();
    let vectors: MsmInput;
    try {
      vectors = curve === 'BLS12-377' ? generateVectorsBls12_377(size) : await loadOrGenerateVectorsBn254(size);
    } catch (e) {
      vectorsRow.cells[6].textContent = `vector gen failed: ${(e as Error).message}`;
      vectorsRow.className = 'status-error';
      continue;
    }
    vectorsRow.cells[2].textContent = (performance.now() - t0).toFixed(0);
    vectorsRow.cells[6].textContent = 'ok';
    vectorsRow.className = 'status-ok';

    let reference: Uint8Array | undefined;

    for (const libId of libIds) {
      const lib = libs.find((l) => l.id === libId)!;
      const row = appendRow(tbody, lib.name, size, 'running');
      if (lib.curve !== vectors.curve) {
        row.cells[6].textContent = `skipped: ${lib.curve} vectors not available`;
        row.className = 'status-unavailable';
        continue;
      }
      try {
        if (!(await lib.available())) {
          row.cells[6].textContent = 'unavailable';
          row.className = 'status-unavailable';
          continue;
        }
        await lib.init();
        const res = await runBench({ lib, vectors, warmup, trials });
        results.push(res);
        if (res.error) {
          row.cells[6].textContent = `error: ${res.error}`;
          row.className = 'status-error';
          continue;
        }
        row.cells[2].textContent = res.median.toFixed(2);
        row.cells[3].textContent = res.mad.toFixed(2);
        row.cells[4].textContent = (size / (res.median / 1000)).toFixed(0);
        if (!reference) {
          reference = res.result;
          row.cells[5].textContent = '(reference)';
        } else {
          row.cells[5].textContent = resultsEqual(reference, res.result) ? '✓' : '✗ MISMATCH';
          if (!resultsEqual(reference, res.result)) row.className = 'status-error';
        }
        row.cells[6].textContent = 'ok';
        if (!row.className) row.className = 'status-ok';
      } catch (e) {
        row.cells[6].textContent = `error: ${(e as Error).message}`;
        row.className = 'status-error';
      }
    }
  }
  (document.getElementById('export') as HTMLButtonElement).disabled = results.length === 0;
}

function appendRow(tbody: HTMLElement, lib: string, size: number, status: string): HTMLTableRowElement {
  const row = document.createElement('tr');
  row.className = `status-${status}`;
  row.innerHTML = `<td>${lib}</td><td>${size}</td><td>…</td><td>…</td><td>…</td><td>—</td><td>${status}</td>`;
  tbody.appendChild(row);
  return row;
}

function exportCsv() {
  const lines = ['lib,size,median_ms,mad_ms,throughput_pts_per_s,trials_ms'];
  for (const r of results) {
    lines.push([r.libId, r.size, r.median.toFixed(3), r.mad.toFixed(3), (r.size / (r.median / 1000)).toFixed(0), r.trials.map((t) => t.toFixed(3)).join('|')].join(','));
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `msm-bench-${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

document.getElementById('run')!.addEventListener('click', () => { void run(); });
document.getElementById('export')!.addEventListener('click', exportCsv);
