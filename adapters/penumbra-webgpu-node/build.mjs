// Bundle vendor/td-kwj-webgpu-msm/src/submission/submission.ts into a single
// ESM file that Node (24+) can import. Resolves:
//   - TypeScript source (via esbuild)
//   - Raw-loaded `.template.wgsl` / `.wgsl` imports (esbuild `text` loader)
//   - Vendor npm deps from the td-kwj node_modules (nodePaths)
//   - Node built-ins (assert, crypto, Buffer) — left external, provided by Node.
//
// Output: adapters/penumbra-webgpu-node/submission.bundle.mjs
//
// Run:
//   node adapters/penumbra-webgpu-node/build.mjs

import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { writeFileSync } from 'node:fs';

const HERE = dirname(fileURLToPath(import.meta.url));
const VENDOR = resolve(HERE, '../../vendor/td-kwj-webgpu-msm');
const ENTRY = resolve(VENDOR, 'src/submission/submission.ts');
const OUT = resolve(HERE, 'submission.bundle.mjs');

// Write a tiny re-export shim so esbuild bundles the named export correctly.
const SHIM = resolve(HERE, '.build-entry.mjs');
writeFileSync(
  SHIM,
  `export { compute_msm } from ${JSON.stringify(ENTRY)};\n`,
);

await build({
  entryPoints: [SHIM],
  outfile: OUT,
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node20',
  // Raw-loaded WGSL templates — esbuild's `text` loader inlines them as strings.
  loader: { '.wgsl': 'text' },
  // tsc-style resolution for the vendored TS; esbuild knows how to follow .ts.
  resolveExtensions: ['.ts', '.tsx', '.mjs', '.js', '.cjs', '.json'],
  // Pull vendor deps out of the td-kwj node_modules.
  nodePaths: [join(VENDOR, 'node_modules')],
  // Let Node provide its own built-ins at runtime.
  external: [],
  // `@celo/bls12377js` and friends use `require` in CJS; esbuild handles the
  // interop, but we must keep it out of the "importable-as-ESM" set.
  mainFields: ['module', 'main'],
  conditions: ['node', 'import', 'default'],
  logLevel: 'warning',
  // The submission calls `console.log(...)` at the end of compute_msm when
  // log_result is true. We always pass log_result=false from the adapter, so
  // we don't need to strip anything.
});

console.log(`[build] -> ${OUT}`);
