/**
 * Liveness probe for Penumbra cuZK stage 4:
 *   implementation/wgsl/cuzk/transpose_serial.wgsl
 *
 * Pipeline role (see vendor/td-kwj-webgpu-msm/src/submission/submission.ts,
 * transpose_gpu): serial CSR->CSC transpose. The shader has workgroup_size
 * = num_subtasks (set at template render time) and is dispatched (1,1,1).
 * Each thread in the single workgroup processes one full subtask CSR
 * matrix in parallel with the others. Uses atomicAdd on all_csc_col_ptr.
 *
 * Why this is a prime hang suspect:
 *   - Heavy atomic contention: with uniform scalar_chunks (all-zero probe
 *     input) every thread races on the same column slot.
 *   - Inner loop runs input_size times per thread.
 *
 * Bindings (group 0):
 *   0: storage read         all_csr_col_idx  : array<u32>            (input_size * num_subtasks u32s)
 *   1: storage read_write   all_csc_col_ptr  : array<atomic<u32>>    (num_subtasks * (num_columns+1) u32s)
 *   2: storage read_write   all_csc_val_idxs : array<u32>            (input_size * num_subtasks u32s)
 *   3: storage read_write   all_curr         : array<u32>            (num_subtasks * num_columns u32s)
 *   4: uniform              params           : vec3<u32>             ([num_rows, num_columns, input_size])
 *
 * Template vars required (beyond bls12_377 globals):
 *   workgroup_size  (in the real pipeline this is num_subtasks)
 *   recompile       (framework normally provides; we pass empty string as fallback)
 */

import type { ProbeContext, ProbeResult } from './framework';

export const probe = {
  name: 'transpose' as const,
  description:
    'cuZK stage 4: transpose_serial (atomic per-column count + prefix sum + scatter, one thread per subtask)',
  templatePath: 'implementation/wgsl/cuzk/transpose_serial.wgsl',
  run: async (ctx: ProbeContext): Promise<ProbeResult> => {
    const t0 = performance.now();
    const logs: string[] = [];
    const log = (s: string) => {
      logs.push(s);
      ctx.logLine(s);
    };
    const finish = (
      status: 'ok' | 'error' | 'timeout',
      extra: Partial<ProbeResult>,
    ): ProbeResult => ({
      name: probe.name,
      status,
      elapsedMs: performance.now() - t0,
      logs,
      ...extra,
    });

    try {
      const n = ctx.n;
      const { chunk_size } = ctx.bls12_377;
      const num_subtasks = Math.ceil(256 / chunk_size);
      const num_columns = 2 ** chunk_size;
      const num_rows = Math.max(1, Math.ceil(n / num_columns));
      // In the real pipeline gen_transpose_shader(num_subtasks) sets
      // workgroup_size = num_subtasks. For the probe we do the same so
      // exactly one thread per subtask fires when we dispatch(1,1,1).
      const workgroup_size = num_subtasks;

      log(
        `transpose: N=${n} chunk_size=${chunk_size} num_subtasks=${num_subtasks} num_columns=${num_columns} num_rows=${num_rows} workgroup_size=${workgroup_size}`,
      );

      log('transpose: rendering template');
      const framework = await import('./framework');
      const templateCtx = {
        ...framework.defaultCtx(ctx.bls12_377),
        workgroup_size,
        recompile: '',
      };
      const shaderCode = await framework.renderTemplate(
        probe.templatePath,
        templateCtx,
      );

      log('transpose: creating shader module');
      const shader = ctx.device.createShaderModule({ code: shaderCode });
      const info = await shader.getCompilationInfo();
      const errs = info.messages.filter((m) => m.type === 'error');
      if (errs.length > 0) {
        const msg = errs.map((m) => `${m.lineNum}:${m.linePos} ${m.message}`).join('\n');
        log(`transpose: compile errors: ${msg}`);
        return finish('error', { error: `shader compile errors:\n${msg}` });
      }

      const csrColIdxBytes = num_subtasks * n * 4;
      const cscColPtrBytes = num_subtasks * (num_columns + 1) * 4;
      const cscValIdxsBytes = csrColIdxBytes;
      const currBytes = num_subtasks * num_columns * 4;
      // vec3<u32> in a uniform slot is 16-byte aligned.
      const paramsBytes = 16;

      // All-zero csr_col_idx is safe: atomicAdd on all_csc_col_ptr[ccp_offset+1]
      // runs `input_size` times per thread across `num_subtasks` threads; no
      // index escapes array bounds; prefix sum terminates; scatter writes
      // all_csc_val_idxs[cci_offset + loc] for loc in 0..input_size-1.
      const csrColIdx = ctx.device.createBuffer({
        size: csrColIdxBytes,
        usage: GPUBufferUsage.STORAGE,
        mappedAtCreation: true,
      });
      new Uint8Array(csrColIdx.getMappedRange()).fill(0);
      csrColIdx.unmap();

      const cscColPtr = ctx.device.createBuffer({
        size: cscColPtrBytes,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC,
        mappedAtCreation: true,
      });
      new Uint8Array(cscColPtr.getMappedRange()).fill(0);
      cscColPtr.unmap();

      const cscValIdxs = ctx.device.createBuffer({
        size: cscValIdxsBytes,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC,
        mappedAtCreation: true,
      });
      new Uint8Array(cscValIdxs.getMappedRange()).fill(0);
      cscValIdxs.unmap();

      const curr = ctx.device.createBuffer({
        size: currBytes,
        usage: GPUBufferUsage.STORAGE,
        mappedAtCreation: true,
      });
      new Uint8Array(curr.getMappedRange()).fill(0);
      curr.unmap();

      const paramsUb = ctx.device.createBuffer({
        size: paramsBytes,
        usage: GPUBufferUsage.UNIFORM,
        mappedAtCreation: true,
      });
      new Uint32Array(paramsUb.getMappedRange()).set([num_rows, num_columns, n, 0]);
      paramsUb.unmap();

      log('transpose: creating pipeline');
      const pipeline = ctx.device.createComputePipeline({
        layout: 'auto',
        compute: { module: shader, entryPoint: 'main' },
      });

      const bindGroup = ctx.device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: csrColIdx } },
          { binding: 1, resource: { buffer: cscColPtr } },
          { binding: 2, resource: { buffer: cscValIdxs } },
          { binding: 3, resource: { buffer: curr } },
          { binding: 4, resource: { buffer: paramsUb } },
        ],
      });

      log('transpose: encoding dispatch(1,1,1)');
      const enc = ctx.device.createCommandEncoder();
      const pass = enc.beginComputePass();
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, bindGroup);
      pass.dispatchWorkgroups(1, 1, 1);
      pass.end();

      const previewSize = 32;
      const staging = ctx.device.createBuffer({
        size: previewSize,
        usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
      });
      enc.copyBufferToBuffer(cscColPtr, 0, staging, 0, previewSize);

      ctx.device.queue.submit([enc.finish()]);

      log('transpose: awaiting mapAsync');
      await staging.mapAsync(GPUMapMode.READ);
      const copy = new Uint8Array(staging.getMappedRange()).slice();
      staging.unmap();

      const preview = Array.from(copy)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');

      csrColIdx.destroy();
      cscColPtr.destroy();
      cscValIdxs.destroy();
      curr.destroy();
      paramsUb.destroy();
      staging.destroy();

      log(`transpose: OK preview=${preview}`);
      return finish('ok', { outputPreview: preview });
    } catch (e) {
      const msg = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
      log(`transpose: threw ${msg}`);
      return finish('error', { error: msg });
    }
  },
};
