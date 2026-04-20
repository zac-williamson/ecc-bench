;; generated for w=30, n=7, n*w=210
(module 
  (export "memory" (memory $memory))
  (memory $memory 1024)
  (export "dataOffset" (global $dataOffset))
  (export "barrett" (func $barrett))
  (func $barrett (param $x i32)
    (local $tmp i64) (local $carry i64)
    (local $l00 i64) (local $l01 i64) (local $l02 i64) (local $l03 i64) 
    (local $l04 i64) (local $l05 i64) (local $l06 i64) 
    (local $lp00 i64) (local $lp01 i64) (local $lp02 i64) (local $lp03 i64) 
    (local $lp04 i64) (local $lp05 i64) (local $lp06 i64) 
    ;; extract l := highest 191 bits of x = x >> 191
    ;; load l := x[6..14] = (x >> 6*30)
    ;; then do l >>= 11 (because 11 = 191 - 6*30)
    (local.set $tmp (i64.load offset=48 (local.get $x)))
    (i64.shr_u (local.get $tmp) (i64.const 11))
    (i64.and (i64.shl (local.tee $tmp (i64.load offset=56 (local.get $x))) (i64.const 19)) (i64.const 0x3fffffff))
    i64.or
    (local.set $l00)
    (i64.shr_u (local.get $tmp) (i64.const 11))
    (i64.and (i64.shl (local.tee $tmp (i64.load offset=64 (local.get $x))) (i64.const 19)) (i64.const 0x3fffffff))
    i64.or
    (local.set $l01)
    (i64.shr_u (local.get $tmp) (i64.const 11))
    (i64.and (i64.shl (local.tee $tmp (i64.load offset=72 (local.get $x))) (i64.const 19)) (i64.const 0x3fffffff))
    i64.or
    (local.set $l02)
    (i64.shr_u (local.get $tmp) (i64.const 11))
    (i64.and (i64.shl (local.tee $tmp (i64.load offset=80 (local.get $x))) (i64.const 19)) (i64.const 0x3fffffff))
    i64.or
    (local.set $l03)
    (i64.shr_u (local.get $tmp) (i64.const 11))
    (i64.and (i64.shl (local.tee $tmp (i64.load offset=88 (local.get $x))) (i64.const 19)) (i64.const 0x3fffffff))
    i64.or
    (local.set $l04)
    (i64.shr_u (local.get $tmp) (i64.const 11))
    (i64.and (i64.shl (local.tee $tmp (i64.load offset=96 (local.get $x))) (i64.const 19)) (i64.const 0x3fffffff))
    i64.or
    (local.set $l05)
    (i64.shr_u (local.get $tmp) (i64.const 11))
    (i64.and (i64.shl (local.tee $tmp (i64.load offset=104 (local.get $x))) (i64.const 19)) (i64.const 0x3fffffff))
    i64.or
    (local.set $l06)
    ;; l = [l * m / 2^N]; the first 5 output limbs are neglected
    (i64.mul (local.get $l00) (i64.const 0x3b1f82cf))
    (i64.mul (local.get $l01) (i64.const 0x176eb9c7))
    i64.add
    (i64.mul (local.get $l02) (i64.const 0x51dce9b))
    i64.add
    (i64.mul (local.get $l03) (i64.const 0x2f5d625f))
    i64.add
    (i64.mul (local.get $l04) (i64.const 0x28c48c95))
    i64.add
    (i64.mul (local.get $l05) (i64.const 0x3318b6cc))
    i64.add
    (i64.const 30) i64.shr_u
    (i64.mul (local.get $l00) (i64.const 0x2d91d232))
    i64.add
    (i64.mul (local.get $l01) (i64.const 0x3b1f82cf))
    i64.add
    (i64.mul (local.get $l02) (i64.const 0x176eb9c7))
    i64.add
    (i64.mul (local.get $l03) (i64.const 0x51dce9b))
    i64.add
    (i64.mul (local.get $l04) (i64.const 0x2f5d625f))
    i64.add
    (i64.mul (local.get $l05) (i64.const 0x28c48c95))
    i64.add
    (i64.mul (local.get $l06) (i64.const 0x3318b6cc))
    i64.add
    (i64.const 30) i64.shr_u
    (i64.mul (local.get $l01) (i64.const 0x2d91d232))
    i64.add
    (i64.mul (local.get $l02) (i64.const 0x3b1f82cf))
    i64.add
    (i64.mul (local.get $l03) (i64.const 0x176eb9c7))
    i64.add
    (i64.mul (local.get $l04) (i64.const 0x51dce9b))
    i64.add
    (i64.mul (local.get $l05) (i64.const 0x2f5d625f))
    i64.add
    (i64.mul (local.get $l06) (i64.const 0x28c48c95))
    i64.add
    (local.tee $tmp) (i64.const 0x3fffffff) i64.and
    (local.set $l00)
    (i64.shr_u (local.get $tmp) (i64.const 30))
    (i64.mul (local.get $l02) (i64.const 0x2d91d232))
    i64.add
    (i64.mul (local.get $l03) (i64.const 0x3b1f82cf))
    i64.add
    (i64.mul (local.get $l04) (i64.const 0x176eb9c7))
    i64.add
    (i64.mul (local.get $l05) (i64.const 0x51dce9b))
    i64.add
    (i64.mul (local.get $l06) (i64.const 0x2f5d625f))
    i64.add
    (local.tee $tmp) (i64.const 0x3fffffff) i64.and
    (local.set $l01)
    (i64.shr_u (local.get $tmp) (i64.const 30))
    (i64.mul (local.get $l03) (i64.const 0x2d91d232))
    i64.add
    (i64.mul (local.get $l04) (i64.const 0x3b1f82cf))
    i64.add
    (i64.mul (local.get $l05) (i64.const 0x176eb9c7))
    i64.add
    (i64.mul (local.get $l06) (i64.const 0x51dce9b))
    i64.add
    (local.tee $tmp) (i64.const 0x3fffffff) i64.and
    (local.set $l02)
    (i64.shr_u (local.get $tmp) (i64.const 30))
    (i64.mul (local.get $l04) (i64.const 0x2d91d232))
    i64.add
    (i64.mul (local.get $l05) (i64.const 0x3b1f82cf))
    i64.add
    (i64.mul (local.get $l06) (i64.const 0x176eb9c7))
    i64.add
    (local.tee $tmp) (i64.const 0x3fffffff) i64.and
    (local.set $l03)
    (i64.shr_u (local.get $tmp) (i64.const 30))
    (i64.mul (local.get $l05) (i64.const 0x2d91d232))
    i64.add
    (i64.mul (local.get $l06) (i64.const 0x3b1f82cf))
    i64.add
    (local.tee $tmp) (i64.const 0x3fffffff) i64.and
    (local.set $l04)
    (i64.shr_u (local.get $tmp) (i64.const 30))
    (i64.mul (local.get $l06) (i64.const 0x2d91d232))
    i64.add
    (local.tee $tmp) (i64.const 0x3fffffff) i64.and
    (local.set $l05)
    (i64.shr_u (local.get $tmp) (i64.const 30))
    (local.set $l06)
    ;; (l*p)[0..n]
    (i64.mul (local.get $l00) (i64.const 0x399c90dd))
    (local.set $lp00)
    (i64.mul (local.get $l00) (i64.const 0x2c5fa99a))
    (i64.mul (local.get $l01) (i64.const 0x399c90dd))
    i64.add
    (local.set $lp01)
    (i64.mul (local.get $l00) (i64.const 0x18daaa78))
    (i64.mul (local.get $l01) (i64.const 0x2c5fa99a))
    i64.add
    (i64.mul (local.get $l02) (i64.const 0x399c90dd))
    i64.add
    (local.set $lp02)
    (i64.mul (local.get $l00) (i64.const 0x3f104223))
    (i64.mul (local.get $l01) (i64.const 0x18daaa78))
    i64.add
    (i64.mul (local.get $l02) (i64.const 0x2c5fa99a))
    i64.add
    (i64.mul (local.get $l03) (i64.const 0x399c90dd))
    i64.add
    (local.set $lp03)
    (i64.mul (local.get $l00) (i64.const 0x2917585b))
    (i64.mul (local.get $l01) (i64.const 0x3f104223))
    i64.add
    (i64.mul (local.get $l02) (i64.const 0x18daaa78))
    i64.add
    (i64.mul (local.get $l03) (i64.const 0x2c5fa99a))
    i64.add
    (i64.mul (local.get $l04) (i64.const 0x399c90dd))
    i64.add
    (local.set $lp04)
    (i64.mul (local.get $l00) (i64.const 0x135e7506))
    (i64.mul (local.get $l01) (i64.const 0x2917585b))
    i64.add
    (i64.mul (local.get $l02) (i64.const 0x3f104223))
    i64.add
    (i64.mul (local.get $l03) (i64.const 0x18daaa78))
    i64.add
    (i64.mul (local.get $l04) (i64.const 0x2c5fa99a))
    i64.add
    (i64.mul (local.get $l05) (i64.const 0x399c90dd))
    i64.add
    (local.set $lp05)
    (i64.mul (local.get $l00) (i64.const 0xb3c))
    (i64.mul (local.get $l01) (i64.const 0x135e7506))
    i64.add
    (i64.mul (local.get $l02) (i64.const 0x2917585b))
    i64.add
    (i64.mul (local.get $l03) (i64.const 0x3f104223))
    i64.add
    (i64.mul (local.get $l04) (i64.const 0x18daaa78))
    i64.add
    (i64.mul (local.get $l05) (i64.const 0x2c5fa99a))
    i64.add
    (i64.mul (local.get $l06) (i64.const 0x399c90dd))
    i64.add
    (local.set $lp06)
    ;; x|lo = x - l*p to the low n limbs of x
    (i64.load offset=0 (local.get $x))
    (local.get $lp00)
    i64.sub
    (local.set $tmp)
    (i64.store offset=0 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (i64.shr_s (local.get $tmp) (i64.const 30))
    (i64.load offset=8 (local.get $x))
    i64.add
    (local.get $lp01)
    i64.sub
    (local.set $tmp)
    (i64.store offset=8 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (i64.shr_s (local.get $tmp) (i64.const 30))
    (i64.load offset=16 (local.get $x))
    i64.add
    (local.get $lp02)
    i64.sub
    (local.set $tmp)
    (i64.store offset=16 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (i64.shr_s (local.get $tmp) (i64.const 30))
    (i64.load offset=24 (local.get $x))
    i64.add
    (local.get $lp03)
    i64.sub
    (local.set $tmp)
    (i64.store offset=24 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (i64.shr_s (local.get $tmp) (i64.const 30))
    (i64.load offset=32 (local.get $x))
    i64.add
    (local.get $lp04)
    i64.sub
    (local.set $tmp)
    (i64.store offset=32 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (i64.shr_s (local.get $tmp) (i64.const 30))
    (i64.load offset=40 (local.get $x))
    i64.add
    (local.get $lp05)
    i64.sub
    (local.set $tmp)
    (i64.store offset=40 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (i64.shr_s (local.get $tmp) (i64.const 30))
    (i64.load offset=48 (local.get $x))
    i64.add
    (local.get $lp06)
    i64.sub
    (local.set $tmp)
    (i64.store offset=48 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    ;; x|hi = l
    (i64.store offset=56 (local.get $x) (local.get $l00))
    (i64.store offset=64 (local.get $x) (local.get $l01))
    (i64.store offset=72 (local.get $x) (local.get $l02))
    (i64.store offset=80 (local.get $x) (local.get $l03))
    (i64.store offset=88 (local.get $x) (local.get $l04))
    (i64.store offset=96 (local.get $x) (local.get $l05))
    (i64.store offset=104 (local.get $x) (local.get $l06))
  )
  (export "multiplySchoolbook" (func $multiplySchoolbook))
  (func $multiplySchoolbook (param $xy i32) (param $x i32) (param $y i32)
    (local $tmp i64)
    (local $x00 i64) (local $x01 i64) (local $x02 i64) (local $x03 i64) 
    (local $x04 i64) (local $x05 i64) (local $x06 i64) 
    (local $y00 i64) (local $y01 i64) (local $y02 i64) (local $y03 i64) 
    (local $y04 i64) (local $y05 i64) (local $y06 i64) 
    (local.set $x00 (i64.load offset=0 (local.get $x)))
    (local.set $x01 (i64.load offset=8 (local.get $x)))
    (local.set $x02 (i64.load offset=16 (local.get $x)))
    (local.set $x03 (i64.load offset=24 (local.get $x)))
    (local.set $x04 (i64.load offset=32 (local.get $x)))
    (local.set $x05 (i64.load offset=40 (local.get $x)))
    (local.set $x06 (i64.load offset=48 (local.get $x)))
    (local.set $y00 (i64.load offset=0 (local.get $y)))
    (local.set $y01 (i64.load offset=8 (local.get $y)))
    (local.set $y02 (i64.load offset=16 (local.get $y)))
    (local.set $y03 (i64.load offset=24 (local.get $y)))
    (local.set $y04 (i64.load offset=32 (local.get $y)))
    (local.set $y05 (i64.load offset=40 (local.get $y)))
    (local.set $y06 (i64.load offset=48 (local.get $y)))
    ;; multiply in 7x7 steps
    ;; k = 0
    (i64.mul (local.get $x00) (local.get $y00))
    (local.set $tmp)
    (i64.store offset=0 (local.get $xy) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (i64.shr_u (local.get $tmp) (i64.const 30))
    ;; k = 1
    (i64.mul (local.get $x00) (local.get $y01))
    i64.add
    (i64.mul (local.get $x01) (local.get $y00))
    i64.add
    (local.set $tmp)
    (i64.store offset=8 (local.get $xy) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (i64.shr_u (local.get $tmp) (i64.const 30))
    ;; k = 2
    (i64.mul (local.get $x00) (local.get $y02))
    i64.add
    (i64.mul (local.get $x01) (local.get $y01))
    i64.add
    (i64.mul (local.get $x02) (local.get $y00))
    i64.add
    (local.set $tmp)
    (i64.store offset=16 (local.get $xy) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (i64.shr_u (local.get $tmp) (i64.const 30))
    ;; k = 3
    (i64.mul (local.get $x00) (local.get $y03))
    i64.add
    (i64.mul (local.get $x01) (local.get $y02))
    i64.add
    (i64.mul (local.get $x02) (local.get $y01))
    i64.add
    (i64.mul (local.get $x03) (local.get $y00))
    i64.add
    (local.set $tmp)
    (i64.store offset=24 (local.get $xy) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (i64.shr_u (local.get $tmp) (i64.const 30))
    ;; k = 4
    (i64.mul (local.get $x00) (local.get $y04))
    i64.add
    (i64.mul (local.get $x01) (local.get $y03))
    i64.add
    (i64.mul (local.get $x02) (local.get $y02))
    i64.add
    (i64.mul (local.get $x03) (local.get $y01))
    i64.add
    (i64.mul (local.get $x04) (local.get $y00))
    i64.add
    (local.set $tmp)
    (i64.store offset=32 (local.get $xy) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (i64.shr_u (local.get $tmp) (i64.const 30))
    ;; k = 5
    (i64.mul (local.get $x00) (local.get $y05))
    i64.add
    (i64.mul (local.get $x01) (local.get $y04))
    i64.add
    (i64.mul (local.get $x02) (local.get $y03))
    i64.add
    (i64.mul (local.get $x03) (local.get $y02))
    i64.add
    (i64.mul (local.get $x04) (local.get $y01))
    i64.add
    (i64.mul (local.get $x05) (local.get $y00))
    i64.add
    (local.set $tmp)
    (i64.store offset=40 (local.get $xy) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (i64.shr_u (local.get $tmp) (i64.const 30))
    ;; k = 6
    (i64.mul (local.get $x00) (local.get $y06))
    i64.add
    (i64.mul (local.get $x01) (local.get $y05))
    i64.add
    (i64.mul (local.get $x02) (local.get $y04))
    i64.add
    (i64.mul (local.get $x03) (local.get $y03))
    i64.add
    (i64.mul (local.get $x04) (local.get $y02))
    i64.add
    (i64.mul (local.get $x05) (local.get $y01))
    i64.add
    (i64.mul (local.get $x06) (local.get $y00))
    i64.add
    (local.set $tmp)
    (i64.store offset=48 (local.get $xy) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (i64.shr_u (local.get $tmp) (i64.const 30))
    ;; k = 7
    (i64.mul (local.get $x01) (local.get $y06))
    i64.add
    (i64.mul (local.get $x02) (local.get $y05))
    i64.add
    (i64.mul (local.get $x03) (local.get $y04))
    i64.add
    (i64.mul (local.get $x04) (local.get $y03))
    i64.add
    (i64.mul (local.get $x05) (local.get $y02))
    i64.add
    (i64.mul (local.get $x06) (local.get $y01))
    i64.add
    (local.set $tmp)
    (i64.store offset=56 (local.get $xy) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (i64.shr_u (local.get $tmp) (i64.const 30))
    ;; k = 8
    (i64.mul (local.get $x02) (local.get $y06))
    i64.add
    (i64.mul (local.get $x03) (local.get $y05))
    i64.add
    (i64.mul (local.get $x04) (local.get $y04))
    i64.add
    (i64.mul (local.get $x05) (local.get $y03))
    i64.add
    (i64.mul (local.get $x06) (local.get $y02))
    i64.add
    (local.set $tmp)
    (i64.store offset=64 (local.get $xy) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (i64.shr_u (local.get $tmp) (i64.const 30))
    ;; k = 9
    (i64.mul (local.get $x03) (local.get $y06))
    i64.add
    (i64.mul (local.get $x04) (local.get $y05))
    i64.add
    (i64.mul (local.get $x05) (local.get $y04))
    i64.add
    (i64.mul (local.get $x06) (local.get $y03))
    i64.add
    (local.set $tmp)
    (i64.store offset=72 (local.get $xy) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (i64.shr_u (local.get $tmp) (i64.const 30))
    ;; k = 10
    (i64.mul (local.get $x04) (local.get $y06))
    i64.add
    (i64.mul (local.get $x05) (local.get $y05))
    i64.add
    (i64.mul (local.get $x06) (local.get $y04))
    i64.add
    (local.set $tmp)
    (i64.store offset=80 (local.get $xy) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (i64.shr_u (local.get $tmp) (i64.const 30))
    ;; k = 11
    (i64.mul (local.get $x05) (local.get $y06))
    i64.add
    (i64.mul (local.get $x06) (local.get $y05))
    i64.add
    (local.set $tmp)
    (i64.store offset=88 (local.get $xy) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (i64.shr_u (local.get $tmp) (i64.const 30))
    ;; k = 12
    (i64.mul (local.get $x06) (local.get $y06))
    i64.add
    (local.set $tmp)
    (i64.store offset=96 (local.get $xy) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (i64.shr_u (local.get $tmp) (i64.const 30))
    ;; k = 13
    (local.set $tmp)
    (i64.store offset=104 (local.get $xy) (local.get $tmp))
    (call $barrett (local.get $xy))
  )
  (export "benchMultiplyBarrett" (func $benchMultiplyBarrett))
  (func $benchMultiplyBarrett (param $x i32) (param $N i32)
    (local $i i32)
    (local.set $i (i32.const 0))
    (loop 
      (call $multiplySchoolbook (local.get $x) (local.get $x) (local.get $x))
      (br_if 0 (i32.ne (local.get $N) (local.tee $i (i32.add (local.get $i) (i32.const 1)))))
    )
  )
  (export "decompose" (func $decompose))
  (func $decompose (param $x i32)
    (call $barrett (local.get $x))
    (call $reduceByOne (local.get $x))
  )
  (export "reduceByOne" (func $reduceByOne))
  (func $reduceByOne (param $r i32)
    (local $tmp i64) (local $carry i64) (local $l i32)
    (local.set $l (i32.add (local.get $r) (i32.const 56)))
    (block 
      (local.set $tmp (i64.load offset=48 (local.get $r)))
      (br_if 1 (i64.lt_u (local.get $tmp) (i64.const 0xb3c)))
      (br_if 0 (i64.ne (local.get $tmp) (i64.const 0xb3c)))
      (local.set $tmp (i64.load offset=40 (local.get $r)))
      (br_if 1 (i64.lt_u (local.get $tmp) (i64.const 0x135e7506)))
      (br_if 0 (i64.ne (local.get $tmp) (i64.const 0x135e7506)))
      (local.set $tmp (i64.load offset=32 (local.get $r)))
      (br_if 1 (i64.lt_u (local.get $tmp) (i64.const 0x2917585b)))
      (br_if 0 (i64.ne (local.get $tmp) (i64.const 0x2917585b)))
      (local.set $tmp (i64.load offset=24 (local.get $r)))
      (br_if 1 (i64.lt_u (local.get $tmp) (i64.const 0x3f104223)))
      (br_if 0 (i64.ne (local.get $tmp) (i64.const 0x3f104223)))
      (local.set $tmp (i64.load offset=16 (local.get $r)))
      (br_if 1 (i64.lt_u (local.get $tmp) (i64.const 0x18daaa78)))
      (br_if 0 (i64.ne (local.get $tmp) (i64.const 0x18daaa78)))
      (local.set $tmp (i64.load offset=8 (local.get $r)))
      (br_if 1 (i64.lt_u (local.get $tmp) (i64.const 0x2c5fa99a)))
      (br_if 0 (i64.ne (local.get $tmp) (i64.const 0x2c5fa99a)))
      (local.set $tmp (i64.load offset=0 (local.get $r)))
      (br_if 1 (i64.lt_u (local.get $tmp) (i64.const 0x399c90dd)))
      (br_if 0 (i64.ne (local.get $tmp) (i64.const 0x399c90dd)))
    )
    (local.set $carry (i64.const 0))
    ;; i = 0
    (i64.add (i64.load offset=0 (local.get $r)) (local.get $carry))
    (i64.const 0x399c90dd)
    i64.sub
    (local.set $tmp)
    (i64.store offset=0 (local.get $r) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $carry (i64.shr_s (local.get $tmp) (i64.const 30)))
    ;; i = 1
    (i64.add (i64.load offset=8 (local.get $r)) (local.get $carry))
    (i64.const 0x2c5fa99a)
    i64.sub
    (local.set $tmp)
    (i64.store offset=8 (local.get $r) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $carry (i64.shr_s (local.get $tmp) (i64.const 30)))
    ;; i = 2
    (i64.add (i64.load offset=16 (local.get $r)) (local.get $carry))
    (i64.const 0x18daaa78)
    i64.sub
    (local.set $tmp)
    (i64.store offset=16 (local.get $r) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $carry (i64.shr_s (local.get $tmp) (i64.const 30)))
    ;; i = 3
    (i64.add (i64.load offset=24 (local.get $r)) (local.get $carry))
    (i64.const 0x3f104223)
    i64.sub
    (local.set $tmp)
    (i64.store offset=24 (local.get $r) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $carry (i64.shr_s (local.get $tmp) (i64.const 30)))
    ;; i = 4
    (i64.add (i64.load offset=32 (local.get $r)) (local.get $carry))
    (i64.const 0x2917585b)
    i64.sub
    (local.set $tmp)
    (i64.store offset=32 (local.get $r) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $carry (i64.shr_s (local.get $tmp) (i64.const 30)))
    ;; i = 5
    (i64.add (i64.load offset=40 (local.get $r)) (local.get $carry))
    (i64.const 0x135e7506)
    i64.sub
    (local.set $tmp)
    (i64.store offset=40 (local.get $r) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $carry (i64.shr_s (local.get $tmp) (i64.const 30)))
    ;; i = 6
    (i64.add (i64.load offset=48 (local.get $r)) (local.get $carry))
    (i64.const 0xb3c)
    i64.sub
    (local.set $tmp)
    (i64.store offset=48 (local.get $r) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $carry (i64.shr_s (local.get $tmp) (i64.const 30)))
    (local.set $carry (i64.const 1))
    ;; i = 0
    (i64.add (i64.load offset=0 (local.get $l)) (local.get $carry))
    (local.set $tmp)
    (i64.store offset=0 (local.get $l) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $carry (i64.shr_s (local.get $tmp) (i64.const 30)))
    ;; i = 1
    (i64.add (i64.load offset=8 (local.get $l)) (local.get $carry))
    (local.set $tmp)
    (i64.store offset=8 (local.get $l) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $carry (i64.shr_s (local.get $tmp) (i64.const 30)))
    ;; i = 2
    (i64.add (i64.load offset=16 (local.get $l)) (local.get $carry))
    (local.set $tmp)
    (i64.store offset=16 (local.get $l) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $carry (i64.shr_s (local.get $tmp) (i64.const 30)))
    ;; i = 3
    (i64.add (i64.load offset=24 (local.get $l)) (local.get $carry))
    (local.set $tmp)
    (i64.store offset=24 (local.get $l) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $carry (i64.shr_s (local.get $tmp) (i64.const 30)))
    ;; i = 4
    (i64.add (i64.load offset=32 (local.get $l)) (local.get $carry))
    (local.set $tmp)
    (i64.store offset=32 (local.get $l) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $carry (i64.shr_s (local.get $tmp) (i64.const 30)))
    ;; i = 5
    (i64.add (i64.load offset=40 (local.get $l)) (local.get $carry))
    (local.set $tmp)
    (i64.store offset=40 (local.get $l) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $carry (i64.shr_s (local.get $tmp) (i64.const 30)))
    ;; i = 6
    (i64.add (i64.load offset=48 (local.get $l)) (local.get $carry))
    (local.set $tmp)
    (i64.store offset=48 (local.get $l) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $carry (i64.shr_s (local.get $tmp) (i64.const 30)))
  )
  (export "toPackedBytes" (func $toPackedBytes))
  ;; converts 7x30-bit representation (1 int64 per 30-bit limb) to packed 24-byte representation
  (func $toPackedBytes (param $bytes i32) (param $x i32)
    (local $tmp i64)
    (i64.shl (i64.load offset=0 (local.get $x)) (i64.const 0))
    (local.get $tmp)
    i64.or
    (local.set $tmp)
    (i64.store offset=0 (local.get $bytes) (i64.and (local.get $tmp) (i64.const 0xffffff)))
    (local.set $tmp (i64.shr_u (local.get $tmp) (i64.const 24)))
    (i64.shl (i64.load offset=8 (local.get $x)) (i64.const 6))
    (local.get $tmp)
    i64.or
    (local.set $tmp)
    (i64.store offset=3 (local.get $bytes) (i64.and (local.get $tmp) (i64.const 0xffffffff)))
    (local.set $tmp (i64.shr_u (local.get $tmp) (i64.const 32)))
    (i64.shl (i64.load offset=16 (local.get $x)) (i64.const 4))
    (local.get $tmp)
    i64.or
    (local.set $tmp)
    (i64.store offset=7 (local.get $bytes) (i64.and (local.get $tmp) (i64.const 0xffffffff)))
    (local.set $tmp (i64.shr_u (local.get $tmp) (i64.const 32)))
    (i64.shl (i64.load offset=24 (local.get $x)) (i64.const 2))
    (local.get $tmp)
    i64.or
    (local.set $tmp)
    (i64.store offset=11 (local.get $bytes) (i64.and (local.get $tmp) (i64.const 0xffffffff)))
    (local.set $tmp (i64.shr_u (local.get $tmp) (i64.const 32)))
    (i64.shl (i64.load offset=32 (local.get $x)) (i64.const 0))
    (local.get $tmp)
    i64.or
    (local.set $tmp)
    (i64.store offset=15 (local.get $bytes) (i64.and (local.get $tmp) (i64.const 0xffffff)))
    (local.set $tmp (i64.shr_u (local.get $tmp) (i64.const 24)))
    (i64.shl (i64.load offset=40 (local.get $x)) (i64.const 6))
    (local.get $tmp)
    i64.or
    (local.set $tmp)
    (i64.store offset=18 (local.get $bytes) (i64.and (local.get $tmp) (i64.const 0xffffffff)))
    (local.set $tmp (i64.shr_u (local.get $tmp) (i64.const 32)))
    (i64.shl (i64.load offset=48 (local.get $x)) (i64.const 4))
    (local.get $tmp)
    i64.or
    (local.set $tmp)
    (i64.store offset=22 (local.get $bytes) (i64.and (local.get $tmp) (i64.const 0xffffffff)))
    (local.set $tmp (i64.shr_u (local.get $tmp) (i64.const 32)))
  )
  (export "fromPackedBytes" (func $fromPackedBytes))
  ;; recovers 7x30-bit representation (1 int64 per 30-bit limb) from packed 24-byte representation
  (func $fromPackedBytes (param $x i32) (param $bytes i32)
    (local $tmp i64) (local $chunk i64)
    (local.set $tmp (i64.const 0))
    (i64.shl (local.tee $chunk (i64.load offset=0 (local.get $bytes))) (i64.const 0))
    (local.get $tmp)
    i64.or
    (local.set $tmp)
    (i64.store offset=0 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $tmp (i64.shr_u (local.get $chunk) (i64.const 30)))
    (i64.store offset=8 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $tmp (i64.shr_u (local.get $tmp) (i64.const 30)))
    (i64.shl (local.tee $chunk (i64.load offset=8 (local.get $bytes))) (i64.const 4))
    (local.get $tmp)
    i64.or
    (local.set $tmp)
    (i64.store offset=16 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $tmp (i64.shr_u (local.get $chunk) (i64.const 26)))
    (i64.store offset=24 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $tmp (i64.shr_u (local.get $tmp) (i64.const 30)))
    (i64.shl (local.tee $chunk (i64.load offset=16 (local.get $bytes))) (i64.const 8))
    (local.get $tmp)
    i64.or
    (local.set $tmp)
    (i64.store offset=32 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $tmp (i64.shr_u (local.get $chunk) (i64.const 22)))
    (i64.store offset=40 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $tmp (i64.shr_u (local.get $tmp) (i64.const 30)))
    (i64.shl (local.tee $chunk (i64.load offset=24 (local.get $bytes))) (i64.const 12))
    (local.get $tmp)
    i64.or
    (local.set $tmp)
    (i64.store offset=48 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $tmp (i64.shr_u (local.get $chunk) (i64.const 18)))
  )
  (export "fromPackedBytesDouble" (func $fromPackedBytesDouble))
  ;; recovers 2x7x30-bit representation (1 int64 per 30-bit limb) from packed 2x24-byte representation of a full scalar
  (func $fromPackedBytesDouble (param $x i32) (param $bytes i32)
    (local $tmp i64) (local $chunk i64)
    (local.set $tmp (i64.const 0))
    (i64.shl (local.tee $chunk (i64.load offset=0 (local.get $bytes))) (i64.const 0))
    (local.get $tmp)
    i64.or
    (local.set $tmp)
    (i64.store offset=0 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $tmp (i64.shr_u (local.get $chunk) (i64.const 30)))
    (i64.store offset=8 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $tmp (i64.shr_u (local.get $tmp) (i64.const 30)))
    (i64.shl (local.tee $chunk (i64.load offset=8 (local.get $bytes))) (i64.const 4))
    (local.get $tmp)
    i64.or
    (local.set $tmp)
    (i64.store offset=16 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $tmp (i64.shr_u (local.get $chunk) (i64.const 26)))
    (i64.store offset=24 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $tmp (i64.shr_u (local.get $tmp) (i64.const 30)))
    (i64.shl (local.tee $chunk (i64.load offset=16 (local.get $bytes))) (i64.const 8))
    (local.get $tmp)
    i64.or
    (local.set $tmp)
    (i64.store offset=32 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $tmp (i64.shr_u (local.get $chunk) (i64.const 22)))
    (i64.store offset=40 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $tmp (i64.shr_u (local.get $tmp) (i64.const 30)))
    (i64.shl (local.tee $chunk (i64.load offset=24 (local.get $bytes))) (i64.const 12))
    (local.get $tmp)
    i64.or
    (local.set $tmp)
    (i64.store offset=48 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $tmp (i64.shr_u (local.get $chunk) (i64.const 18)))
    (i64.store offset=56 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $tmp (i64.shr_u (local.get $tmp) (i64.const 30)))
    (i64.shl (local.tee $chunk (i64.load offset=32 (local.get $bytes))) (i64.const 16))
    (local.get $tmp)
    i64.or
    (local.set $tmp)
    (i64.store offset=64 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $tmp (i64.shr_u (local.get $chunk) (i64.const 14)))
    (i64.store offset=72 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $tmp (i64.shr_u (local.get $tmp) (i64.const 30)))
    (i64.shl (local.tee $chunk (i64.load offset=40 (local.get $bytes))) (i64.const 20))
    (local.get $tmp)
    i64.or
    (local.set $tmp)
    (i64.store offset=80 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $tmp (i64.shr_u (local.get $chunk) (i64.const 10)))
    (i64.store offset=88 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $tmp (i64.shr_u (local.get $tmp) (i64.const 30)))
    (i64.shl (local.tee $chunk (i64.load offset=48 (local.get $bytes))) (i64.const 24))
    (local.get $tmp)
    i64.or
    (local.set $tmp)
    (i64.store offset=96 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $tmp (i64.shr_u (local.get $chunk) (i64.const 6)))
    (i64.store offset=104 (local.get $x) (i64.and (local.get $tmp) (i64.const 0x3fffffff)))
    (local.set $tmp (i64.shr_u (local.get $tmp) (i64.const 30)))
  )
  (export "extractBitSlice" (func $extractBitSlice))
  (func $extractBitSlice (param $x i32) (param $startBit i32) (param $bitLength i32) (result i32)
    (local $endBit i32) (local $startLimb i32) (local $endLimb i32)
    (local.set $endBit (i32.add (local.get $startBit) (local.get $bitLength)))
    (local.set $startLimb (i32.div_u (local.get $startBit) (i32.const 30)))
    (local.set $startBit (i32.sub (local.get $startBit) (i32.mul (local.get $startLimb) (i32.const 30))))
    (local.set $endLimb (i32.div_u (local.get $endBit) (i32.const 30)))
    (local.set $endBit (i32.sub (local.get $endBit) (i32.mul (local.get $endLimb) (i32.const 30))))
    (i32.gt_u (local.get $endLimb) (i32.const 6))
    if
      (local.set $endBit (i32.const 30))
      (local.set $endLimb (i32.const 6))
    end
    (i32.eq (local.get $startLimb) (local.get $endLimb))
    if
      (i64.load offset=0 (i32.add (local.get $x) (i32.shl (local.get $startLimb) (i32.const 3))))
      i32.wrap_i64
      (i32.sub (i32.shl (i32.const 1) (local.get $endBit)) (i32.const 1))
      i32.and
      (local.get $startBit)
      i32.shr_u
      return
    end
    (i64.load offset=0 (i32.add (local.get $x) (i32.shl (local.get $startLimb) (i32.const 3))))
    i32.wrap_i64
    (local.get $startBit)
    i32.shr_u
    (i64.load offset=0 (i32.add (local.get $x) (i32.shl (i32.add (local.get $startLimb) (i32.const 1)) (i32.const 3))))
    i32.wrap_i64
    (i32.sub (i32.shl (i32.const 1) (local.get $endBit)) (i32.const 1))
    i32.and
    (i32.shl (i32.sub (i32.const 30) (local.get $startBit)))
    i32.or
  )
  (global $dataOffset i32 (i32.const 0))
)
