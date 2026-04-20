// Minimal consent-gated Dawn probe.
// Just requests an adapter + device, prints info. No wasm, no shaders, no MSM.
// Purpose: isolate "is the Dawn runtime itself working" from "is ICME-Lab's code working".

if (process.env.ECC_WEBGPU_CONSENT !== '1') {
  console.error('WebGPU consent required: re-run with ECC_WEBGPU_CONSENT=1');
  process.exit(2);
}

const { createRequire } = await import('node:module');
const require = createRequire(import.meta.url);

const gpuModule = require('@kmamal/gpu');
const { create } = gpuModule;

// Install GPU enum globals on globalThis so that any code which reads them
// (none in this probe, but future adapters will) resolves against Dawn.
for (const key of Object.keys(gpuModule)) {
  if (!(key.startsWith('GPU') || key.startsWith('WGSL'))) continue;
  if (globalThis[key] === undefined) globalThis[key] = gpuModule[key];
}

const gpu = create([]);
console.log(`[probe] gpu factory:`, typeof gpu, Object.keys(gpu ?? {}).slice(0, 10));

console.log(`[probe] requesting adapter...`);
const adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' });
if (!adapter) {
  console.error('[probe] requestAdapter() returned null');
  process.exit(3);
}

const info = adapter.info ?? {};
console.log(`[probe] adapter.info:`, {
  vendor: info.vendor,
  architecture: info.architecture,
  device: info.device,
  description: info.description,
});

const L = adapter.limits ?? {};
console.log(`[probe] adapter.limits (selected):`, {
  maxBufferSize: L.maxBufferSize,
  maxStorageBufferBindingSize: L.maxStorageBufferBindingSize,
  maxComputeWorkgroupStorageSize: L.maxComputeWorkgroupStorageSize,
  maxComputeInvocationsPerWorkgroup: L.maxComputeInvocationsPerWorkgroup,
  maxComputeWorkgroupSizeX: L.maxComputeWorkgroupSizeX,
  maxComputeWorkgroupsPerDimension: L.maxComputeWorkgroupsPerDimension,
  maxStorageBuffersPerShaderStage: L.maxStorageBuffersPerShaderStage,
  maxBindGroups: L.maxBindGroups,
  maxBindingsPerBindGroup: L.maxBindingsPerBindGroup,
});

console.log(`[probe] requesting device (empty features, default limits)...`);
const device = await adapter.requestDevice({
  requiredFeatures: [],
  requiredLimits: {},
});

// Now try ICME-Lab's exact limits request. If this fails under Dawn, we
// know the culprit is the required-limits bundle, not the runtime.
console.log(`[probe] requesting ICME-Lab-style device (pinned limits)...`);
try {
  const dev2 = await adapter.requestDevice({
    requiredFeatures: [],
    requiredLimits: {
      maxBufferSize: adapter.limits.maxBufferSize,
      maxStorageBufferBindingSize: adapter.limits.maxStorageBufferBindingSize,
      maxComputeWorkgroupStorageSize: adapter.limits.maxComputeWorkgroupStorageSize,
      maxComputeWorkgroupSizeX: 1024,
      maxComputeInvocationsPerWorkgroup: 1024,
      maxComputeWorkgroupsPerDimension: adapter.limits.maxComputeWorkgroupsPerDimension,
      maxStorageBuffersPerShaderStage: adapter.limits.maxStorageBuffersPerShaderStage,
      maxBindGroups: adapter.limits.maxBindGroups,
      maxBindingsPerBindGroup: adapter.limits.maxBindingsPerBindGroup,
    },
  });
  console.log(`[probe] ICME-Lab limits device: OK, label=${dev2.label ?? '(none)'}`);
  dev2.destroy?.();
} catch (e) {
  console.error(`[probe] ICME-Lab limits device FAILED: ${e.message}`);
  console.error(e);
}
if (!device) {
  console.error('[probe] requestDevice() returned null');
  process.exit(4);
}
console.log(`[probe] device acquired: label=${device.label ?? '(none)'}`);

// Try a trivial compute shader compile to confirm WGSL → Metal works.
const shader = device.createShaderModule({
  code: `@group(0) @binding(0) var<storage, read_write> out: array<u32>;
@compute @workgroup_size(1) fn main() { out[0] = 42u; }`,
});
if (shader.getCompilationInfo) {
  const info2 = await shader.getCompilationInfo();
  console.log(`[probe] shader compilation messages: ${info2.messages?.length ?? 0}`);
  for (const m of info2.messages ?? []) console.log(`  [${m.type}] ${m.message}`);
}
console.log(`[probe] trivial shader compiled OK.`);

device.destroy?.();
console.log(`[probe] DONE.`);
process.exit(0);
