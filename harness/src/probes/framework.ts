/**
 * Per-kernel liveness probe framework.
 *
 * Scope: compile + dispatch one Penumbra compute shader with workgroup_size(1)
 * and N=16 inputs, then report ok / error / timeout. No full pipeline ever.
 * Isolates which of the 8 kernels wedges the Metal driver on Zac's M4 Pro.
 *
 * This file is the ONLY place in the harness that touches navigator.gpu for
 * probes — and only when `getSharedDevice()` is first called from a button
 * click. No top-level GPU work.
 *
 * ==========================================================================
 * Templating engine
 * ==========================================================================
 * Penumbra uses mustache (vendor/td-kwj-webgpu-msm/package.json pins
 * "mustache": "^4.2.0"). shader_manager.ts calls `mustache.render(template,
 * ctx, partials)` with the cuZK kernel template, a ctx dict, and a partials
 * dict (structs / bigint_funcs / field_funcs / ec_funcs / ...).
 *
 * Since mustache is not installed in harness/node_modules and we don't want
 * to pull in a npm dep for this debugging tool, `renderTemplate` below is a
 * minimal mustache-compatible renderer covering exactly the syntax the
 * Penumbra templates use:
 *   {{ name }}     variable substitution (HTML-escaping is a no-op for us —
 *                  template output is WGSL, never HTML, and none of the
 *                  values contain <, >, &, ", or ')
 *   {{{ name }}}   unescaped variable (we treat {{ and {{{ identically since
 *                  there is no HTML escape to suppress)
 *   {{> name }}    include the partial named `name` (the whitespace form
 *                  `{{ > name }}` is also supported — one cuZK template uses
 *                  it for extract_word_from_bytes_le_funcs)
 *
 * Partials may themselves contain {{ var }} tags — they are rendered in the
 * same root context as the parent, which matches mustache's default behavior
 * of partials inheriting the enclosing scope.
 *
 * ==========================================================================
 * Template variables observed in the cuZK kernels
 * ==========================================================================
 * Root-level kernel templates require:
 *   convert_point_coords_and_decompose_scalars.template.wgsl
 *       num_subtasks, chunk_size, workgroup_size, num_y_workgroups,
 *       num_16_bit_words_per_coord, r_limbs, recompile
 *   transpose_serial.wgsl
 *       workgroup_size, recompile                (no partials)
 *   smvp_bls12_377.template.wgsl
 *       num_columns, half_num_columns, workgroup_size, r_limbs, recompile
 *   bpr.template.wgsl
 *       workgroup_size, r_limbs, recompile
 *
 * Partial templates also reference params themselves:
 *   structs.template.wgsl          num_words
 *   field.template.wgsl            (none — uses only num_words via structs)
 *   barrett.template.wgsl          num_words_mul_two, slack, w_mask,
 *                                  p_limbs, mu_limbs
 *   mont_pro_product.template.wgsl mask, n0, num_words, two_pow_word_size,
 *                                  word_size, p_limbs
 *   extract_word_from_bytes_le.template.wgsl
 *                                  num_16_bit_words_per_coord
 *   ec_bls12_377.template.wgsl     (nothing mustache-level — but uses
 *                                  montgomery_product/field/bigint funcs)
 *
 * So any kernel that pulls mont_pro_product or barrett or structs MUST be
 * rendered with a ctx that also includes p_limbs, mu_limbs, n0, mask,
 * word_size, num_words, two_pow_word_size, etc. `defaultCtx()` below
 * supplies all of them.
 *
 * The *miscellaneous* shaders used for `gen-csr-precompute`, `compute-row-ptr`,
 * `preagg1`, `preagg2` (paths under submission/miscellaneous/wgsl/) use a
 * different variable set — each probe file decides the subset.
 */

// --------------------------------------------------------------------------
// Public types (matching the agreed contract)
// --------------------------------------------------------------------------

export interface Bls12_377Params {
  word_size: number; // e.g. 13 bits per limb
  num_words: number; // e.g. 30 limbs (matches Penumbra's params for word_size=13)
  chunk_size: number; // GLV window size (4 for small inputs)
  bls12_377_b: bigint; // curve b = 1
  p: bigint; // 377-bit prime
  r: bigint; // 253-bit scalar prime
  [k: string]: unknown; // forward-compat
}

export interface ProbeContext {
  device: GPUDevice;
  logLine: (s: string) => void;
  /** Hard wall-clock cap applied to the probe via Promise.race. */
  timeoutMs: number;
  /** Default N=16; probes MAY interpret this as "number of input points/rows". */
  n: number;
  /** Per-call cached BLS12-377 mustache context for template substitution. */
  bls12_377: Bls12_377Params;
}

export interface ProbeResult {
  name: string;
  status: 'ok' | 'error' | 'timeout';
  elapsedMs: number;
  /** Hex of first 32 bytes of primary output buffer — optional. */
  outputPreview?: string;
  error?: string;
  logs: string[];
}

// --------------------------------------------------------------------------
// Shared GPU device — memoized, only fires on first probe click
// --------------------------------------------------------------------------

let cachedDevice: GPUDevice | undefined;
let devicePromise: Promise<GPUDevice> | undefined;

export async function getSharedDevice(): Promise<GPUDevice> {
  if (cachedDevice) return cachedDevice;
  if (devicePromise) return devicePromise;

  devicePromise = (async () => {
    const nav = globalThis.navigator as Navigator & { gpu?: GPU };
    if (!nav.gpu) throw new Error('navigator.gpu is unavailable');
    const adapter = await nav.gpu.requestAdapter();
    if (!adapter) throw new Error('no GPU adapter');
    // Default limits only; probes operate on tiny N=16 inputs.
    const device = await adapter.requestDevice();
    cachedDevice = device;
    return device;
  })();

  return devicePromise;
}

// --------------------------------------------------------------------------
// Derived BLS12-377 constants (limb strings, n0, mu)
// --------------------------------------------------------------------------

/**
 * Convert a bigint to num_words little-endian limbs of word_size bits each.
 * Mirrors vendor/td-kwj-webgpu-msm/src/submission/implementation/cuzk/utils.ts
 * `to_words_le`.
 */
export function toWordsLE(val: bigint, num_words: number, word_size: number): number[] {
  const out = new Array<number>(num_words).fill(0);
  const mask = (1n << BigInt(word_size)) - 1n;
  for (let i = 0; i < num_words; i++) {
    const shift = BigInt((num_words - 1 - i) * word_size);
    out[num_words - 1 - i] = Number((val >> shift) & mask);
  }
  return out;
}

/**
 * Generate a WGSL initializer block such as:
 *   p.limbs[0] = 1u;
 *   p.limbs[1] = 0u;
 *   ...
 * Matches utils.ts `gen_wgsl_limbs_code`.
 */
export function genLimbsCode(val: bigint, varName: string, num_words: number, word_size: number): string {
  const limbs = toWordsLE(val, num_words, word_size);
  let r = '';
  for (let i = 0; i < num_words; i++) {
    r += `    ${varName}.limbs[${i}] = ${limbs[i]}u;\n`;
  }
  return r;
}

/** Extended Euclidean algorithm for bigints. Returns [g, x, y] with a*x + b*y = g. */
function egcd(a: bigint, b: bigint): [bigint, bigint, bigint] {
  if (b === 0n) return [a, 1n, 0n];
  const [g, x1, y1] = egcd(b, a % b);
  return [g, y1, x1 - (a / b) * y1];
}

/** a^-1 mod m (a must be invertible mod m). */
function modInverse(a: bigint, m: bigint): bigint {
  const [g, x] = egcd(((a % m) + m) % m, m);
  if (g !== 1n) throw new Error('modular inverse does not exist');
  return ((x % m) + m) % m;
}

/**
 * Compute the Montgomery / Barrett constants used by the shaders.
 * Mirrors utils.ts `compute_misc_params` for the fields we actually need.
 */
export function computeMontConstants(p: bigint, num_words: number, word_size: number) {
  const r_mont = 1n << BigInt(num_words * word_size); // Montgomery radix R
  // n0 = (-p^-1 mod R) mod 2^word_size
  const p_inv_r = modInverse(p, r_mont);
  const neg_p_inv_r = r_mont - p_inv_r;
  const n0 = neg_p_inv_r & ((1n << BigInt(word_size)) - 1n);

  // Barrett-Domb m = floor(2^(2p + z) / p), where p = bitlen(p), z = num_words*word_size - p.
  const p_bitlength = p.toString(2).length;
  const z = num_words * word_size - p_bitlength;
  const mu = (1n << BigInt(2 * p_bitlength + z)) / p;

  const r_mod_p = r_mont % p;
  const rinv = modInverse(r_mod_p, p);

  return {
    r_mont,
    r_mod_p,
    rinv,
    n0,
    p_bitlength,
    slack: num_words * word_size - p_bitlength,
    w_mask: (1 << word_size) - 1,
    mu,
  };
}

/**
 * Build the default mustache context for BLS12-377 kernel rendering. Probes
 * may merge extra vars (workgroup_size, num_columns, ...) on top of this.
 */
export function defaultCtx(params: Bls12_377Params): Record<string, unknown> {
  const { p, word_size, num_words } = params;
  const mont = computeMontConstants(p, num_words, word_size);
  const p_limbs = genLimbsCode(p, 'p', num_words, word_size);
  // `r_limbs` in the shader refers to R mod p (the Montgomery radix reduced)
  // per shader_manager.ts ctx (see gen_convert_points_and_decomp_scalars_shader)
  const r_limbs = genLimbsCode(mont.r_mod_p, 'r', num_words, word_size);
  const mu_limbs = genLimbsCode(mont.mu, 'mu', num_words, word_size);

  return {
    num_words,
    word_size,
    mask: (1 << word_size) - 1,
    n0: mont.n0.toString(),
    two_pow_word_size: 2 ** word_size,
    two_pow_chunk_size: 2 ** params.chunk_size,
    chunk_size: params.chunk_size,
    index_shift: 2 ** (params.chunk_size - 1),
    p_limbs,
    r_limbs,
    mu_limbs,
    num_words_mul_two: num_words * 2,
    num_words_plus_one: num_words + 1,
    slack: mont.slack,
    w_mask: mont.w_mask,
    recompile: '',
    // Helpful scalar-field chunks
    num_subtasks: Math.ceil(256 / params.chunk_size),
  };
}

// --------------------------------------------------------------------------
// Template resolution + mustache-compatible renderer
// --------------------------------------------------------------------------

// Vite eagerly resolves every .wgsl file in the Penumbra submission tree.
// The `wgslRawLoader` plugin in harness/vite.config.ts rewrites each match
// so the default export is the raw WGSL text as a string.
const WGSL_MODULES = import.meta.glob<{ default: string }>(
  '../../../vendor/td-kwj-webgpu-msm/src/submission/**/*.wgsl',
  { eager: true },
);

/**
 * Map of *short* paths (relative to submission/) to the raw WGSL string.
 * Also indexed by filename-without-extension for partial-name resolution.
 */
const WGSL_BY_SUBMISSION_PATH = new Map<string, string>();
const WGSL_BY_PARTIAL_NAME = new Map<string, string>();

for (const [fullPath, mod] of Object.entries(WGSL_MODULES)) {
  const submissionIdx = fullPath.indexOf('submission/');
  const shortPath = submissionIdx >= 0 ? fullPath.slice(submissionIdx + 'submission/'.length) : fullPath;
  WGSL_BY_SUBMISSION_PATH.set(shortPath, mod.default);

  // Partial name = basename without the `.template.wgsl` or `.wgsl` suffix.
  const base = shortPath.split('/').pop()!.replace(/\.template\.wgsl$|\.wgsl$/, '');
  WGSL_BY_PARTIAL_NAME.set(base, mod.default);
}

/**
 * Well-known Penumbra partial names → WGSL filename basenames. These keys
 * are how shader_manager.ts hands partials to mustache.render, which may
 * differ from the file basename (e.g. `ec_funcs` maps to `ec_bls12_377`).
 */
const PARTIAL_ALIASES: Record<string, string> = {
  structs: 'structs',
  bigint_funcs: 'bigint',
  field_funcs: 'field',
  barrett_funcs: 'barrett',
  montgomery_product_funcs: 'mont_pro_product',
  extract_word_from_bytes_le_funcs: 'extract_word_from_bytes_le',
  ec_funcs: 'ec_bls12_377',
};

function resolvePartial(name: string): string | undefined {
  const alias = PARTIAL_ALIASES[name] ?? name;
  return WGSL_BY_PARTIAL_NAME.get(alias);
}

/**
 * Minimal mustache-compatible renderer. See the file header for scope.
 * Partials are rendered recursively against the same ctx (mustache default).
 */
function renderMustache(src: string, ctx: Record<string, unknown>, depth = 0): string {
  if (depth > 8) throw new Error('mustache partial recursion too deep');

  // Tag pattern:
  //   {{{ name }}}     unescaped var (3-brace)
  //   {{> name }}      partial include (with optional space after {{)
  //   {{ name }}       variable (2-brace)
  // Whitespace inside the braces is tolerated and stripped before lookup.
  const tag = /\{\{\{\s*([^}]+?)\s*\}\}\}|\{\{\s*(>\s*[^}]+?|[^}]+?)\s*\}\}/g;

  return src.replace(tag, (_match, tripleName: string | undefined, doubleBody: string | undefined) => {
    // Triple-brace: unescaped var substitution.
    if (tripleName != null) {
      const v = ctx[tripleName.trim()];
      return v == null ? '' : String(v);
    }
    if (doubleBody == null) return '';
    const body = doubleBody.trim();

    // Partial include: {{> name}} or {{ > name}}.
    if (body.startsWith('>')) {
      const name = body.slice(1).trim();
      const part = resolvePartial(name);
      if (part == null) {
        throw new Error(`mustache partial not found: ${name}`);
      }
      return renderMustache(part, ctx, depth + 1);
    }

    const v = ctx[body];
    return v == null ? '' : String(v);
  });
}

/**
 * Render a template located at `relPathFromSubmissionRoot` against ctx.
 * Paths are relative to vendor/td-kwj-webgpu-msm/src/submission/ — e.g.
 *   'implementation/wgsl/cuzk/convert_point_coords_and_decompose_scalars.template.wgsl'
 *   'miscellaneous/wgsl/preaggregation_stage_1.template.wgsl'
 *
 * Call shapes (both supported):
 *   renderTemplate(path, ctx)              // 2-arg: ctx merged over defaultCtx(bls12_377)
 *   renderTemplate(path, params, extraCtx) // 3-arg: params overrides defaults, extraCtx on top
 *
 * Return type is a `string` (synchronous) — resolution is in-memory via
 * `import.meta.glob` + string substitution with no async I/O. The function
 * is still declared returning `string` (not Promise) so callers that `await`
 * it just get the string back via standard Promise-unwrapping semantics.
 */
export function renderTemplate(
  relPathFromSubmissionRoot: string,
  ctxOrParams?: Record<string, unknown> | Bls12_377Params,
  extraCtx?: Record<string, unknown>,
): string {
  const src = WGSL_BY_SUBMISSION_PATH.get(relPathFromSubmissionRoot);
  if (src == null) {
    const available = [...WGSL_BY_SUBMISSION_PATH.keys()].slice(0, 10).join(', ');
    throw new Error(
      `renderTemplate: ${relPathFromSubmissionRoot} not found. First 10 keys: ${available}`,
    );
  }

  // Figure out the effective ctx. `defaultCtx(bls12_377)` is always the base
  // so probe authors don't have to re-supply limb strings, word_size, etc.
  let paramsArg: Bls12_377Params | undefined;
  let extraArg: Record<string, unknown> | undefined;

  if (extraCtx !== undefined) {
    // 3-arg form: ctxOrParams is treated as Bls12_377Params (or a partial).
    paramsArg = ctxOrParams as Bls12_377Params | undefined;
    extraArg = extraCtx;
  } else {
    // 2-arg form: the single ctx object is merged on top of defaults.
    extraArg = ctxOrParams as Record<string, unknown> | undefined;
  }

  // The default ctx needs a valid bls12_377 params bag. If the caller didn't
  // give us one, fall back to the shared constants.
  // Delayed require to avoid a hard circular dep at module init time.
  const baseParams: Bls12_377Params =
    paramsArg && typeof paramsArg.p === 'bigint'
      ? paramsArg
      : (getFallbackBlsParams() as Bls12_377Params);

  const merged = {
    ...defaultCtx(baseParams),
    ...(extraArg ?? {}),
  };
  return renderMustache(src, merged);
}

// Lazy loader for the default BLS12-377 params object — we avoid importing
// bls12-377-params.ts at the top of framework.ts because framework.ts is the
// module bls12-377-params.ts imports *from* for types. Keeping this lazy is
// a belt-and-braces safeguard against TS module-graph surprises.
let _fallbackBls: Bls12_377Params | undefined;
function getFallbackBlsParams(): Bls12_377Params {
  if (_fallbackBls) return _fallbackBls;
  // Inline the constants so this function never triggers a runtime import.
  _fallbackBls = {
    word_size: 13,
    num_words: 30,
    chunk_size: 4,
    bls12_377_b: 1n,
    p: BigInt(
      '0x01ae3a4617c510eac63b05c06ca1493b1a22d9f300f5138f1ef3622fba094800170b5d44300000008508c00000000001',
    ),
    r: BigInt(
      '0x12ab655e9a2ca55660b44d1e5c37b00159aa76fed00000010a11800000000001',
    ),
  };
  return _fallbackBls;
}

// --------------------------------------------------------------------------
// Timeout helper
// --------------------------------------------------------------------------

export interface TimeoutSentinel {
  __timeout: true;
  label: string;
}

export function isTimeout(x: unknown): x is TimeoutSentinel {
  return !!x && typeof x === 'object' && (x as TimeoutSentinel).__timeout === true;
}

/**
 * Run fn with a wall-clock timeout cap. If fn doesn't resolve within `ms`,
 * resolves to a TimeoutSentinel instead of hanging the caller. Note: the
 * underlying GPU work cannot actually be cancelled — this just prevents the
 * promise chain from waiting forever. If a compute dispatch truly wedges
 * the driver, the tab will still need to be closed.
 */
export async function runWithTimeout<T>(
  fn: () => Promise<T>,
  ms: number,
  label: string,
): Promise<T | TimeoutSentinel> {
  let handle: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<TimeoutSentinel>((resolve) => {
    handle = setTimeout(() => resolve({ __timeout: true, label }), ms);
  });
  try {
    return await Promise.race([fn(), timeout]);
  } finally {
    if (handle) clearTimeout(handle);
  }
}
