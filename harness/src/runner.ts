import type { MsmLib, MsmInput, TrialResult } from './types';
import { median, mad } from './stats';

export interface RunOptions {
  lib: MsmLib;
  vectors: MsmInput;
  warmup: number;
  trials: number;
  onTrial?: (ms: number, i: number) => void;
}

export async function runBench(opts: RunOptions): Promise<TrialResult> {
  const { lib, vectors, warmup, trials, onTrial } = opts;
  const ms: number[] = [];
  let result: Uint8Array | undefined;
  try {
    for (let i = 0; i < warmup; i++) await lib.msm(vectors);
    for (let i = 0; i < trials; i++) {
      const t0 = performance.now();
      result = await lib.msm(vectors);
      const t = performance.now() - t0;
      ms.push(t);
      onTrial?.(t, i);
    }
  } catch (e) {
    return {
      libId: lib.id,
      size: vectors.size,
      trials: ms,
      median: NaN,
      mad: NaN,
      error: (e as Error).message,
    };
  }
  return {
    libId: lib.id,
    size: vectors.size,
    trials: ms,
    median: median(ms),
    mad: mad(ms),
    result,
  };
}

export function resultsEqual(a: Uint8Array | undefined, b: Uint8Array | undefined): boolean {
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
