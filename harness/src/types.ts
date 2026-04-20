export type Curve = 'BN254' | 'BLS12-377' | 'BLS12-381';
export type Backend = 'wasm' | 'webgpu' | 'metal' | 'js';

export interface MsmInput {
  curve: Curve;
  size: number;
  points: Uint8Array;
  scalars: Uint8Array;
}

export interface MsmLib {
  id: string;
  name: string;
  curve: Curve;
  backend: Backend;
  notes?: string;
  available(): Promise<boolean>;
  init(): Promise<void>;
  msm(input: MsmInput): Promise<Uint8Array>;
  dispose?(): Promise<void>;
}

export interface TrialResult {
  libId: string;
  size: number;
  trials: number[];
  median: number;
  mad: number;
  result?: Uint8Array;
  error?: string;
}
