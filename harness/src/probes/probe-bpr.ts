/**
 * Liveness probe for `bpr.template.wgsl`
 * (vendor/td-kwj-webgpu-msm/src/submission/implementation/wgsl/cuzk/).
 *
 * NOTE ON TEMPLATE CHOICE: the Penumbra cuZK submission imports
 * `bpr.template.wgsl` (cuzk/), NOT `bucket_points_reduction.template.wgsl`
 * (miscellaneous/). See shader_manager.ts:13 and submission.ts:240 (calls
 * `shaderManager.gen_bpr_shader`). The miscellaneous one is unused by the
 * live pipeline; we probe the actual shipped kernel.
 *
 * INVOCATION CONTEXT (from submission.ts lines 228-278):
 *   - b_workgroup_size = 256
 *   - b_num_x_workgroups = num_subtasks_per_bpr_1 = 16 (stage 1)
 *                        = num_subtasks_per_bpr_2 = 16 (stage 2)
 *   - Stage 1 loop: `for (subtask_idx = 0; subtask_idx < num_subtasks;
 *                          subtask_idx += 16)`
 *     → 64/16 = 4 invocations at chunk_size=16, or 1 at chunk_size=4.
 *   - Stage 2 loop: identical cadence.
 *   - SO: 8 total dispatches per MSM at N >= 65536.
 *
 * Bindings (stage_1 and stage_2 use the same BGL, 7 bindings):
 *   group(0) binding(0) rw      bucket_sum_x  array<BigInt>  (num_columns/2) * num_subtasks * bigint_bytes
 *   group(0) binding(1) rw      bucket_sum_y  array<BigInt>  same
 *   group(0) binding(2) rw      bucket_sum_z  array<BigInt>  same
 *   group(0) binding(3) rw      g_points_x    array<BigInt>  num_subtasks * workgroup_size * num_threads_per_subtask * bigint_bytes
 *   group(0) binding(4) rw      g_points_y    array<BigInt>  same
 *   group(0) binding(5) rw      g_points_z    array<BigInt>  same
 *   group(0) binding(6) uniform params        vec3<u32>      = (subtask_idx, num_columns, num_subtasks_per_bpr)
 * Template vars: word_size, num_words, n0, p_limbs, r_limbs, mask,
 *                two_pow_word_size, index_shift, workgroup_size.
 * Entry points: `stage_1` and `stage_2`. We probe stage_1 here (the bucket
 * accumulation half; stage_2 only does a scalar mul on m and adds to g).
 *
 * LOOP STRUCTURE:
 *   stage_1:
 *     for (var i = 0u; i < buckets_per_thread - 1u; i ++) add_points()
 *       where buckets_per_thread = (num_columns / 2) / workgroup_size.
 *   stage_2:
 *     double_and_add(): while (s != 0u) { ... s = s >> 1u; } — bounded by
 *       number of set bits in s (≤32 because s is u32).
 *
 * With num_columns=2 and workgroup_size=1: buckets_per_thread = 1,
 * `i < 0u` never true ⇒ 0 iterations ⇒ no spin.
 */

import type { ProbeContext, ProbeResult } from './framework';
import { renderTemplate } from './framework';

const BIGINT_WORDS = 30;
const BIGINT_BYTES = BIGINT_WORDS * 4;

export const probe = {
  name: 'bpr' as const,
  description:
    'bpr stage_1 (Penumbra cuzk/bpr.template.wgsl): bucket-points reduction, pair-sum fanout pattern. Has inner for loop bounded by buckets_per_thread.',
  templatePath: 'implementation/wgsl/cuzk/bpr.template.wgsl',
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

      // Probe-scoped constants.
      // num_columns = 2 ⇒ num_buckets_per_subtask = 1 ⇒ buckets_per_thread = 1
      //  ⇒ stage_1's outer for loop runs 0 iterations.
      const num_columns = 2;
      const workgroup_size = 1;
      const num_subtasks = 1;
      const num_subtasks_per_bpr = 1;

      logLine(
        `[bpr] N=${n}, num_columns=${num_columns}, workgroup_size=${workgroup_size}, word_size=${bls12_377.word_size}`,
      );

      logLine('[bpr] rendering template');
      const shaderCode = renderTemplate(
        'implementation/wgsl/cuzk/bpr.template.wgsl',
        bls12_377,
        {
          workgroup_size,
        },
      );
      logLine(`[bpr] rendered WGSL length = ${shaderCode.length}`);

      logLine('[bpr] compiling shader module');
      const shaderModule = device.createShaderModule({ code: shaderCode });
      const compInfo = await shaderModule.getCompilationInfo?.();
      let compileErrors = 0;
      for (const m of compInfo?.messages ?? []) {
        logLine(`[bpr] wgsl ${m.type}: ${m.message}`);
        if (m.type === 'error') compileErrors++;
      }
      if (compileErrors > 0) {
        return {
          name: 'bpr',
          status: 'error',
          elapsedMs: performance.now() - started,
          error: `WGSL compile failed with ${compileErrors} error(s)`,
          logs,
        };
      }

      logLine('[bpr] allocating buffers');

      const num_buckets = (num_columns / 2) * num_subtasks; // = 1
      const bucketBytes = num_buckets * BIGINT_BYTES;
      const bucket_sum_x = track(
        device.createBuffer({
          size: bucketBytes,
          usage:
            GPUBufferUsage.STORAGE |
            GPUBufferUsage.COPY_SRC |
            GPUBufferUsage.COPY_DST,
        }),
      );
      const bucket_sum_y = track(
        device.createBuffer({
          size: bucketBytes,
          usage:
            GPUBufferUsage.STORAGE |
            GPUBufferUsage.COPY_SRC |
            GPUBufferUsage.COPY_DST,
        }),
      );
      const bucket_sum_z = track(
        device.createBuffer({
          size: bucketBytes,
          usage:
            GPUBufferUsage.STORAGE |
            GPUBufferUsage.COPY_SRC |
            GPUBufferUsage.COPY_DST,
        }),
      );
      // Bucket sum representing the point at infinity: (0, R, 0). Setting
      // y = R requires knowing the r_limbs encoding; safest is zero (which
      // bigint_funcs treats as degenerate but `add_points` short-circuits via
      // `is_zero(Z1)` check and returns the other operand). stage_1 calls
      // `load_bucket_sum(idx)` once, then stores it back. No adds happen at
      // workgroup_size=1, num_columns=2. So zeros are fine.
      device.queue.writeBuffer(bucket_sum_x, 0, new Uint8Array(bucketBytes));
      device.queue.writeBuffer(bucket_sum_y, 0, new Uint8Array(bucketBytes));
      device.queue.writeBuffer(bucket_sum_z, 0, new Uint8Array(bucketBytes));

      // g_points buffer sizing: the kernel writes g_points_*[t] where
      //   t = (subtask_idx / num_subtasks_per_bpr) * (workgroup_size *
      //       num_subtasks_per_bpr) + thread_id
      // With num_subtasks=1, workgroup_size=1, num_subtasks_per_bpr=1, thread_id=0:
      //   t = 0. So we only need 1 BigInt slot.
      const gPointsBytes = Math.max(1, num_subtasks * workgroup_size) * BIGINT_BYTES;
      const g_points_x = track(
        device.createBuffer({
          size: gPointsBytes,
          usage:
            GPUBufferUsage.STORAGE |
            GPUBufferUsage.COPY_SRC |
            GPUBufferUsage.COPY_DST,
        }),
      );
      const g_points_y = track(
        device.createBuffer({
          size: gPointsBytes,
          usage:
            GPUBufferUsage.STORAGE |
            GPUBufferUsage.COPY_SRC |
            GPUBufferUsage.COPY_DST,
        }),
      );
      const g_points_z = track(
        device.createBuffer({
          size: gPointsBytes,
          usage:
            GPUBufferUsage.STORAGE |
            GPUBufferUsage.COPY_SRC |
            GPUBufferUsage.COPY_DST,
        }),
      );
      device.queue.writeBuffer(g_points_x, 0, new Uint8Array(gPointsBytes));
      device.queue.writeBuffer(g_points_y, 0, new Uint8Array(gPointsBytes));
      device.queue.writeBuffer(g_points_z, 0, new Uint8Array(gPointsBytes));

      // params: vec3<u32>, but WGSL uniforms require 16-byte alignment for
      // a vec3, so allocate a 16-byte buffer and pad.
      const paramsU = track(
        device.createBuffer({
          size: 16,
          usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        }),
      );
      device.queue.writeBuffer(
        paramsU,
        0,
        new Uint32Array([0, num_columns, num_subtasks_per_bpr, 0]),
      );

      logLine('[bpr] creating stage_1 pipeline');
      const pipeline = device.createComputePipeline({
        layout: 'auto',
        compute: { module: shaderModule, entryPoint: 'stage_1' },
      });
      const bindGroup = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: bucket_sum_x } },
          { binding: 1, resource: { buffer: bucket_sum_y } },
          { binding: 2, resource: { buffer: bucket_sum_z } },
          { binding: 3, resource: { buffer: g_points_x } },
          { binding: 4, resource: { buffer: g_points_y } },
          { binding: 5, resource: { buffer: g_points_z } },
          { binding: 6, resource: { buffer: paramsU } },
        ],
      });

      const readback = track(
        device.createBuffer({
          size: 32,
          usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
        }),
      );

      logLine('[bpr] dispatch(1,1,1) stage_1');
      const encoder = device.createCommandEncoder();
      const pass = encoder.beginComputePass();
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, bindGroup);
      pass.dispatchWorkgroups(1, 1, 1);
      pass.end();
      encoder.copyBufferToBuffer(
        g_points_x,
        0,
        readback,
        0,
        Math.min(32, gPointsBytes),
      );
      device.queue.submit([encoder.finish()]);

      logLine('[bpr] mapAsync readback');
      await readback.mapAsync(GPUMapMode.READ);
      const copy = new Uint8Array(readback.getMappedRange().slice(0));
      readback.unmap();
      const outputPreview = Array.from(copy, (b) =>
        b.toString(16).padStart(2, '0'),
      ).join('');

      return {
        name: 'bpr',
        status: 'ok',
        elapsedMs: performance.now() - started,
        outputPreview,
        logs,
      };
    } catch (e) {
      return {
        name: 'bpr',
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
