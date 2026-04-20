import { defineConfig, type Plugin } from 'vite';
import { readFileSync } from 'node:fs';
import { nodePolyfills } from 'vite-plugin-node-polyfills';

// Penumbra's submission.ts uses webpack-style raw imports of .template.wgsl:
//   import wgsl from './foo.template.wgsl';
// Vite treats unknown extensions as assets (URL imports) by default.
// This plugin intercepts .wgsl loads and returns the file contents as a
// default-exported string, matching webpack raw-loader semantics.
const wgslRawLoader: Plugin = {
  name: 'wgsl-raw-loader',
  enforce: 'pre',
  load(id) {
    const path = id.split('?')[0];
    if (path.endsWith('.wgsl')) {
      const src = readFileSync(path, 'utf8');
      return `export default ${JSON.stringify(src)};`;
    }
    return null;
  },
};

const crossOriginHeaders = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
} as const;

export default defineConfig({
  plugins: [
    wgslRawLoader,
    // Penumbra's submission.ts imports `assert`, `crypto`, `Buffer` from
    // node built-ins. Chrome doesn't have those; polyfill them.
    nodePolyfills({
      include: ['assert', 'crypto', 'buffer', 'util'],
      globals: {
        Buffer: true,
        process: true,
        global: true,
      },
      protocolImports: true,
    }),
  ],
  server: { headers: crossOriginHeaders },
  preview: { headers: crossOriginHeaders },
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        webgpu: 'webgpu.html',
      },
    },
  },
});
