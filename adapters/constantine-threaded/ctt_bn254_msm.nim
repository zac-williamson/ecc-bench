# Multi-threaded (pthreaded/WASM) BN254 G1 MSM shim for constantine.
# Inputs/outputs identical to adapters/constantine/ctt_bn254_msm.nim:
#   points:  N * 64 bytes, [x_le || y_le] per point, standard form (not Montgomery)
#   scalars: N * 32 bytes, little-endian scalars (no reduction performed)
#   n:       number of (scalar, point) pairs
#   numThreads: explicit thread count (sizes the Weave/Constantine threadpool).
#                 When <= 1 the caller asks for serial execution.
#   out:     64 bytes, [x_le || y_le]
#
# Compiled via `nim c` with --threads:on, emitted as C through --compileOnly
# and linked with emcc -pthread / USE_PTHREADS=1 into a pthread-aware wasm module.

{.push raises: [].}

import
  constantine/named/algebras,
  constantine/math/ec_shortweierstrass,
  constantine/math/arithmetic,
  constantine/math/elliptic/ec_multi_scalar_mul,
  constantine/math/elliptic/ec_multi_scalar_mul_parallel,
  constantine/math/io/[io_bigints, io_fields, io_ec],
  constantine/platforms/abstractions,
  constantine/threadpool/threadpool

type
  BN254G1Aff = EC_ShortW_Aff[Fp[BN254_Snarks], G1]
  BN254G1Prj = EC_ShortW_Prj[Fp[BN254_Snarks], G1]
  FpBN = Fp[BN254_Snarks]
  FrBN = Fr[BN254_Snarks]

proc readFpLE(dst: var FpBN, src: ptr UncheckedArray[byte], off: int) =
  var tmp: array[32, byte]
  for i in 0 ..< 32:
    tmp[i] = src[off + i]
  var big: BigInt[254]
  discard big.unmarshal(tmp, littleEndian)
  dst.fromBig(big)

proc readFrLE(dst: var FrBN, src: ptr UncheckedArray[byte], off: int) =
  var tmp: array[32, byte]
  for i in 0 ..< 32:
    tmp[i] = src[off + i]
  var big: BigInt[254]
  discard big.unmarshal(tmp, littleEndian)
  dst.fromBig(big)

proc writeFpLE(out_buf: ptr UncheckedArray[byte], off: int, src: FpBN) =
  var big: BigInt[254]
  big.fromField(src)
  var tmp: array[32, byte]
  discard tmp.marshal(big, littleEndian)
  for i in 0 ..< 32:
    out_buf[off + i] = tmp[i]

proc ctt_msm_bn254_g1*(
    out_xy64: ptr UncheckedArray[byte],
    points_64N: ptr UncheckedArray[byte],
    scalars_32N: ptr UncheckedArray[byte],
    n: csize_t,
    numThreads: cint): cint {.exportc, cdecl.} =
  ## Returns 0 on success, negative on error.
  if n == 0:
    for i in 0 ..< 64:
      out_xy64[i] = 0
    return 0

  let N = int(n)
  var pts = newSeq[BN254G1Aff](N)
  var scl = newSeq[FrBN](N)

  for i in 0 ..< N:
    readFpLE(pts[i].x, points_64N, i * 64)
    readFpLE(pts[i].y, points_64N, i * 64 + 32)
    readFrLE(scl[i], scalars_32N, i * 32)

  var r: BN254G1Prj

  if numThreads <= 1:
    # Single-threaded fallback (no threadpool allocated).
    r.multiScalarMul_vartime(scl, pts)
  else:
    var tp: Threadpool
    try:
      tp = Threadpool.new(int(numThreads))
    except ResourceExhaustedError:
      return -2
    tp.multiScalarMul_vartime_parallel(r, scl, pts)
    tp.shutdown()

  var aff: BN254G1Aff
  aff.affine(r)

  writeFpLE(out_xy64, 0, aff.x)
  writeFpLE(out_xy64, 32, aff.y)
  return 0

{.pop.}
