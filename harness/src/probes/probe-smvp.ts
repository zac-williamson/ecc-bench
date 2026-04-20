/**
 * Liveness probe for `smvp_bls12_377.template.wgsl`
 * (vendor/td-kwj-webgpu-msm/src/submission/implementation/wgsl/cuzk/).
 *
 * THIS IS THE PRIMARY METAL-HANG SUSPECT. It is the largest kernel in the
 * Penumbra cuZK pipeline and the only one with a genuinely data-dependent
 * inner loop (see "Loop structure" below).
 *
 * INVOCATION CONTEXT (from submission.ts lines 193-224):
 *   - Full run at N=2^16: s_workgroup_size=32 | 256, s_num_x_workgroups=1|64,
 *     s_num_y_workgroups depends on half_num_columns.
 *   - Invoked repeatedly: `for (offset = 0; offset < num_subtasks; offset += 4)`
 *     → 64/4 = 16 dispatches per MSM at N>=65536 (chunk_size=16), 4 dispatches
 *     at smaller sizes (chunk_size=4).
 *
 * Bindings (8-buffer layout — Chrome v115 maximum):
 *   group(0) binding(0) read    row_ptr       array<u32>   size ≥ (num_subtasks * (num_columns+1)) * 4
 *   group(0) binding(1) read    val_idx       array<u32>   size ≥ num_subtasks * input_size * 4
 *   group(0) binding(2) read    new_point_x   array<BigInt> size input_size * num_words * 4
 *   group(0) binding(3) read    new_point_y   array<BigInt> size input_size * num_words * 4
 *   group(0) binding(4) rw      bucket_x      array<BigInt> size (half_num_columns * num_subtasks) * num_words * 4
 *   group(0) binding(5) rw      bucket_y      array<BigInt> size (half_num_columns * num_subtasks) * num_words * 4
 *   group(0) binding(6) rw      bucket_z      array<BigInt> size (half_num_columns * num_subtasks) * num_words * 4
 *   group(0) binding(7) uniform params        vec4<u32>    = (input_size, num_y_workgroups, num_z_workgroups, subtask_offset)
 * Template vars: word_size, num_words, n0, p_limbs, r_limbs, mask,
 *                two_pow_word_size, index_shift, workgroup_size, num_columns,
 *                half_num_columns.
 * Dispatch: (x,y,z)=(1,1,1) at N=16.
 *
 * LOOP STRUCTURE (main kernel body):
 *   for (var j = 0u; j < 2u; j ++)               // constant bound: 2 iterations
 *     for (var k = row_begin; k < row_end; k++)  // DATA-DEPENDENT: (row_end - row_begin)
 *       add_points()                             // each iter = 1 projective point addition
 *   plus:
 *     negate_point() = 1 bigint_sub
 *     optional 1 more add_points() at store time if j==1
 *
 * DOUBLE-AND-ADD loop only appears in `bpr.template.wgsl`, NOT smvp.
 *
 * SPIN RISK: `row_end - row_begin` comes from CSR row_ptr which is itself
 * derived from the transpose shader. At N=2^16 with chunk_size=16 and
 * num_columns=65536, each row averages ≈1 entry so row_end - row_begin ≈ 1 on
 * average, BUT worst case could be thousands (if a bucket is hit heavily).
 * HOWEVER: at N=16 we use num_columns=16 to match chunk_size=4 and feed a
 * row_ptr of all zeros so `row_end - row_begin = 0` for every row — the inner
 * loop runs 0 iterations. The kernel reduces to a couple of comparisons and a
 * store. Should complete in microseconds.
 *
 * IF THE PROBE HANGS: Metal's WGSL→MSL translation of the inner while
 * loop / for loop is broken, independent of iteration count. The kernel would
 * be fundamentally non-executable on Apple GPU.
 */

import type { ProbeContext, ProbeResult } from './framework';
import { renderTemplate } from './framework';

const BIGINT_WORDS = 30;
const BIGINT_BYTES = BIGINT_WORDS * 4;

export const probe = {
  name: 'smvp' as const,
  description:
    'smvp_bls12_377: sparse-matrix-vector-product accumulating point buckets. Primary Metal-hang suspect (largest kernel, data-dependent inner loop).',
  templatePath:
    'implementation/wgsl/cuzk/smvp_bls12_377.template.wgsl',
  run: async (ctx: ProbeContext): Promise<ProbeResult> => {
    const logs: string[] = [];
    const logLine = (s: string) => {
      logs.push(s);
      ctx.logLine(s);
    };
    const started = performance.now();
    const buffersToDestroy: GPUBuffer[] = [];
    const track = (b: GPUBuffer) => {
      buffersToDestroy.push(b);
      return b;
    };

    try {
      const { device, n, bls12_377 } = ctx;

      // Probe-scoped constants. num_columns MUST be >= 2 (half_num_columns = 1)
      // or the template's /2 logic trips. Keep num_columns small but valid.
      const num_columns = 16; // matches chunk_size=4 scenario (2^4=16)
      const half_num_columns = num_columns / 2;
      const num_subtasks = 1; // we only need the first subtask
      const workgroup_size = 1;
      const input_size = n;
      logLine(
        `[smvp] N=${n}, num_columns=${num_columns}, half=${half_num_columns}, num_subtasks=${num_subtasks}, word_size=${bls12_377.word_size}`,
      );

      logLine('[smvp] rendering template');
      const shaderCode = renderTemplate(
        'implementation/wgsl/cuzk/smvp_bls12_377.template.wgsl',
        bls12_377,
        {
          workgroup_size,
          num_columns,
          half_num_columns,
        },
      );
      logLine(`[smvp] rendered WGSL length = ${shaderCode.length}`);

      logLine('[smvp] compiling shader module');
      const shaderModule = device.createShaderModule({ code: shaderCode });
      const compInfo = await shaderModule.getCompilationInfo?.();
      let compileErrors = 0;
      for (const m of compInfo?.messages ?? []) {
        logLine(`[smvp] wgsl ${m.type}: ${m.message}`);
        if (m.type === 'error') compileErrors++;
      }
      if (compileErrors > 0) {
        return {
          name: 'smvp',
          status: 'error',
          elapsedMs: performance.now() - started,
          error: `WGSL compile failed with ${compileErrors} error(s)`,
          logs,
        };
      }

      logLine('[smvp] allocating buffers');

      // row_ptr: num_subtasks * (num_columns+1) u32. All zeros ⇒ every inner
      // loop has row_begin == row_end == 0 ⇒ zero iterations. No spin.
      const rowPtrLen = num_subtasks * (num_columns + 1);
      const row_ptr = track(
        device.createBuffer({
          size: rowPtrLen * 4,
          usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
        }),
      );
      device.queue.writeBuffer(row_ptr, 0, new Uint32Array(rowPtrLen));

      // val_idx: num_subtasks * input_size u32, zero-initialised (the inner
      // loop doesn't run so values don't matter).
      const valIdxLen = num_subtasks * input_size;
      const val_idx = track(
        device.createBuffer({
          size: Math.max(valIdxLen, 1) * 4,
          usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
        }),
      );
      device.queue.writeBuffer(val_idx, 0, new Uint32Array(valIdxLen));

      // new_point_x, new_point_y: input_size BigInts each. Zero-initialised —
      // represents the point at infinity encoding in the shader's ec funcs.
      const pointBytes = Math.max(input_size, 1) * BIGINT_BYTES;
      const new_point_x = track(
        device.createBuffer({
          size: pointBytes,
          usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
        }),
      );
      const new_point_y = track(
        device.createBuffer({
          size: pointBytes,
          usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
        }),
      );
      device.queue.writeBuffer(new_point_x, 0, new Uint8Array(pointBytes));
      device.queue.writeBuffer(new_point_y, 0, new Uint8Array(pointBytes));

      // bucket_x / y / z: half_num_columns * num_subtasks BigInts each.
      const bucketLen = half_num_columns * num_subtasks;
      const bucketBytes = bucketLen * BIGINT_BYTES;
      const bucket_x = track(
        device.createBuffer({
          size: bucketBytes,
          usage:
            GPUBufferUsage.STORAGE |
            GPUBufferUsage.COPY_SRC |
            GPUBufferUsage.COPY_DST,
        }),
      );
      const bucket_y = track(
        device.createBuffer({
          size: bucketBytes,
          usage:
            GPUBufferUsage.STORAGE |
            GPUBufferUsage.COPY_SRC |
            GPUBufferUsage.COPY_DST,
        }),
      );
      const bucket_z = track(
        device.createBuffer({
          size: bucketBytes,
          usage:
            GPUBufferUsage.STORAGE |
            GPUBufferUsage.COPY_SRC |
            GPUBufferUsage.COPY_DST,
        }),
      );
      device.queue.writeBuffer(bucket_x, 0, new Uint8Array(bucketBytes));
      device.queue.writeBuffer(bucket_y, 0, new Uint8Array(bucketBytes));
      device.queue.writeBuffer(bucket_z, 0, new Uint8Array(bucketBytes));

      // params uniform: vec4<u32> (input_size, num_y_workgroups,
      // num_z_workgroups, subtask_offset).
      // min uniform buffer binding size is 16 bytes for vec4<u32>.
      const paramsU = track(
        device.createBuffer({
          size: 16,
          usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        }),
      );
      device.queue.writeBuffer(
        paramsU,
        0,
        new Uint32Array([input_size, 1, 1, 0]),
      );

      logLine('[smvp] creating pipeline');
      const pipeline = device.createComputePipeline({
        layout: 'auto',
        compute: { module: shaderModule, entryPoint: 'main' },
      });
      const bindGroup = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: row_ptr } },
          { binding: 1, resource: { buffer: val_idx } },
          { binding: 2, resource: { buffer: new_point_x } },
          { binding: 3, resource: { buffer: new_point_y } },
          { binding: 4, resource: { buffer: bucket_x } },
          { binding: 5, resource: { buffer: bucket_y } },
          { binding: 6, resource: { buffer: bucket_z } },
          { binding: 7, resource: { buffer: paramsU } },
        ],
      });

      const readback = track(
        device.createBuffer({
          size: 32,
          usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
        }),
      );

      logLine('[smvp] dispatch(1,1,1)');
      const encoder = device.createCommandEncoder();
      const pass = encoder.beginComputePass();
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, bindGroup);
      pass.dispatchWorkgroups(1, 1, 1);
      pass.end();
      encoder.copyBufferToBuffer(
        bucket_x,
        0,
        readback,
        0,
        Math.min(32, bucketBytes),
      );
      device.queue.submit([encoder.finish()]);

      logLine('[smvp] mapAsync readback');
      await readback.mapAsync(GPUMapMode.READ);
      const copy = new Uint8Array(readback.getMappedRange().slice(0));
      readback.unmap();
      const outputPreview = Array.from(copy, (b) =>
        b.toString(16).padStart(2, '0'),
      ).join('');

      return {
        name: 'smvp',
        status: 'ok',
        elapsedMs: performance.now() - started,
        outputPreview,
        logs,
      };
    } catch (e) {
      return {
        name: 'smvp',
        status: 'error',
        elapsedMs: performance.now() - started,
        error: (e as Error).message ?? String(e),
        logs,
      };
    } finally {
      for (const b of buffersToDestroy) {
        try {
          b.destroy();
        } catch {
          // ignore
        }
      }
    }
  },
};
