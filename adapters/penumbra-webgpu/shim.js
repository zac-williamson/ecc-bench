// Thin shim around the td-kwj ZPrize 2023 webgpu-msm-bls12-377 submission.
// Written as .js (not .ts) so tsc doesn't dive through this re-export into
// the vendored React/webpack app, which has its own tsconfig + dep tree that
// won't pass this harness's strict typecheck. Types for this module are
// declared in shim.d.ts; Vite serves this .js at runtime.
export { compute_msm } from '../../vendor/td-kwj-webgpu-msm/src/submission/submission';
