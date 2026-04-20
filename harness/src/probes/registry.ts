/**
 * Probe registry: maps probe name to its dynamic import + runner.
 *
 * Each probe file `./probe-<name>.ts` (written by other agents) exports:
 *
 *   export const probe = {
 *     name: '<name>',
 *     description: string,
 *     templatePath: string,   // relative to vendor/.../submission/
 *     run: (ctx: ProbeContext) => Promise<ProbeResult>,
 *   };
 *
 * `runProbe(name)` takes care of:
 *   - acquiring the shared GPU device (lazily, only on first call)
 *   - building a ProbeContext (log buffer, timeout, N=16, bls12_377 params)
 *   - wrapping probe.run in runWithTimeout (default 5000ms)
 *   - returning a uniform ProbeResult whether the probe returns, errors, or
 *     hits the wall-clock cap.
 */

import {
  getSharedDevice,
  runWithTimeout,
  isTimeout,
  type ProbeContext,
  type ProbeResult,
} from './framework';
import { bls12_377 } from './bls12-377-params';

// Only kernels actually invoked by vendor/td-kwj-webgpu-msm/.../submission.ts
// are listed. gen-csr-precompute, compute-row-ptr, preagg1, preagg2 live in
// miscellaneous/wgsl/ and are dead code in the current pipeline — probing
// them tests nothing on the crash path, so they're removed.
export const PROBE_NAMES = [
  'convert-points', // convert_point_coords_and_decompose_scalars
  'transpose',      // transpose_serial — 64 threads atomic-contending
  'smvp',           // smvp_bls12_377 — primary suspect (register pressure)
  'bpr',            // bpr — bucket reduction chain
] as const;
export type ProbeName = (typeof PROBE_NAMES)[number];

const DEFAULT_TIMEOUT_MS = 5000;
const DEFAULT_N = 16;

/**
 * The contract other agents follow. Minimal structural type — keeps us loose
 * if they add extra fields on the `probe` object.
 */
interface ProbeModule {
  probe: {
    name: string;
    description: string;
    templatePath: string;
    run: (ctx: ProbeContext) => Promise<ProbeResult>;
  };
}

// Vite crawls this glob pattern at build time and yields one entry per
// matching probe-<name>.ts file. Lazy mode (no `eager: true`) means each
// match is a `() => Promise<module>` — we only fetch a probe when its
// button is clicked. Probe files that don't exist yet simply won't appear
// in the map; runProbe() then returns a helpful error.
const PROBE_GLOB = import.meta.glob<ProbeModule>('./probe-*.ts');

const PROBE_LOADERS: Partial<Record<ProbeName, () => Promise<ProbeModule>>> = (() => {
  const out: Partial<Record<ProbeName, () => Promise<ProbeModule>>> = {};
  for (const [path, loader] of Object.entries(PROBE_GLOB)) {
    // path is like './probe-convert-points.ts'
    const m = /^\.\/probe-(.+)\.ts$/.exec(path);
    if (!m) continue;
    const name = m[1] as ProbeName;
    if ((PROBE_NAMES as readonly string[]).includes(name)) {
      out[name] = loader;
    }
  }
  return out;
})();

export interface RunProbeOptions {
  timeoutMs?: number;
  /** Extra log sink — the registry already collects into the result's logs. */
  onLog?: (s: string) => void;
  n?: number;
}

export async function runProbe(
  name: ProbeName,
  opts: RunProbeOptions = {},
): Promise<ProbeResult> {
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const n = opts.n ?? DEFAULT_N;
  const logs: string[] = [];
  const logLine = (s: string) => {
    logs.push(s);
    opts.onLog?.(s);
  };
  const t0 = performance.now();

  // Step 1: load the probe module via Vite's glob. Build-time crawl resolves
  // all `./probe-*.ts` files; runtime lookup is a simple map read.
  const loader = PROBE_LOADERS[name];
  if (!loader) {
    return {
      name,
      status: 'error',
      elapsedMs: performance.now() - t0,
      error: `no loader registered for probe: ${name}`,
      logs,
    };
  }
  let mod: ProbeModule;
  try {
    mod = await loader();
  } catch (e) {
    return {
      name,
      status: 'error',
      elapsedMs: performance.now() - t0,
      error: `failed to load probe module: ${(e as Error).message ?? String(e)}`,
      logs,
    };
  }

  if (!mod.probe || typeof mod.probe.run !== 'function') {
    return {
      name,
      status: 'error',
      elapsedMs: performance.now() - t0,
      error: `probe module ./probe-${name}.ts does not export a valid probe.run`,
      logs,
    };
  }

  // Step 2: acquire device. Do this *inside* the timeout envelope so a
  // hanging requestAdapter/requestDevice is surfaced as a timeout rather
  // than a hang of this function.
  const outcome = await runWithTimeout(
    async () => {
      logLine('requesting GPU device…');
      const device = await getSharedDevice();
      logLine('device acquired; entering probe.run');
      const ctx: ProbeContext = {
        device,
        logLine,
        timeoutMs,
        n,
        bls12_377,
      };
      return mod.probe.run(ctx);
    },
    timeoutMs,
    `probe:${name}`,
  );

  const elapsedMs = performance.now() - t0;

  if (isTimeout(outcome)) {
    return {
      name,
      status: 'timeout',
      elapsedMs,
      error: `timed out after ${timeoutMs}ms`,
      logs,
    };
  }

  // The probe returned a fully-formed result. Merge any logs it didn't push
  // through logLine (probes using logLine get captured here; probes building
  // their own logs array remain intact).
  const result = outcome as ProbeResult;
  const mergedLogs = result.logs && result.logs.length > 0 ? result.logs : logs;
  return {
    ...result,
    elapsedMs: result.elapsedMs || elapsedMs,
    logs: mergedLogs,
  };
}
