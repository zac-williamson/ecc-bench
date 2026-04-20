/**
 * Liveness probe for Penumbra cuZK stage 1:
 *   convert_point_coords_and_decompose_scalars.template.wgsl
 *
 * Pipeline role (see vendor/td-kwj-webgpu-msm/src/submission/submission.ts,
 * convert_point_coords_and_decompose_shaders): converts affine (x, y) pairs
 * into Montgomery form and decomposes 256-bit scalars into signed
 * chunk_size-bit windows. First kernel in the MSM pipeline.
 *
 * Why this one is a prime suspect for hanging Metal:
 *   - It allocates two array<u32, num_16_bit_words_per_coord> locals (25
 *     u32s each) in the main function, which Metal sometimes spills in
 *     surprising ways.
 *   - It does multiple field_mul (which unrolls Montgomery product).
 *
 * Bindings (group 0):
 *   0: storage read         first_half : array<u32>         (N/2 * 24 u32s = N*48 bytes)
 *   1: storage read         second_half: array<u32>         (N/2 * 24 u32s = N*48 bytes)
 *   2: storage read         scalars    : array<u32>         (N * 8 u32s  = N*32 bytes)
 *   3: storage read_write   point_x    : array<BigInt>      (N * num_words * 4 bytes)
 *   4: storage read_write   point_y    : array<BigInt>      (N * num_words * 4 bytes)
 *   5: storage read_write   chunks     : array<u32>         (N * num_subtasks * 4 bytes)
 *   6: uniform              input_size : u32                (4 bytes; padded to 16)
 *
 * Dispatch in the real pipeline: (c_num_x_workgroups, c_num_y_workgroups, 1)
 * where workgroup_size = input_size when input_size <= 256. For the probe we
 * use workgroup_size = N and dispatch(1,1,1) so exactly N invocations fire.
 */

import type { ProbeContext, ProbeResult } from './framework';

export const probe = {
  name: 'convert-points' as const,
  description:
    'cuZK stage 1: convert_point_coords_and_decompose_scalars (affine -> Montgomery + scalar window decomposition)',
  templatePath:
    'implementation/wgsl/cuzk/convert_point_coords_and_decompose_scalars.template.wgsl',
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
      const { word_size, num_words, chunk_size } = ctx.bls12_377;
      const num_subtasks = Math.ceil(256 / chunk_size);
      const num_columns = 2 ** chunk_size;
      const num_16_bit_words_per_coord = Math.ceil((num_words * word_size) / 16);

      log(
        `convert-points: N=${n} word_size=${word_size} num_words=${num_words} chunk_size=${chunk_size} num_subtasks=${num_subtasks} num_columns=${num_columns} num_16_bit_words_per_coord=${num_16_bit_words_per_coord}`,
      );

      log('convert-points: rendering template');
      const framework = await import('./framework');
      const templateCtx = {
        ...framework.defaultCtx(ctx.bls12_377),
        workgroup_size: n,
        num_y_workgroups: 1,
        num_subtasks,
        num_columns,
        num_16_bit_words_per_coord,
        num_words_mul_two: num_words * 2,
        num_words_plus_one: num_words + 1,
        input_size: n,
      };
      const shaderCode = await framework.renderTemplate(
        probe.templatePath,
        templateCtx,
      );

      log('convert-points: creating shader module');
      const shader = ctx.device.createShaderModule({ code: shaderCode });
      const info = await shader.getCompilationInfo();
      const errs = info.messages.filter((m) => m.type === 'error');
      if (errs.length > 0) {
        const msg = errs.map((m) => `${m.lineNum}:${m.linePos} ${m.message}`).join('\n');
        log(`convert-points: compile errors: ${msg}`);
        return finish('error', { error: `shader compile errors:\n${msg}` });
      }

      // Size note:
      //   points_buffer in submission.ts is Buffer of N*96 bytes arranged as
      //   pairs [x_48, y_48, x_48, y_48, ...]. It is then split EXACTLY in
      //   half -> first_half = N*48 bytes, second_half = N*48 bytes. The
      //   shader does `let h = INPUT_SIZE / 2u` and indexes `[id*24 + i]`
      //   for i in 0..12 across halves. We allocate those exact sizes.
      const halfBytes = n * 48; // N/2 points * 96 bytes each = N*48 bytes per half
      const scalarsBytes = n * 32;
      const pointCoordBytes = n * num_words * 4;
      const chunksBytes = n * num_subtasks * 4;

      // All-zero inputs are safe here:
      //   - field_mul(0, r) = 0 in Montgomery form; no division-by-zero.
      //   - scalar decomposition of 0 just yields all-zero chunks.
      const first = ctx.device.createBuffer({
        size: halfBytes,
        usage: GPUBufferUsage.STORAGE,
        mappedAtCreation: true,
      });
      new Uint8Array(first.getMappedRange()).fill(0);
      first.unmap();

      const second = ctx.device.createBuffer({
        size: halfBytes,
        usage: GPUBufferUsage.STORAGE,
        mappedAtCreation: true,
      });
      new Uint8Array(second.getMappedRange()).fill(0);
      second.unmap();

      const scalarsBuf = ctx.device.createBuffer({
        size: scalarsBytes,
        usage: GPUBufferUsage.STORAGE,
        mappedAtCreation: true,
      });
      new Uint8Array(scalarsBuf.getMappedRange()).fill(0);
      scalarsBuf.unmap();

      const pointX = ctx.device.createBuffer({
        size: pointCoordBytes,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC,
      });
      const pointY = ctx.device.createBuffer({
        size: pointCoordBytes,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC,
      });
      const chunksBuf = ctx.device.createBuffer({
        size: chunksBytes,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC,
      });

      // Uniform buffer for input_size. WebGPU requires uniform buffers to be
      // at least 16 bytes aligned, even when the WGSL binding is a single u32.
      const paramsUb = ctx.device.createBuffer({
        size: 16,
        usage: GPUBufferUsage.UNIFORM,
        mappedAtCreation: true,
      });
      new Uint32Array(paramsUb.getMappedRange()).set([n, 0, 0, 0]);
      paramsUb.unmap();

      log('convert-points: creating pipeline');
      const pipeline = ctx.device.createComputePipeline({
        layout: 'auto',
        compute: { module: shader, entryPoint: 'main' },
      });

      const bindGroup = ctx.device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: first } },
          { binding: 1, resource: { buffer: second } },
          { binding: 2, resource: { buffer: scalarsBuf } },
          { binding: 3, resource: { buffer: pointX } },
          { binding: 4, resource: { buffer: pointY } },
          { binding: 5, resource: { buffer: chunksBuf } },
          { binding: 6, resource: { buffer: paramsUb } },
        ],
      });

      log('convert-points: encoding dispatch(1,1,1)');
      const enc = ctx.device.createCommandEncoder();
      const pass = enc.beginComputePass();
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, bindGroup);
      pass.dispatchWorkgroups(1, 1, 1);
      pass.end();

      // Copy a preview of point_x to a MAP_READ staging buffer.
      const previewSize = 32;
      const staging = ctx.device.createBuffer({
        size: previewSize,
        usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
      });
      enc.copyBufferToBuffer(pointX, 0, staging, 0, previewSize);

      ctx.device.queue.submit([enc.finish()]);

      log('convert-points: awaiting mapAsync');
      await staging.mapAsync(GPUMapMode.READ);
      const copy = new Uint8Array(staging.getMappedRange()).slice();
      staging.unmap();

      const preview = Array.from(copy)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');

      first.destroy();
      second.destroy();
      scalarsBuf.destroy();
      pointX.destroy();
      pointY.destroy();
      chunksBuf.destroy();
      paramsUb.destroy();
      staging.destroy();

      log(`convert-points: OK preview=${preview}`);
      return finish('ok', { outputPreview: preview });
    } catch (e) {
      const msg = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
      log(`convert-points: threw ${msg}`);
      return finish('error', { error: msg });
    }
  },
};
