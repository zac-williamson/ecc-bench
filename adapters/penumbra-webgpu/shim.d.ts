// Type declaration for the penumbra-webgpu shim. Exists so tsc stops here
// and doesn't dive into the vendored React/webpack app at
// vendor/td-kwj-webgpu-msm/, which has its own tsconfig / dep tree and will
// not typecheck cleanly against the harness's strict settings.
//
// Vite serves `shim.ts` at runtime (the actual re-export from the vendor
// submission source). tsc prefers this `.d.ts` over the `.ts` when resolving
// `import('./shim')`.

export declare function compute_msm(
  baseAffinePoints: Uint8Array,
  scalars: Uint8Array,
  log_result?: boolean,
): Promise<{ x: bigint; y: bigint }>;
