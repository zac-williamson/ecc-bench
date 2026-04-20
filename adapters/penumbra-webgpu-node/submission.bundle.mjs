var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b2) => (typeof require !== "undefined" ? require : a)[b2]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// ../../vendor/td-kwj-webgpu-msm/node_modules/big-integer/BigInteger.js
var require_BigInteger = __commonJS({
  "../../vendor/td-kwj-webgpu-msm/node_modules/big-integer/BigInteger.js"(exports, module) {
    var bigInt2 = function(undefined2) {
      "use strict";
      var BASE = 1e7, LOG_BASE = 7, MAX_INT = 9007199254740992, MAX_INT_ARR = smallToArray(MAX_INT), DEFAULT_ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyz";
      var supportsNativeBigInt = typeof BigInt === "function";
      function Integer(v, radix, alphabet, caseSensitive) {
        if (typeof v === "undefined") return Integer[0];
        if (typeof radix !== "undefined") return +radix === 10 && !alphabet ? parseValue(v) : parseBase(v, radix, alphabet, caseSensitive);
        return parseValue(v);
      }
      function BigInteger(value, sign) {
        this.value = value;
        this.sign = sign;
        this.isSmall = false;
      }
      BigInteger.prototype = Object.create(Integer.prototype);
      function SmallInteger(value) {
        this.value = value;
        this.sign = value < 0;
        this.isSmall = true;
      }
      SmallInteger.prototype = Object.create(Integer.prototype);
      function NativeBigInt(value) {
        this.value = value;
      }
      NativeBigInt.prototype = Object.create(Integer.prototype);
      function isPrecise(n) {
        return -MAX_INT < n && n < MAX_INT;
      }
      function smallToArray(n) {
        if (n < 1e7)
          return [n];
        if (n < 1e14)
          return [n % 1e7, Math.floor(n / 1e7)];
        return [n % 1e7, Math.floor(n / 1e7) % 1e7, Math.floor(n / 1e14)];
      }
      function arrayToSmall(arr) {
        trim(arr);
        var length = arr.length;
        if (length < 4 && compareAbs(arr, MAX_INT_ARR) < 0) {
          switch (length) {
            case 0:
              return 0;
            case 1:
              return arr[0];
            case 2:
              return arr[0] + arr[1] * BASE;
            default:
              return arr[0] + (arr[1] + arr[2] * BASE) * BASE;
          }
        }
        return arr;
      }
      function trim(v) {
        var i3 = v.length;
        while (v[--i3] === 0) ;
        v.length = i3 + 1;
      }
      function createArray(length) {
        var x = new Array(length);
        var i3 = -1;
        while (++i3 < length) {
          x[i3] = 0;
        }
        return x;
      }
      function truncate(n) {
        if (n > 0) return Math.floor(n);
        return Math.ceil(n);
      }
      function add(a, b2) {
        var l_a = a.length, l_b = b2.length, r2 = new Array(l_a), carry = 0, base = BASE, sum, i3;
        for (i3 = 0; i3 < l_b; i3++) {
          sum = a[i3] + b2[i3] + carry;
          carry = sum >= base ? 1 : 0;
          r2[i3] = sum - carry * base;
        }
        while (i3 < l_a) {
          sum = a[i3] + carry;
          carry = sum === base ? 1 : 0;
          r2[i3++] = sum - carry * base;
        }
        if (carry > 0) r2.push(carry);
        return r2;
      }
      function addAny(a, b2) {
        if (a.length >= b2.length) return add(a, b2);
        return add(b2, a);
      }
      function addSmall(a, carry) {
        var l2 = a.length, r2 = new Array(l2), base = BASE, sum, i3;
        for (i3 = 0; i3 < l2; i3++) {
          sum = a[i3] - base + carry;
          carry = Math.floor(sum / base);
          r2[i3] = sum - carry * base;
          carry += 1;
        }
        while (carry > 0) {
          r2[i3++] = carry % base;
          carry = Math.floor(carry / base);
        }
        return r2;
      }
      BigInteger.prototype.add = function(v) {
        var n = parseValue(v);
        if (this.sign !== n.sign) {
          return this.subtract(n.negate());
        }
        var a = this.value, b2 = n.value;
        if (n.isSmall) {
          return new BigInteger(addSmall(a, Math.abs(b2)), this.sign);
        }
        return new BigInteger(addAny(a, b2), this.sign);
      };
      BigInteger.prototype.plus = BigInteger.prototype.add;
      SmallInteger.prototype.add = function(v) {
        var n = parseValue(v);
        var a = this.value;
        if (a < 0 !== n.sign) {
          return this.subtract(n.negate());
        }
        var b2 = n.value;
        if (n.isSmall) {
          if (isPrecise(a + b2)) return new SmallInteger(a + b2);
          b2 = smallToArray(Math.abs(b2));
        }
        return new BigInteger(addSmall(b2, Math.abs(a)), a < 0);
      };
      SmallInteger.prototype.plus = SmallInteger.prototype.add;
      NativeBigInt.prototype.add = function(v) {
        return new NativeBigInt(this.value + parseValue(v).value);
      };
      NativeBigInt.prototype.plus = NativeBigInt.prototype.add;
      function subtract(a, b2) {
        var a_l = a.length, b_l = b2.length, r2 = new Array(a_l), borrow = 0, base = BASE, i3, difference;
        for (i3 = 0; i3 < b_l; i3++) {
          difference = a[i3] - borrow - b2[i3];
          if (difference < 0) {
            difference += base;
            borrow = 1;
          } else borrow = 0;
          r2[i3] = difference;
        }
        for (i3 = b_l; i3 < a_l; i3++) {
          difference = a[i3] - borrow;
          if (difference < 0) difference += base;
          else {
            r2[i3++] = difference;
            break;
          }
          r2[i3] = difference;
        }
        for (; i3 < a_l; i3++) {
          r2[i3] = a[i3];
        }
        trim(r2);
        return r2;
      }
      function subtractAny(a, b2, sign) {
        var value;
        if (compareAbs(a, b2) >= 0) {
          value = subtract(a, b2);
        } else {
          value = subtract(b2, a);
          sign = !sign;
        }
        value = arrayToSmall(value);
        if (typeof value === "number") {
          if (sign) value = -value;
          return new SmallInteger(value);
        }
        return new BigInteger(value, sign);
      }
      function subtractSmall(a, b2, sign) {
        var l2 = a.length, r2 = new Array(l2), carry = -b2, base = BASE, i3, difference;
        for (i3 = 0; i3 < l2; i3++) {
          difference = a[i3] + carry;
          carry = Math.floor(difference / base);
          difference %= base;
          r2[i3] = difference < 0 ? difference + base : difference;
        }
        r2 = arrayToSmall(r2);
        if (typeof r2 === "number") {
          if (sign) r2 = -r2;
          return new SmallInteger(r2);
        }
        return new BigInteger(r2, sign);
      }
      BigInteger.prototype.subtract = function(v) {
        var n = parseValue(v);
        if (this.sign !== n.sign) {
          return this.add(n.negate());
        }
        var a = this.value, b2 = n.value;
        if (n.isSmall)
          return subtractSmall(a, Math.abs(b2), this.sign);
        return subtractAny(a, b2, this.sign);
      };
      BigInteger.prototype.minus = BigInteger.prototype.subtract;
      SmallInteger.prototype.subtract = function(v) {
        var n = parseValue(v);
        var a = this.value;
        if (a < 0 !== n.sign) {
          return this.add(n.negate());
        }
        var b2 = n.value;
        if (n.isSmall) {
          return new SmallInteger(a - b2);
        }
        return subtractSmall(b2, Math.abs(a), a >= 0);
      };
      SmallInteger.prototype.minus = SmallInteger.prototype.subtract;
      NativeBigInt.prototype.subtract = function(v) {
        return new NativeBigInt(this.value - parseValue(v).value);
      };
      NativeBigInt.prototype.minus = NativeBigInt.prototype.subtract;
      BigInteger.prototype.negate = function() {
        return new BigInteger(this.value, !this.sign);
      };
      SmallInteger.prototype.negate = function() {
        var sign = this.sign;
        var small = new SmallInteger(-this.value);
        small.sign = !sign;
        return small;
      };
      NativeBigInt.prototype.negate = function() {
        return new NativeBigInt(-this.value);
      };
      BigInteger.prototype.abs = function() {
        return new BigInteger(this.value, false);
      };
      SmallInteger.prototype.abs = function() {
        return new SmallInteger(Math.abs(this.value));
      };
      NativeBigInt.prototype.abs = function() {
        return new NativeBigInt(this.value >= 0 ? this.value : -this.value);
      };
      function multiplyLong(a, b2) {
        var a_l = a.length, b_l = b2.length, l2 = a_l + b_l, r2 = createArray(l2), base = BASE, product, carry, i3, a_i, b_j;
        for (i3 = 0; i3 < a_l; ++i3) {
          a_i = a[i3];
          for (var j = 0; j < b_l; ++j) {
            b_j = b2[j];
            product = a_i * b_j + r2[i3 + j];
            carry = Math.floor(product / base);
            r2[i3 + j] = product - carry * base;
            r2[i3 + j + 1] += carry;
          }
        }
        trim(r2);
        return r2;
      }
      function multiplySmall(a, b2) {
        var l2 = a.length, r2 = new Array(l2), base = BASE, carry = 0, product, i3;
        for (i3 = 0; i3 < l2; i3++) {
          product = a[i3] * b2 + carry;
          carry = Math.floor(product / base);
          r2[i3] = product - carry * base;
        }
        while (carry > 0) {
          r2[i3++] = carry % base;
          carry = Math.floor(carry / base);
        }
        return r2;
      }
      function shiftLeft(x, n) {
        var r2 = [];
        while (n-- > 0) r2.push(0);
        return r2.concat(x);
      }
      function multiplyKaratsuba(x, y) {
        var n = Math.max(x.length, y.length);
        if (n <= 30) return multiplyLong(x, y);
        n = Math.ceil(n / 2);
        var b2 = x.slice(n), a = x.slice(0, n), d2 = y.slice(n), c = y.slice(0, n);
        var ac = multiplyKaratsuba(a, c), bd = multiplyKaratsuba(b2, d2), abcd = multiplyKaratsuba(addAny(a, b2), addAny(c, d2));
        var product = addAny(addAny(ac, shiftLeft(subtract(subtract(abcd, ac), bd), n)), shiftLeft(bd, 2 * n));
        trim(product);
        return product;
      }
      function useKaratsuba(l1, l2) {
        return -0.012 * l1 - 0.012 * l2 + 15e-6 * l1 * l2 > 0;
      }
      BigInteger.prototype.multiply = function(v) {
        var n = parseValue(v), a = this.value, b2 = n.value, sign = this.sign !== n.sign, abs;
        if (n.isSmall) {
          if (b2 === 0) return Integer[0];
          if (b2 === 1) return this;
          if (b2 === -1) return this.negate();
          abs = Math.abs(b2);
          if (abs < BASE) {
            return new BigInteger(multiplySmall(a, abs), sign);
          }
          b2 = smallToArray(abs);
        }
        if (useKaratsuba(a.length, b2.length))
          return new BigInteger(multiplyKaratsuba(a, b2), sign);
        return new BigInteger(multiplyLong(a, b2), sign);
      };
      BigInteger.prototype.times = BigInteger.prototype.multiply;
      function multiplySmallAndArray(a, b2, sign) {
        if (a < BASE) {
          return new BigInteger(multiplySmall(b2, a), sign);
        }
        return new BigInteger(multiplyLong(b2, smallToArray(a)), sign);
      }
      SmallInteger.prototype._multiplyBySmall = function(a) {
        if (isPrecise(a.value * this.value)) {
          return new SmallInteger(a.value * this.value);
        }
        return multiplySmallAndArray(Math.abs(a.value), smallToArray(Math.abs(this.value)), this.sign !== a.sign);
      };
      BigInteger.prototype._multiplyBySmall = function(a) {
        if (a.value === 0) return Integer[0];
        if (a.value === 1) return this;
        if (a.value === -1) return this.negate();
        return multiplySmallAndArray(Math.abs(a.value), this.value, this.sign !== a.sign);
      };
      SmallInteger.prototype.multiply = function(v) {
        return parseValue(v)._multiplyBySmall(this);
      };
      SmallInteger.prototype.times = SmallInteger.prototype.multiply;
      NativeBigInt.prototype.multiply = function(v) {
        return new NativeBigInt(this.value * parseValue(v).value);
      };
      NativeBigInt.prototype.times = NativeBigInt.prototype.multiply;
      function square(a) {
        var l2 = a.length, r2 = createArray(l2 + l2), base = BASE, product, carry, i3, a_i, a_j;
        for (i3 = 0; i3 < l2; i3++) {
          a_i = a[i3];
          carry = 0 - a_i * a_i;
          for (var j = i3; j < l2; j++) {
            a_j = a[j];
            product = 2 * (a_i * a_j) + r2[i3 + j] + carry;
            carry = Math.floor(product / base);
            r2[i3 + j] = product - carry * base;
          }
          r2[i3 + l2] = carry;
        }
        trim(r2);
        return r2;
      }
      BigInteger.prototype.square = function() {
        return new BigInteger(square(this.value), false);
      };
      SmallInteger.prototype.square = function() {
        var value = this.value * this.value;
        if (isPrecise(value)) return new SmallInteger(value);
        return new BigInteger(square(smallToArray(Math.abs(this.value))), false);
      };
      NativeBigInt.prototype.square = function(v) {
        return new NativeBigInt(this.value * this.value);
      };
      function divMod1(a, b2) {
        var a_l = a.length, b_l = b2.length, base = BASE, result = createArray(b2.length), divisorMostSignificantDigit = b2[b_l - 1], lambda = Math.ceil(base / (2 * divisorMostSignificantDigit)), remainder = multiplySmall(a, lambda), divisor = multiplySmall(b2, lambda), quotientDigit, shift, carry, borrow, i3, l2, q;
        if (remainder.length <= a_l) remainder.push(0);
        divisor.push(0);
        divisorMostSignificantDigit = divisor[b_l - 1];
        for (shift = a_l - b_l; shift >= 0; shift--) {
          quotientDigit = base - 1;
          if (remainder[shift + b_l] !== divisorMostSignificantDigit) {
            quotientDigit = Math.floor((remainder[shift + b_l] * base + remainder[shift + b_l - 1]) / divisorMostSignificantDigit);
          }
          carry = 0;
          borrow = 0;
          l2 = divisor.length;
          for (i3 = 0; i3 < l2; i3++) {
            carry += quotientDigit * divisor[i3];
            q = Math.floor(carry / base);
            borrow += remainder[shift + i3] - (carry - q * base);
            carry = q;
            if (borrow < 0) {
              remainder[shift + i3] = borrow + base;
              borrow = -1;
            } else {
              remainder[shift + i3] = borrow;
              borrow = 0;
            }
          }
          while (borrow !== 0) {
            quotientDigit -= 1;
            carry = 0;
            for (i3 = 0; i3 < l2; i3++) {
              carry += remainder[shift + i3] - base + divisor[i3];
              if (carry < 0) {
                remainder[shift + i3] = carry + base;
                carry = 0;
              } else {
                remainder[shift + i3] = carry;
                carry = 1;
              }
            }
            borrow += carry;
          }
          result[shift] = quotientDigit;
        }
        remainder = divModSmall(remainder, lambda)[0];
        return [arrayToSmall(result), arrayToSmall(remainder)];
      }
      function divMod2(a, b2) {
        var a_l = a.length, b_l = b2.length, result = [], part = [], base = BASE, guess, xlen, highx, highy, check;
        while (a_l) {
          part.unshift(a[--a_l]);
          trim(part);
          if (compareAbs(part, b2) < 0) {
            result.push(0);
            continue;
          }
          xlen = part.length;
          highx = part[xlen - 1] * base + part[xlen - 2];
          highy = b2[b_l - 1] * base + b2[b_l - 2];
          if (xlen > b_l) {
            highx = (highx + 1) * base;
          }
          guess = Math.ceil(highx / highy);
          do {
            check = multiplySmall(b2, guess);
            if (compareAbs(check, part) <= 0) break;
            guess--;
          } while (guess);
          result.push(guess);
          part = subtract(part, check);
        }
        result.reverse();
        return [arrayToSmall(result), arrayToSmall(part)];
      }
      function divModSmall(value, lambda) {
        var length = value.length, quotient = createArray(length), base = BASE, i3, q, remainder, divisor;
        remainder = 0;
        for (i3 = length - 1; i3 >= 0; --i3) {
          divisor = remainder * base + value[i3];
          q = truncate(divisor / lambda);
          remainder = divisor - q * lambda;
          quotient[i3] = q | 0;
        }
        return [quotient, remainder | 0];
      }
      function divModAny(self, v) {
        var value, n = parseValue(v);
        if (supportsNativeBigInt) {
          return [new NativeBigInt(self.value / n.value), new NativeBigInt(self.value % n.value)];
        }
        var a = self.value, b2 = n.value;
        var quotient;
        if (b2 === 0) throw new Error("Cannot divide by zero");
        if (self.isSmall) {
          if (n.isSmall) {
            return [new SmallInteger(truncate(a / b2)), new SmallInteger(a % b2)];
          }
          return [Integer[0], self];
        }
        if (n.isSmall) {
          if (b2 === 1) return [self, Integer[0]];
          if (b2 == -1) return [self.negate(), Integer[0]];
          var abs = Math.abs(b2);
          if (abs < BASE) {
            value = divModSmall(a, abs);
            quotient = arrayToSmall(value[0]);
            var remainder = value[1];
            if (self.sign) remainder = -remainder;
            if (typeof quotient === "number") {
              if (self.sign !== n.sign) quotient = -quotient;
              return [new SmallInteger(quotient), new SmallInteger(remainder)];
            }
            return [new BigInteger(quotient, self.sign !== n.sign), new SmallInteger(remainder)];
          }
          b2 = smallToArray(abs);
        }
        var comparison = compareAbs(a, b2);
        if (comparison === -1) return [Integer[0], self];
        if (comparison === 0) return [Integer[self.sign === n.sign ? 1 : -1], Integer[0]];
        if (a.length + b2.length <= 200)
          value = divMod1(a, b2);
        else value = divMod2(a, b2);
        quotient = value[0];
        var qSign = self.sign !== n.sign, mod = value[1], mSign = self.sign;
        if (typeof quotient === "number") {
          if (qSign) quotient = -quotient;
          quotient = new SmallInteger(quotient);
        } else quotient = new BigInteger(quotient, qSign);
        if (typeof mod === "number") {
          if (mSign) mod = -mod;
          mod = new SmallInteger(mod);
        } else mod = new BigInteger(mod, mSign);
        return [quotient, mod];
      }
      BigInteger.prototype.divmod = function(v) {
        var result = divModAny(this, v);
        return {
          quotient: result[0],
          remainder: result[1]
        };
      };
      NativeBigInt.prototype.divmod = SmallInteger.prototype.divmod = BigInteger.prototype.divmod;
      BigInteger.prototype.divide = function(v) {
        return divModAny(this, v)[0];
      };
      NativeBigInt.prototype.over = NativeBigInt.prototype.divide = function(v) {
        return new NativeBigInt(this.value / parseValue(v).value);
      };
      SmallInteger.prototype.over = SmallInteger.prototype.divide = BigInteger.prototype.over = BigInteger.prototype.divide;
      BigInteger.prototype.mod = function(v) {
        return divModAny(this, v)[1];
      };
      NativeBigInt.prototype.mod = NativeBigInt.prototype.remainder = function(v) {
        return new NativeBigInt(this.value % parseValue(v).value);
      };
      SmallInteger.prototype.remainder = SmallInteger.prototype.mod = BigInteger.prototype.remainder = BigInteger.prototype.mod;
      BigInteger.prototype.pow = function(v) {
        var n = parseValue(v), a = this.value, b2 = n.value, value, x, y;
        if (b2 === 0) return Integer[1];
        if (a === 0) return Integer[0];
        if (a === 1) return Integer[1];
        if (a === -1) return n.isEven() ? Integer[1] : Integer[-1];
        if (n.sign) {
          return Integer[0];
        }
        if (!n.isSmall) throw new Error("The exponent " + n.toString() + " is too large.");
        if (this.isSmall) {
          if (isPrecise(value = Math.pow(a, b2)))
            return new SmallInteger(truncate(value));
        }
        x = this;
        y = Integer[1];
        while (true) {
          if (b2 & true) {
            y = y.times(x);
            --b2;
          }
          if (b2 === 0) break;
          b2 /= 2;
          x = x.square();
        }
        return y;
      };
      SmallInteger.prototype.pow = BigInteger.prototype.pow;
      NativeBigInt.prototype.pow = function(v) {
        var n = parseValue(v);
        var a = this.value, b2 = n.value;
        var _0 = BigInt(0), _1 = BigInt(1), _2 = BigInt(2);
        if (b2 === _0) return Integer[1];
        if (a === _0) return Integer[0];
        if (a === _1) return Integer[1];
        if (a === BigInt(-1)) return n.isEven() ? Integer[1] : Integer[-1];
        if (n.isNegative()) return new NativeBigInt(_0);
        var x = this;
        var y = Integer[1];
        while (true) {
          if ((b2 & _1) === _1) {
            y = y.times(x);
            --b2;
          }
          if (b2 === _0) break;
          b2 /= _2;
          x = x.square();
        }
        return y;
      };
      BigInteger.prototype.modPow = function(exp, mod) {
        exp = parseValue(exp);
        mod = parseValue(mod);
        if (mod.isZero()) throw new Error("Cannot take modPow with modulus 0");
        var r2 = Integer[1], base = this.mod(mod);
        if (exp.isNegative()) {
          exp = exp.multiply(Integer[-1]);
          base = base.modInv(mod);
        }
        while (exp.isPositive()) {
          if (base.isZero()) return Integer[0];
          if (exp.isOdd()) r2 = r2.multiply(base).mod(mod);
          exp = exp.divide(2);
          base = base.square().mod(mod);
        }
        return r2;
      };
      NativeBigInt.prototype.modPow = SmallInteger.prototype.modPow = BigInteger.prototype.modPow;
      function compareAbs(a, b2) {
        if (a.length !== b2.length) {
          return a.length > b2.length ? 1 : -1;
        }
        for (var i3 = a.length - 1; i3 >= 0; i3--) {
          if (a[i3] !== b2[i3]) return a[i3] > b2[i3] ? 1 : -1;
        }
        return 0;
      }
      BigInteger.prototype.compareAbs = function(v) {
        var n = parseValue(v), a = this.value, b2 = n.value;
        if (n.isSmall) return 1;
        return compareAbs(a, b2);
      };
      SmallInteger.prototype.compareAbs = function(v) {
        var n = parseValue(v), a = Math.abs(this.value), b2 = n.value;
        if (n.isSmall) {
          b2 = Math.abs(b2);
          return a === b2 ? 0 : a > b2 ? 1 : -1;
        }
        return -1;
      };
      NativeBigInt.prototype.compareAbs = function(v) {
        var a = this.value;
        var b2 = parseValue(v).value;
        a = a >= 0 ? a : -a;
        b2 = b2 >= 0 ? b2 : -b2;
        return a === b2 ? 0 : a > b2 ? 1 : -1;
      };
      BigInteger.prototype.compare = function(v) {
        if (v === Infinity) {
          return -1;
        }
        if (v === -Infinity) {
          return 1;
        }
        var n = parseValue(v), a = this.value, b2 = n.value;
        if (this.sign !== n.sign) {
          return n.sign ? 1 : -1;
        }
        if (n.isSmall) {
          return this.sign ? -1 : 1;
        }
        return compareAbs(a, b2) * (this.sign ? -1 : 1);
      };
      BigInteger.prototype.compareTo = BigInteger.prototype.compare;
      SmallInteger.prototype.compare = function(v) {
        if (v === Infinity) {
          return -1;
        }
        if (v === -Infinity) {
          return 1;
        }
        var n = parseValue(v), a = this.value, b2 = n.value;
        if (n.isSmall) {
          return a == b2 ? 0 : a > b2 ? 1 : -1;
        }
        if (a < 0 !== n.sign) {
          return a < 0 ? -1 : 1;
        }
        return a < 0 ? 1 : -1;
      };
      SmallInteger.prototype.compareTo = SmallInteger.prototype.compare;
      NativeBigInt.prototype.compare = function(v) {
        if (v === Infinity) {
          return -1;
        }
        if (v === -Infinity) {
          return 1;
        }
        var a = this.value;
        var b2 = parseValue(v).value;
        return a === b2 ? 0 : a > b2 ? 1 : -1;
      };
      NativeBigInt.prototype.compareTo = NativeBigInt.prototype.compare;
      BigInteger.prototype.equals = function(v) {
        return this.compare(v) === 0;
      };
      NativeBigInt.prototype.eq = NativeBigInt.prototype.equals = SmallInteger.prototype.eq = SmallInteger.prototype.equals = BigInteger.prototype.eq = BigInteger.prototype.equals;
      BigInteger.prototype.notEquals = function(v) {
        return this.compare(v) !== 0;
      };
      NativeBigInt.prototype.neq = NativeBigInt.prototype.notEquals = SmallInteger.prototype.neq = SmallInteger.prototype.notEquals = BigInteger.prototype.neq = BigInteger.prototype.notEquals;
      BigInteger.prototype.greater = function(v) {
        return this.compare(v) > 0;
      };
      NativeBigInt.prototype.gt = NativeBigInt.prototype.greater = SmallInteger.prototype.gt = SmallInteger.prototype.greater = BigInteger.prototype.gt = BigInteger.prototype.greater;
      BigInteger.prototype.lesser = function(v) {
        return this.compare(v) < 0;
      };
      NativeBigInt.prototype.lt = NativeBigInt.prototype.lesser = SmallInteger.prototype.lt = SmallInteger.prototype.lesser = BigInteger.prototype.lt = BigInteger.prototype.lesser;
      BigInteger.prototype.greaterOrEquals = function(v) {
        return this.compare(v) >= 0;
      };
      NativeBigInt.prototype.geq = NativeBigInt.prototype.greaterOrEquals = SmallInteger.prototype.geq = SmallInteger.prototype.greaterOrEquals = BigInteger.prototype.geq = BigInteger.prototype.greaterOrEquals;
      BigInteger.prototype.lesserOrEquals = function(v) {
        return this.compare(v) <= 0;
      };
      NativeBigInt.prototype.leq = NativeBigInt.prototype.lesserOrEquals = SmallInteger.prototype.leq = SmallInteger.prototype.lesserOrEquals = BigInteger.prototype.leq = BigInteger.prototype.lesserOrEquals;
      BigInteger.prototype.isEven = function() {
        return (this.value[0] & 1) === 0;
      };
      SmallInteger.prototype.isEven = function() {
        return (this.value & 1) === 0;
      };
      NativeBigInt.prototype.isEven = function() {
        return (this.value & BigInt(1)) === BigInt(0);
      };
      BigInteger.prototype.isOdd = function() {
        return (this.value[0] & 1) === 1;
      };
      SmallInteger.prototype.isOdd = function() {
        return (this.value & 1) === 1;
      };
      NativeBigInt.prototype.isOdd = function() {
        return (this.value & BigInt(1)) === BigInt(1);
      };
      BigInteger.prototype.isPositive = function() {
        return !this.sign;
      };
      SmallInteger.prototype.isPositive = function() {
        return this.value > 0;
      };
      NativeBigInt.prototype.isPositive = SmallInteger.prototype.isPositive;
      BigInteger.prototype.isNegative = function() {
        return this.sign;
      };
      SmallInteger.prototype.isNegative = function() {
        return this.value < 0;
      };
      NativeBigInt.prototype.isNegative = SmallInteger.prototype.isNegative;
      BigInteger.prototype.isUnit = function() {
        return false;
      };
      SmallInteger.prototype.isUnit = function() {
        return Math.abs(this.value) === 1;
      };
      NativeBigInt.prototype.isUnit = function() {
        return this.abs().value === BigInt(1);
      };
      BigInteger.prototype.isZero = function() {
        return false;
      };
      SmallInteger.prototype.isZero = function() {
        return this.value === 0;
      };
      NativeBigInt.prototype.isZero = function() {
        return this.value === BigInt(0);
      };
      BigInteger.prototype.isDivisibleBy = function(v) {
        var n = parseValue(v);
        if (n.isZero()) return false;
        if (n.isUnit()) return true;
        if (n.compareAbs(2) === 0) return this.isEven();
        return this.mod(n).isZero();
      };
      NativeBigInt.prototype.isDivisibleBy = SmallInteger.prototype.isDivisibleBy = BigInteger.prototype.isDivisibleBy;
      function isBasicPrime(v) {
        var n = v.abs();
        if (n.isUnit()) return false;
        if (n.equals(2) || n.equals(3) || n.equals(5)) return true;
        if (n.isEven() || n.isDivisibleBy(3) || n.isDivisibleBy(5)) return false;
        if (n.lesser(49)) return true;
      }
      function millerRabinTest(n, a) {
        var nPrev = n.prev(), b2 = nPrev, r2 = 0, d2, t2, i3, x;
        while (b2.isEven()) b2 = b2.divide(2), r2++;
        next: for (i3 = 0; i3 < a.length; i3++) {
          if (n.lesser(a[i3])) continue;
          x = bigInt2(a[i3]).modPow(b2, n);
          if (x.isUnit() || x.equals(nPrev)) continue;
          for (d2 = r2 - 1; d2 != 0; d2--) {
            x = x.square().mod(n);
            if (x.isUnit()) return false;
            if (x.equals(nPrev)) continue next;
          }
          return false;
        }
        return true;
      }
      BigInteger.prototype.isPrime = function(strict) {
        var isPrime = isBasicPrime(this);
        if (isPrime !== undefined2) return isPrime;
        var n = this.abs();
        var bits = n.bitLength();
        if (bits <= 64)
          return millerRabinTest(n, [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37]);
        var logN = Math.log(2) * bits.toJSNumber();
        var t2 = Math.ceil(strict === true ? 2 * Math.pow(logN, 2) : logN);
        for (var a = [], i3 = 0; i3 < t2; i3++) {
          a.push(bigInt2(i3 + 2));
        }
        return millerRabinTest(n, a);
      };
      NativeBigInt.prototype.isPrime = SmallInteger.prototype.isPrime = BigInteger.prototype.isPrime;
      BigInteger.prototype.isProbablePrime = function(iterations, rng) {
        var isPrime = isBasicPrime(this);
        if (isPrime !== undefined2) return isPrime;
        var n = this.abs();
        var t2 = iterations === undefined2 ? 5 : iterations;
        for (var a = [], i3 = 0; i3 < t2; i3++) {
          a.push(bigInt2.randBetween(2, n.minus(2), rng));
        }
        return millerRabinTest(n, a);
      };
      NativeBigInt.prototype.isProbablePrime = SmallInteger.prototype.isProbablePrime = BigInteger.prototype.isProbablePrime;
      BigInteger.prototype.modInv = function(n) {
        var t2 = bigInt2.zero, newT = bigInt2.one, r2 = parseValue(n), newR = this.abs(), q, lastT, lastR;
        while (!newR.isZero()) {
          q = r2.divide(newR);
          lastT = t2;
          lastR = r2;
          t2 = newT;
          r2 = newR;
          newT = lastT.subtract(q.multiply(newT));
          newR = lastR.subtract(q.multiply(newR));
        }
        if (!r2.isUnit()) throw new Error(this.toString() + " and " + n.toString() + " are not co-prime");
        if (t2.compare(0) === -1) {
          t2 = t2.add(n);
        }
        if (this.isNegative()) {
          return t2.negate();
        }
        return t2;
      };
      NativeBigInt.prototype.modInv = SmallInteger.prototype.modInv = BigInteger.prototype.modInv;
      BigInteger.prototype.next = function() {
        var value = this.value;
        if (this.sign) {
          return subtractSmall(value, 1, this.sign);
        }
        return new BigInteger(addSmall(value, 1), this.sign);
      };
      SmallInteger.prototype.next = function() {
        var value = this.value;
        if (value + 1 < MAX_INT) return new SmallInteger(value + 1);
        return new BigInteger(MAX_INT_ARR, false);
      };
      NativeBigInt.prototype.next = function() {
        return new NativeBigInt(this.value + BigInt(1));
      };
      BigInteger.prototype.prev = function() {
        var value = this.value;
        if (this.sign) {
          return new BigInteger(addSmall(value, 1), true);
        }
        return subtractSmall(value, 1, this.sign);
      };
      SmallInteger.prototype.prev = function() {
        var value = this.value;
        if (value - 1 > -MAX_INT) return new SmallInteger(value - 1);
        return new BigInteger(MAX_INT_ARR, true);
      };
      NativeBigInt.prototype.prev = function() {
        return new NativeBigInt(this.value - BigInt(1));
      };
      var powersOfTwo = [1];
      while (2 * powersOfTwo[powersOfTwo.length - 1] <= BASE) powersOfTwo.push(2 * powersOfTwo[powersOfTwo.length - 1]);
      var powers2Length = powersOfTwo.length, highestPower2 = powersOfTwo[powers2Length - 1];
      function shift_isSmall(n) {
        return Math.abs(n) <= BASE;
      }
      BigInteger.prototype.shiftLeft = function(v) {
        var n = parseValue(v).toJSNumber();
        if (!shift_isSmall(n)) {
          throw new Error(String(n) + " is too large for shifting.");
        }
        if (n < 0) return this.shiftRight(-n);
        var result = this;
        if (result.isZero()) return result;
        while (n >= powers2Length) {
          result = result.multiply(highestPower2);
          n -= powers2Length - 1;
        }
        return result.multiply(powersOfTwo[n]);
      };
      NativeBigInt.prototype.shiftLeft = SmallInteger.prototype.shiftLeft = BigInteger.prototype.shiftLeft;
      BigInteger.prototype.shiftRight = function(v) {
        var remQuo;
        var n = parseValue(v).toJSNumber();
        if (!shift_isSmall(n)) {
          throw new Error(String(n) + " is too large for shifting.");
        }
        if (n < 0) return this.shiftLeft(-n);
        var result = this;
        while (n >= powers2Length) {
          if (result.isZero() || result.isNegative() && result.isUnit()) return result;
          remQuo = divModAny(result, highestPower2);
          result = remQuo[1].isNegative() ? remQuo[0].prev() : remQuo[0];
          n -= powers2Length - 1;
        }
        remQuo = divModAny(result, powersOfTwo[n]);
        return remQuo[1].isNegative() ? remQuo[0].prev() : remQuo[0];
      };
      NativeBigInt.prototype.shiftRight = SmallInteger.prototype.shiftRight = BigInteger.prototype.shiftRight;
      function bitwise(x, y, fn) {
        y = parseValue(y);
        var xSign = x.isNegative(), ySign = y.isNegative();
        var xRem = xSign ? x.not() : x, yRem = ySign ? y.not() : y;
        var xDigit = 0, yDigit = 0;
        var xDivMod = null, yDivMod = null;
        var result = [];
        while (!xRem.isZero() || !yRem.isZero()) {
          xDivMod = divModAny(xRem, highestPower2);
          xDigit = xDivMod[1].toJSNumber();
          if (xSign) {
            xDigit = highestPower2 - 1 - xDigit;
          }
          yDivMod = divModAny(yRem, highestPower2);
          yDigit = yDivMod[1].toJSNumber();
          if (ySign) {
            yDigit = highestPower2 - 1 - yDigit;
          }
          xRem = xDivMod[0];
          yRem = yDivMod[0];
          result.push(fn(xDigit, yDigit));
        }
        var sum = fn(xSign ? 1 : 0, ySign ? 1 : 0) !== 0 ? bigInt2(-1) : bigInt2(0);
        for (var i3 = result.length - 1; i3 >= 0; i3 -= 1) {
          sum = sum.multiply(highestPower2).add(bigInt2(result[i3]));
        }
        return sum;
      }
      BigInteger.prototype.not = function() {
        return this.negate().prev();
      };
      NativeBigInt.prototype.not = SmallInteger.prototype.not = BigInteger.prototype.not;
      BigInteger.prototype.and = function(n) {
        return bitwise(this, n, function(a, b2) {
          return a & b2;
        });
      };
      NativeBigInt.prototype.and = SmallInteger.prototype.and = BigInteger.prototype.and;
      BigInteger.prototype.or = function(n) {
        return bitwise(this, n, function(a, b2) {
          return a | b2;
        });
      };
      NativeBigInt.prototype.or = SmallInteger.prototype.or = BigInteger.prototype.or;
      BigInteger.prototype.xor = function(n) {
        return bitwise(this, n, function(a, b2) {
          return a ^ b2;
        });
      };
      NativeBigInt.prototype.xor = SmallInteger.prototype.xor = BigInteger.prototype.xor;
      var LOBMASK_I = 1 << 30, LOBMASK_BI = (BASE & -BASE) * (BASE & -BASE) | LOBMASK_I;
      function roughLOB(n) {
        var v = n.value, x = typeof v === "number" ? v | LOBMASK_I : typeof v === "bigint" ? v | BigInt(LOBMASK_I) : v[0] + v[1] * BASE | LOBMASK_BI;
        return x & -x;
      }
      function integerLogarithm(value, base) {
        if (base.compareTo(value) <= 0) {
          var tmp = integerLogarithm(value, base.square(base));
          var p2 = tmp.p;
          var e2 = tmp.e;
          var t2 = p2.multiply(base);
          return t2.compareTo(value) <= 0 ? { p: t2, e: e2 * 2 + 1 } : { p: p2, e: e2 * 2 };
        }
        return { p: bigInt2(1), e: 0 };
      }
      BigInteger.prototype.bitLength = function() {
        var n = this;
        if (n.compareTo(bigInt2(0)) < 0) {
          n = n.negate().subtract(bigInt2(1));
        }
        if (n.compareTo(bigInt2(0)) === 0) {
          return bigInt2(0);
        }
        return bigInt2(integerLogarithm(n, bigInt2(2)).e).add(bigInt2(1));
      };
      NativeBigInt.prototype.bitLength = SmallInteger.prototype.bitLength = BigInteger.prototype.bitLength;
      function max(a, b2) {
        a = parseValue(a);
        b2 = parseValue(b2);
        return a.greater(b2) ? a : b2;
      }
      function min(a, b2) {
        a = parseValue(a);
        b2 = parseValue(b2);
        return a.lesser(b2) ? a : b2;
      }
      function gcd(a, b2) {
        a = parseValue(a).abs();
        b2 = parseValue(b2).abs();
        if (a.equals(b2)) return a;
        if (a.isZero()) return b2;
        if (b2.isZero()) return a;
        var c = Integer[1], d2, t2;
        while (a.isEven() && b2.isEven()) {
          d2 = min(roughLOB(a), roughLOB(b2));
          a = a.divide(d2);
          b2 = b2.divide(d2);
          c = c.multiply(d2);
        }
        while (a.isEven()) {
          a = a.divide(roughLOB(a));
        }
        do {
          while (b2.isEven()) {
            b2 = b2.divide(roughLOB(b2));
          }
          if (a.greater(b2)) {
            t2 = b2;
            b2 = a;
            a = t2;
          }
          b2 = b2.subtract(a);
        } while (!b2.isZero());
        return c.isUnit() ? a : a.multiply(c);
      }
      function lcm(a, b2) {
        a = parseValue(a).abs();
        b2 = parseValue(b2).abs();
        return a.divide(gcd(a, b2)).multiply(b2);
      }
      function randBetween(a, b2, rng) {
        a = parseValue(a);
        b2 = parseValue(b2);
        var usedRNG = rng || Math.random;
        var low = min(a, b2), high = max(a, b2);
        var range = high.subtract(low).add(1);
        if (range.isSmall) return low.add(Math.floor(usedRNG() * range));
        var digits = toBase(range, BASE).value;
        var result = [], restricted = true;
        for (var i3 = 0; i3 < digits.length; i3++) {
          var top = restricted ? digits[i3] + (i3 + 1 < digits.length ? digits[i3 + 1] / BASE : 0) : BASE;
          var digit = truncate(usedRNG() * top);
          result.push(digit);
          if (digit < digits[i3]) restricted = false;
        }
        return low.add(Integer.fromArray(result, BASE, false));
      }
      var parseBase = function(text, base, alphabet, caseSensitive) {
        alphabet = alphabet || DEFAULT_ALPHABET;
        text = String(text);
        if (!caseSensitive) {
          text = text.toLowerCase();
          alphabet = alphabet.toLowerCase();
        }
        var length = text.length;
        var i3;
        var absBase = Math.abs(base);
        var alphabetValues = {};
        for (i3 = 0; i3 < alphabet.length; i3++) {
          alphabetValues[alphabet[i3]] = i3;
        }
        for (i3 = 0; i3 < length; i3++) {
          var c = text[i3];
          if (c === "-") continue;
          if (c in alphabetValues) {
            if (alphabetValues[c] >= absBase) {
              if (c === "1" && absBase === 1) continue;
              throw new Error(c + " is not a valid digit in base " + base + ".");
            }
          }
        }
        base = parseValue(base);
        var digits = [];
        var isNegative = text[0] === "-";
        for (i3 = isNegative ? 1 : 0; i3 < text.length; i3++) {
          var c = text[i3];
          if (c in alphabetValues) digits.push(parseValue(alphabetValues[c]));
          else if (c === "<") {
            var start = i3;
            do {
              i3++;
            } while (text[i3] !== ">" && i3 < text.length);
            digits.push(parseValue(text.slice(start + 1, i3)));
          } else throw new Error(c + " is not a valid character");
        }
        return parseBaseFromArray(digits, base, isNegative);
      };
      function parseBaseFromArray(digits, base, isNegative) {
        var val = Integer[0], pow = Integer[1], i3;
        for (i3 = digits.length - 1; i3 >= 0; i3--) {
          val = val.add(digits[i3].times(pow));
          pow = pow.times(base);
        }
        return isNegative ? val.negate() : val;
      }
      function stringify(digit, alphabet) {
        alphabet = alphabet || DEFAULT_ALPHABET;
        if (digit < alphabet.length) {
          return alphabet[digit];
        }
        return "<" + digit + ">";
      }
      function toBase(n, base) {
        base = bigInt2(base);
        if (base.isZero()) {
          if (n.isZero()) return { value: [0], isNegative: false };
          throw new Error("Cannot convert nonzero numbers to base 0.");
        }
        if (base.equals(-1)) {
          if (n.isZero()) return { value: [0], isNegative: false };
          if (n.isNegative())
            return {
              value: [].concat.apply(
                [],
                Array.apply(null, Array(-n.toJSNumber())).map(Array.prototype.valueOf, [1, 0])
              ),
              isNegative: false
            };
          var arr = Array.apply(null, Array(n.toJSNumber() - 1)).map(Array.prototype.valueOf, [0, 1]);
          arr.unshift([1]);
          return {
            value: [].concat.apply([], arr),
            isNegative: false
          };
        }
        var neg = false;
        if (n.isNegative() && base.isPositive()) {
          neg = true;
          n = n.abs();
        }
        if (base.isUnit()) {
          if (n.isZero()) return { value: [0], isNegative: false };
          return {
            value: Array.apply(null, Array(n.toJSNumber())).map(Number.prototype.valueOf, 1),
            isNegative: neg
          };
        }
        var out = [];
        var left = n, divmod;
        while (left.isNegative() || left.compareAbs(base) >= 0) {
          divmod = left.divmod(base);
          left = divmod.quotient;
          var digit = divmod.remainder;
          if (digit.isNegative()) {
            digit = base.minus(digit).abs();
            left = left.next();
          }
          out.push(digit.toJSNumber());
        }
        out.push(left.toJSNumber());
        return { value: out.reverse(), isNegative: neg };
      }
      function toBaseString(n, base, alphabet) {
        var arr = toBase(n, base);
        return (arr.isNegative ? "-" : "") + arr.value.map(function(x) {
          return stringify(x, alphabet);
        }).join("");
      }
      BigInteger.prototype.toArray = function(radix) {
        return toBase(this, radix);
      };
      SmallInteger.prototype.toArray = function(radix) {
        return toBase(this, radix);
      };
      NativeBigInt.prototype.toArray = function(radix) {
        return toBase(this, radix);
      };
      BigInteger.prototype.toString = function(radix, alphabet) {
        if (radix === undefined2) radix = 10;
        if (radix !== 10 || alphabet) return toBaseString(this, radix, alphabet);
        var v = this.value, l2 = v.length, str = String(v[--l2]), zeros = "0000000", digit;
        while (--l2 >= 0) {
          digit = String(v[l2]);
          str += zeros.slice(digit.length) + digit;
        }
        var sign = this.sign ? "-" : "";
        return sign + str;
      };
      SmallInteger.prototype.toString = function(radix, alphabet) {
        if (radix === undefined2) radix = 10;
        if (radix != 10 || alphabet) return toBaseString(this, radix, alphabet);
        return String(this.value);
      };
      NativeBigInt.prototype.toString = SmallInteger.prototype.toString;
      NativeBigInt.prototype.toJSON = BigInteger.prototype.toJSON = SmallInteger.prototype.toJSON = function() {
        return this.toString();
      };
      BigInteger.prototype.valueOf = function() {
        return parseInt(this.toString(), 10);
      };
      BigInteger.prototype.toJSNumber = BigInteger.prototype.valueOf;
      SmallInteger.prototype.valueOf = function() {
        return this.value;
      };
      SmallInteger.prototype.toJSNumber = SmallInteger.prototype.valueOf;
      NativeBigInt.prototype.valueOf = NativeBigInt.prototype.toJSNumber = function() {
        return parseInt(this.toString(), 10);
      };
      function parseStringValue(v) {
        if (isPrecise(+v)) {
          var x = +v;
          if (x === truncate(x))
            return supportsNativeBigInt ? new NativeBigInt(BigInt(x)) : new SmallInteger(x);
          throw new Error("Invalid integer: " + v);
        }
        var sign = v[0] === "-";
        if (sign) v = v.slice(1);
        var split = v.split(/e/i);
        if (split.length > 2) throw new Error("Invalid integer: " + split.join("e"));
        if (split.length === 2) {
          var exp = split[1];
          if (exp[0] === "+") exp = exp.slice(1);
          exp = +exp;
          if (exp !== truncate(exp) || !isPrecise(exp)) throw new Error("Invalid integer: " + exp + " is not a valid exponent.");
          var text = split[0];
          var decimalPlace = text.indexOf(".");
          if (decimalPlace >= 0) {
            exp -= text.length - decimalPlace - 1;
            text = text.slice(0, decimalPlace) + text.slice(decimalPlace + 1);
          }
          if (exp < 0) throw new Error("Cannot include negative exponent part for integers");
          text += new Array(exp + 1).join("0");
          v = text;
        }
        var isValid = /^([0-9][0-9]*)$/.test(v);
        if (!isValid) throw new Error("Invalid integer: " + v);
        if (supportsNativeBigInt) {
          return new NativeBigInt(BigInt(sign ? "-" + v : v));
        }
        var r2 = [], max2 = v.length, l2 = LOG_BASE, min2 = max2 - l2;
        while (max2 > 0) {
          r2.push(+v.slice(min2, max2));
          min2 -= l2;
          if (min2 < 0) min2 = 0;
          max2 -= l2;
        }
        trim(r2);
        return new BigInteger(r2, sign);
      }
      function parseNumberValue(v) {
        if (supportsNativeBigInt) {
          return new NativeBigInt(BigInt(v));
        }
        if (isPrecise(v)) {
          if (v !== truncate(v)) throw new Error(v + " is not an integer.");
          return new SmallInteger(v);
        }
        return parseStringValue(v.toString());
      }
      function parseValue(v) {
        if (typeof v === "number") {
          return parseNumberValue(v);
        }
        if (typeof v === "string") {
          return parseStringValue(v);
        }
        if (typeof v === "bigint") {
          return new NativeBigInt(v);
        }
        return v;
      }
      for (var i2 = 0; i2 < 1e3; i2++) {
        Integer[i2] = parseValue(i2);
        if (i2 > 0) Integer[-i2] = parseValue(-i2);
      }
      Integer.one = Integer[1];
      Integer.zero = Integer[0];
      Integer.minusOne = Integer[-1];
      Integer.max = max;
      Integer.min = min;
      Integer.gcd = gcd;
      Integer.lcm = lcm;
      Integer.isInstance = function(x) {
        return x instanceof BigInteger || x instanceof SmallInteger || x instanceof NativeBigInt;
      };
      Integer.randBetween = randBetween;
      Integer.fromArray = function(digits, base, isNegative) {
        return parseBaseFromArray(digits.map(parseValue), parseValue(base || 10), isNegative);
      };
      return Integer;
    }();
    if (typeof module !== "undefined" && module.hasOwnProperty("exports")) {
      module.exports = bigInt2;
    }
    if (typeof define === "function" && define.amd) {
      define(function() {
        return bigInt2;
      });
    }
  }
});

// ../../vendor/td-kwj-webgpu-msm/node_modules/@celo/bls12377js/dist/src/defs.js
var require_defs = __commonJS({
  "../../vendor/td-kwj-webgpu-msm/node_modules/@celo/bls12377js/dist/src/defs.js"(exports) {
    "use strict";
    exports.__esModule = true;
    exports.Defs = void 0;
    var bigInt2 = require_BigInteger();
    exports.Defs = {
      modulus: bigInt2("258664426012969094010652733694893533536393512754914660539884262666720468348340822774968888139573360124440321458177"),
      nonresidue: bigInt2("-5"),
      quadraticNonresidue: [
        bigInt2(0),
        bigInt2(1)
      ],
      fByteSize: 48,
      b: bigInt2(1),
      bTwist: [
        bigInt2(0),
        bigInt2("155198655607781456406391640216936120121836107652948796323930557600032281009004493664981332883744016074664192874906")
      ],
      g1Generator: [
        bigInt2("81937999373150964239938255573465948239988671502647976594219695644855304257327692006745978603320413799295628339695"),
        bigInt2("241266749859715473739788878240585681733927191168601896383759122102112907357779751001206799952863815012735208165030")
      ],
      g2Generator: [
        [
          bigInt2("233578398248691099356572568220835526895379068987715365179118596935057653620464273615301663571204657964920925606294"),
          bigInt2("140913150380207355837477652521042157274541796891053068589147167627541651775299824604154852141315666357241556069118")
        ],
        [
          bigInt2("63160294768292073209381361943935198908131692476676907196754037919244929611450776219210369229519898517858833747423"),
          bigInt2("149157405641012693445398062341192467754805999074082136895788947234480009303640899064710353187729182149407503257491")
        ]
      ],
      g1Cofactor: bigInt2("30631250834960419227450344600217059328"),
      g2Cofactor: bigInt2("7923214915284317143930293550643874566881017850177945424769256759165301436616933228209277966774092486467289478618404761412630691835764674559376407658497"),
      blsX: bigInt2("8508c00000000001", 16)
    };
  }
});

// ../../vendor/td-kwj-webgpu-msm/node_modules/@celo/bls12377js/dist/src/f.js
var require_f = __commonJS({
  "../../vendor/td-kwj-webgpu-msm/node_modules/@celo/bls12377js/dist/src/f.js"(exports) {
    "use strict";
    exports.__esModule = true;
    var bigInt2 = require_BigInteger();
    var defs_1 = require_defs();
    var F2 = (
      /** @class */
      function() {
        function F3() {
        }
        F3.fromString = function(num, base) {
          var numBig = bigInt2(num, base);
          if (numBig.compare(defs_1.Defs.modulus) > 0) {
            throw new Error("number too big");
          }
          var f = new F3();
          f.num = numBig;
          return f.makePositive();
        };
        F3.fromBig = function(num) {
          if (num.compare(defs_1.Defs.modulus) > 0) {
            throw new Error("number too big");
          }
          var f = new F3();
          f.num = bigInt2(num);
          return f.makePositive();
        };
        F3.prototype.equals = function(b2) {
          return this.num.equals(b2.num);
        };
        F3.prototype.add = function(b2) {
          return F3.fromBig(this.num.add(b2.num).mod(defs_1.Defs.modulus));
        };
        F3.prototype.subtract = function(b2) {
          return F3.fromBig(this.num.subtract(b2.num).mod(defs_1.Defs.modulus)).makePositive();
        };
        F3.prototype.multiply = function(b2) {
          return F3.fromBig(this.num.multiply(b2.num).mod(defs_1.Defs.modulus)).makePositive();
        };
        F3.prototype.power = function(e2) {
          return F3.fromBig(this.num.modPow(e2, defs_1.Defs.modulus));
        };
        F3.prototype.makePositive = function() {
          var f = new F3();
          if (this.num.isNegative()) {
            f.num = this.num.add(defs_1.Defs.modulus);
          } else {
            f.num = bigInt2(this.num);
          }
          return f;
        };
        F3.prototype.toBig = function() {
          return bigInt2(this.num);
        };
        F3.prototype.sqrt = function() {
          var pminus1over2 = defs_1.Defs.modulus.subtract(1).over(2);
          var one = F3.fromBig(bigInt2(1));
          if (!this.power(pminus1over2).equals(one)) {
            throw new Error("doesn't have a square root");
          }
          var t2 = defs_1.Defs.modulus.subtract(1);
          var s = bigInt2(0);
          while (t2.isEven()) {
            s = s.next();
            t2 = t2.over(2);
          }
          var z = F3.fromBig(defs_1.Defs.nonresidue).power(t2);
          var two = bigInt2(2);
          var w2 = this.power(t2.subtract(1).over(2));
          var a0 = w2.multiply(w2).multiply(this).power(two.pow(s.subtract(1)));
          if (a0.equals(one.negate())) {
            throw new Error("doesn't have a square root");
          }
          var v = bigInt2(s);
          var x = this.multiply(w2);
          var b2 = x.multiply(w2);
          while (!b2.equals(one)) {
            var bb = b2.clone();
            var k = void 0;
            for (k = bigInt2(0); k.compare(s) < 0; k = k.next()) {
              if (bb.equals(one)) {
                break;
              }
              bb = bb.power(two);
            }
            if (!bb.equals(one)) {
              throw new Error("couldn't find a square root");
            }
            w2 = z.power(two.pow(v.subtract(k).subtract(1)));
            z = w2.multiply(w2);
            b2 = b2.multiply(z);
            x = x.multiply(w2);
            v = bigInt2(k);
          }
          return x;
        };
        F3.prototype.inverse = function() {
          return F3.fromBig(this.num.modInv(defs_1.Defs.modulus));
        };
        F3.prototype.negate = function() {
          return F3.fromBig(bigInt2(0).subtract(this.num));
        };
        F3.one = function() {
          return F3.fromBig(bigInt2(1));
        };
        F3.zero = function() {
          return F3.fromBig(bigInt2(0));
        };
        F3.prototype.clone = function() {
          return F3.fromBig(bigInt2(this.num));
        };
        F3.prototype.toString = function(base) {
          return "F(".concat(this.num.toString(base), ")");
        };
        return F3;
      }()
    );
    exports["default"] = F2;
  }
});

// ../../vendor/td-kwj-webgpu-msm/node_modules/@celo/bls12377js/dist/src/f2.js
var require_f2 = __commonJS({
  "../../vendor/td-kwj-webgpu-msm/node_modules/@celo/bls12377js/dist/src/f2.js"(exports) {
    "use strict";
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    exports.__esModule = true;
    var bigInt2 = require_BigInteger();
    var defs_1 = require_defs();
    var f_1 = __importDefault(require_f());
    var F2 = (
      /** @class */
      function() {
        function F22() {
        }
        F22.fromElements = function(c0, c1) {
          var f = new F22();
          f.c0 = c0;
          f.c1 = c1;
          return f;
        };
        F22.prototype.equals = function(b2) {
          return this.c0.equals(b2.c0) && this.c1.equals(b2.c1);
        };
        F22.prototype.add = function(b2) {
          var f = new F22();
          f.c0 = this.c0.add(b2.c0);
          f.c1 = this.c1.add(b2.c1);
          return f;
        };
        F22.prototype.subtract = function(b2) {
          var f = new F22();
          f.c0 = this.c0.subtract(b2.c0);
          f.c1 = this.c1.subtract(b2.c1);
          return f;
        };
        F22.prototype.power = function(e2) {
          var ecopy = bigInt2(e2);
          var bits = [];
          var one = bigInt2(1);
          var bitLength = e2.bitLength().toJSNumber();
          for (var i2 = 0; i2 < bitLength; i2++) {
            bits.unshift(ecopy.and(one).equals(one));
            ecopy = ecopy.shiftRight(1);
          }
          var pow = F22.fromElements(f_1["default"].fromBig(bigInt2(1)), f_1["default"].fromBig(bigInt2(0)));
          for (var i2 = 0; i2 < bitLength; i2++) {
            pow = pow.multiply(pow);
            if (bits[i2]) {
              pow = pow.multiply(this);
            }
          }
          return pow;
        };
        F22.prototype.multiply = function(b2) {
          var f = new F22();
          f.c0 = this.c0.multiply(b2.c0).add(f_1["default"].fromBig(defs_1.Defs.nonresidue).multiply(this.c1).multiply(b2.c1));
          f.c1 = this.c0.multiply(b2.c1).add(this.c1.multiply(b2.c0));
          return f;
        };
        F22.prototype.sqrt = function() {
          var pminus1over2 = defs_1.Defs.modulus.subtract(1).over(2);
          var one = f_1["default"].fromBig(bigInt2(1));
          var zero = f_1["default"].fromBig(bigInt2(0));
          var twoinv = f_1["default"].fromBig(bigInt2(2)).inverse();
          if (this.c1.equals(zero)) {
            return F22.fromElements(this.c0.sqrt(), zero);
          }
          var alpha = this.c0.multiply(this.c0).subtract(f_1["default"].fromBig(defs_1.Defs.nonresidue).multiply(this.c1.multiply(this.c1)));
          if (!alpha.power(pminus1over2).equals(one)) {
            throw new Error("doesn't have a square root");
          }
          alpha = alpha.sqrt();
          var delta = this.c0.add(alpha).multiply(twoinv);
          if (!delta.power(pminus1over2).equals(one)) {
            delta = delta.subtract(alpha);
          }
          var c0 = delta.sqrt();
          var c0inv = c0.inverse();
          var c1 = this.c1.multiply(twoinv).multiply(c0inv);
          return F22.fromElements(c0, c1);
        };
        F22.one = function() {
          return F22.fromElements(f_1["default"].fromBig(bigInt2(1)), f_1["default"].fromBig(bigInt2(0)));
        };
        F22.zero = function() {
          return F22.fromElements(f_1["default"].fromBig(bigInt2(0)), f_1["default"].fromBig(bigInt2(0)));
        };
        F22.prototype.clone = function() {
          return F22.fromElements(this.c0.clone(), this.c1.clone());
        };
        F22.prototype.inverse = function() {
          return this.power(defs_1.Defs.modulus.square().minus(2));
        };
        F22.prototype.negate = function() {
          return F22.fromElements(this.c0.negate(), this.c1.negate());
        };
        F22.prototype.toFs = function() {
          return [this.c0.clone(), this.c1.clone()];
        };
        F22.prototype.toString = function(base) {
          return "F2(".concat(this.c0.toString(base), ", ").concat(this.c1.toString(base), ")");
        };
        return F22;
      }()
    );
    exports["default"] = F2;
  }
});

// ../../vendor/td-kwj-webgpu-msm/node_modules/@celo/bls12377js/dist/src/group.js
var require_group = __commonJS({
  "../../vendor/td-kwj-webgpu-msm/node_modules/@celo/bls12377js/dist/src/group.js"(exports) {
    "use strict";
    exports.__esModule = true;
    var bigInt2 = require_BigInteger();
    var Group = (
      /** @class */
      function() {
        function Group2() {
        }
        Group2.fromElements = function(b2, zero, one, x, y, z) {
          var isOnCurve = y.multiply(y).equals(x.multiply(x).multiply(x).add(b2));
          var isInfinity = x.equals(zero) && y.equals(one) && z.equals(zero);
          if (!isOnCurve && !isInfinity) {
            throw new Error("not on curve");
          }
          var p2 = new Group2();
          p2._x = x.clone();
          p2._y = y.clone();
          p2._z = z.clone();
          return p2;
        };
        Group2.prototype.x = function() {
          return this._x.clone();
        };
        Group2.prototype.y = function() {
          return this._y.clone();
        };
        Group2.prototype.z = function() {
          return this._z.clone();
        };
        Group2.prototype._add = function(b2, zero, one, p2) {
          if (this.isInfinity(zero, one)) {
            return p2.clone();
          } else if (p2.isInfinity(zero, one)) {
            return this.clone();
          } else if (this.equals(p2)) {
            return this._double(b2, zero, one);
          }
          var y1z2 = this.y().multiply(p2.z());
          var x1z2 = this.x().multiply(p2.z());
          var z1z2 = this.z().multiply(p2.z());
          var u2 = p2.y().multiply(this.z()).subtract(y1z2);
          var uu = u2.multiply(u2);
          var v = p2.x().multiply(this.z()).subtract(x1z2);
          var vv = v.multiply(v);
          var vvv = vv.multiply(v);
          var R2 = vv.multiply(x1z2);
          var A = uu.multiply(z1z2).subtract(vvv).subtract(R2.add(R2));
          var X3 = v.multiply(A);
          var Y3 = u2.multiply(R2.subtract(A)).subtract(vvv.multiply(y1z2));
          var Z3 = vvv.multiply(z1z2);
          var p3 = new Group2();
          p3._x = X3;
          p3._y = Y3;
          p3._z = Z3;
          return p3;
        };
        Group2.prototype._double = function(_2, zero, one) {
          if (this.isInfinity(zero, one)) {
            return this.clone();
          }
          var XX = this.x().multiply(this.x());
          var w2 = XX.add(XX).add(XX);
          var y1z1 = this.y().multiply(this.z());
          var s = y1z1.add(y1z1);
          var ss = s.multiply(s);
          var sss = ss.multiply(s);
          var R2 = this.y().multiply(s);
          var RR = R2.multiply(R2);
          var X1R = this.x().add(R2);
          var B2 = X1R.multiply(X1R).subtract(XX).subtract(RR);
          var h2 = w2.multiply(w2).subtract(B2).subtract(B2);
          var X3 = h2.multiply(s);
          var Y3 = w2.multiply(B2.subtract(h2)).subtract(RR).subtract(RR);
          var Z3 = sss;
          var p3 = new Group2();
          p3._x = X3;
          p3._y = Y3;
          p3._z = Z3;
          return p3;
        };
        Group2.prototype._scalarMult = function(b2, infinity, zero, one, s) {
          var scopy = bigInt2(s);
          var bits = [];
          var bone = bigInt2(1);
          var bitLength = s.bitLength().toJSNumber();
          for (var i2 = 0; i2 < bitLength; i2++) {
            bits.unshift(scopy.and(bone).equals(bone));
            scopy = scopy.shiftRight(1);
          }
          var sum = infinity;
          for (var i2 = 0; i2 < bitLength; i2++) {
            sum = sum._double(b2, zero, one);
            if (bits[i2]) {
              sum = sum._add(b2, zero, one, this);
            }
          }
          return sum;
        };
        Group2.prototype.toAffine = function() {
          var p2 = new Group2();
          var zinv = this.z().inverse();
          p2._x = this.x().multiply(zinv);
          p2._y = this.y().multiply(zinv);
          p2._z = this.z().multiply(zinv);
          return p2;
        };
        Group2.prototype.equals = function(p2) {
          return this.x().multiply(p2.z()).equals(p2.x().multiply(this.z())) && this.y().multiply(p2.z()).equals(p2.y().multiply(this.z()));
        };
        Group2.prototype.equalsProjective = function(p2) {
          return this.x().equals(p2.x()) && this.y().equals(p2.y()) && this.z().equals(p2.z());
        };
        Group2.prototype.isInfinity = function(zero, one) {
          return this.x().equals(zero) && this.y().equals(one) && this.z().equals(zero);
        };
        Group2.prototype.clone = function() {
          var p2 = new Group2();
          p2._x = this.x();
          p2._y = this.y();
          p2._z = this.z();
          return p2;
        };
        Group2.prototype.toString = function(base) {
          return "G(".concat(this.x().toString(base), ", ").concat(this.y().toString(base), ", ").concat(this.z().toString(base), ")");
        };
        return Group2;
      }()
    );
    exports["default"] = Group;
  }
});

// ../../vendor/td-kwj-webgpu-msm/node_modules/@celo/bls12377js/dist/src/g1.js
var require_g1 = __commonJS({
  "../../vendor/td-kwj-webgpu-msm/node_modules/@celo/bls12377js/dist/src/g1.js"(exports) {
    "use strict";
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    exports.__esModule = true;
    var f_1 = __importDefault(require_f());
    var group_1 = __importDefault(require_group());
    var defs_1 = require_defs();
    var G12 = (
      /** @class */
      function() {
        function G13() {
        }
        G13.b = function() {
          return f_1["default"].fromBig(defs_1.Defs.b);
        };
        G13.fromElements = function(x, y) {
          var elem = new G13();
          elem.g = group_1["default"].fromElements(G13.b(), f_1["default"].zero(), f_1["default"].one(), x, y, f_1["default"].one());
          return elem;
        };
        G13.prototype.add = function(p2) {
          var elem = this.g._add(G13.b(), f_1["default"].zero(), f_1["default"].one(), p2.g);
          var p3 = new G13();
          p3.g = elem;
          return p3;
        };
        G13.prototype.dbl = function() {
          var elem = this.g._double(G13.b(), f_1["default"].zero(), f_1["default"].one());
          var p2 = new G13();
          p2.g = elem;
          return p2;
        };
        G13.prototype.scalarMult = function(s) {
          var infinity = group_1["default"].fromElements(G13.b(), f_1["default"].zero(), f_1["default"].one(), f_1["default"].zero(), f_1["default"].one(), f_1["default"].zero());
          var elem = this.g._scalarMult(G13.b(), infinity, f_1["default"].zero(), f_1["default"].one(), s);
          var p2 = new G13();
          p2.g = elem;
          return p2;
        };
        G13.prototype.equals = function(p2) {
          return this.g.equals(p2.g);
        };
        G13.prototype.negate = function() {
          var affineThis = this.toAffine();
          return G13.fromElements(affineThis.x(), affineThis.y().negate());
        };
        G13.prototype.toAffine = function() {
          var p2 = new G13();
          p2.g = this.g.toAffine();
          return p2;
        };
        G13.prototype.x = function() {
          return this.g.x();
        };
        G13.prototype.y = function() {
          return this.g.y();
        };
        G13.prototype.z = function() {
          return this.g.z();
        };
        G13.prototype.toString = function(base) {
          return this.g.toString(base);
        };
        return G13;
      }()
    );
    exports["default"] = G12;
  }
});

// ../../vendor/td-kwj-webgpu-msm/node_modules/@celo/bls12377js/dist/src/g2.js
var require_g2 = __commonJS({
  "../../vendor/td-kwj-webgpu-msm/node_modules/@celo/bls12377js/dist/src/g2.js"(exports) {
    "use strict";
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    exports.__esModule = true;
    var f_1 = __importDefault(require_f());
    var f2_1 = __importDefault(require_f2());
    var group_1 = __importDefault(require_group());
    var defs_1 = require_defs();
    var G2 = (
      /** @class */
      function() {
        function G22() {
        }
        G22.b = function() {
          return f2_1["default"].fromElements(f_1["default"].fromBig(defs_1.Defs.bTwist[0]), f_1["default"].fromBig(defs_1.Defs.bTwist[1]));
        };
        G22.fromElements = function(x, y) {
          var elem = new G22();
          elem.g = group_1["default"].fromElements(G22.b(), f2_1["default"].zero(), f2_1["default"].one(), x, y, f2_1["default"].one());
          return elem;
        };
        G22.prototype.add = function(p2) {
          var elem = this.g._add(G22.b(), f2_1["default"].zero(), f2_1["default"].one(), p2.g);
          var p3 = new G22();
          p3.g = elem;
          return p3;
        };
        G22.prototype.dbl = function() {
          var elem = this.g._double(G22.b(), f2_1["default"].zero(), f2_1["default"].one());
          var p2 = new G22();
          p2.g = elem;
          return p2;
        };
        G22.prototype.scalarMult = function(s) {
          var infinity = group_1["default"].fromElements(G22.b(), f2_1["default"].zero(), f2_1["default"].one(), f2_1["default"].zero(), f2_1["default"].one(), f2_1["default"].zero());
          var elem = this.g._scalarMult(G22.b(), infinity, f2_1["default"].zero(), f2_1["default"].one(), s);
          var p2 = new G22();
          p2.g = elem;
          return p2;
        };
        G22.prototype.negate = function() {
          var affineThis = this.toAffine();
          return G22.fromElements(affineThis.x(), affineThis.y().negate());
        };
        G22.prototype.equals = function(p2) {
          return this.g.equals(p2.g);
        };
        G22.prototype.toAffine = function() {
          var p2 = new G22();
          p2.g = this.g.toAffine();
          return p2;
        };
        G22.prototype.x = function() {
          return this.g.x();
        };
        G22.prototype.y = function() {
          return this.g.y();
        };
        G22.prototype.z = function() {
          return this.g.z();
        };
        G22.prototype.toString = function(base) {
          return this.g.toString(base);
        };
        return G22;
      }()
    );
    exports["default"] = G2;
  }
});

// ../../vendor/td-kwj-webgpu-msm/node_modules/@stablelib/int/lib/int.js
var require_int = __commonJS({
  "../../vendor/td-kwj-webgpu-msm/node_modules/@stablelib/int/lib/int.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    function imulShim(a, b2) {
      var ah = a >>> 16 & 65535, al = a & 65535;
      var bh = b2 >>> 16 & 65535, bl = b2 & 65535;
      return al * bl + (ah * bl + al * bh << 16 >>> 0) | 0;
    }
    exports.mul = Math.imul || imulShim;
    function add(a, b2) {
      return a + b2 | 0;
    }
    exports.add = add;
    function sub(a, b2) {
      return a - b2 | 0;
    }
    exports.sub = sub;
    function rotl(x, n) {
      return x << n | x >>> 32 - n;
    }
    exports.rotl = rotl;
    function rotr(x, n) {
      return x << 32 - n | x >>> n;
    }
    exports.rotr = rotr;
    function isIntegerShim(n) {
      return typeof n === "number" && isFinite(n) && Math.floor(n) === n;
    }
    exports.isInteger = Number.isInteger || isIntegerShim;
    exports.MAX_SAFE_INTEGER = 9007199254740991;
    exports.isSafeInteger = function(n) {
      return exports.isInteger(n) && (n >= -exports.MAX_SAFE_INTEGER && n <= exports.MAX_SAFE_INTEGER);
    };
  }
});

// ../../vendor/td-kwj-webgpu-msm/node_modules/@stablelib/binary/lib/binary.js
var require_binary = __commonJS({
  "../../vendor/td-kwj-webgpu-msm/node_modules/@stablelib/binary/lib/binary.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var int_1 = require_int();
    function readInt16BE(array, offset) {
      if (offset === void 0) {
        offset = 0;
      }
      return (array[offset + 0] << 8 | array[offset + 1]) << 16 >> 16;
    }
    exports.readInt16BE = readInt16BE;
    function readUint16BE(array, offset) {
      if (offset === void 0) {
        offset = 0;
      }
      return (array[offset + 0] << 8 | array[offset + 1]) >>> 0;
    }
    exports.readUint16BE = readUint16BE;
    function readInt16LE(array, offset) {
      if (offset === void 0) {
        offset = 0;
      }
      return (array[offset + 1] << 8 | array[offset]) << 16 >> 16;
    }
    exports.readInt16LE = readInt16LE;
    function readUint16LE(array, offset) {
      if (offset === void 0) {
        offset = 0;
      }
      return (array[offset + 1] << 8 | array[offset]) >>> 0;
    }
    exports.readUint16LE = readUint16LE;
    function writeUint16BE(value, out, offset) {
      if (out === void 0) {
        out = new Uint8Array(2);
      }
      if (offset === void 0) {
        offset = 0;
      }
      out[offset + 0] = value >>> 8;
      out[offset + 1] = value >>> 0;
      return out;
    }
    exports.writeUint16BE = writeUint16BE;
    exports.writeInt16BE = writeUint16BE;
    function writeUint16LE(value, out, offset) {
      if (out === void 0) {
        out = new Uint8Array(2);
      }
      if (offset === void 0) {
        offset = 0;
      }
      out[offset + 0] = value >>> 0;
      out[offset + 1] = value >>> 8;
      return out;
    }
    exports.writeUint16LE = writeUint16LE;
    exports.writeInt16LE = writeUint16LE;
    function readInt32BE(array, offset) {
      if (offset === void 0) {
        offset = 0;
      }
      return array[offset] << 24 | array[offset + 1] << 16 | array[offset + 2] << 8 | array[offset + 3];
    }
    exports.readInt32BE = readInt32BE;
    function readUint32BE(array, offset) {
      if (offset === void 0) {
        offset = 0;
      }
      return (array[offset] << 24 | array[offset + 1] << 16 | array[offset + 2] << 8 | array[offset + 3]) >>> 0;
    }
    exports.readUint32BE = readUint32BE;
    function readInt32LE(array, offset) {
      if (offset === void 0) {
        offset = 0;
      }
      return array[offset + 3] << 24 | array[offset + 2] << 16 | array[offset + 1] << 8 | array[offset];
    }
    exports.readInt32LE = readInt32LE;
    function readUint32LE(array, offset) {
      if (offset === void 0) {
        offset = 0;
      }
      return (array[offset + 3] << 24 | array[offset + 2] << 16 | array[offset + 1] << 8 | array[offset]) >>> 0;
    }
    exports.readUint32LE = readUint32LE;
    function writeUint32BE(value, out, offset) {
      if (out === void 0) {
        out = new Uint8Array(4);
      }
      if (offset === void 0) {
        offset = 0;
      }
      out[offset + 0] = value >>> 24;
      out[offset + 1] = value >>> 16;
      out[offset + 2] = value >>> 8;
      out[offset + 3] = value >>> 0;
      return out;
    }
    exports.writeUint32BE = writeUint32BE;
    exports.writeInt32BE = writeUint32BE;
    function writeUint32LE(value, out, offset) {
      if (out === void 0) {
        out = new Uint8Array(4);
      }
      if (offset === void 0) {
        offset = 0;
      }
      out[offset + 0] = value >>> 0;
      out[offset + 1] = value >>> 8;
      out[offset + 2] = value >>> 16;
      out[offset + 3] = value >>> 24;
      return out;
    }
    exports.writeUint32LE = writeUint32LE;
    exports.writeInt32LE = writeUint32LE;
    function readInt64BE(array, offset) {
      if (offset === void 0) {
        offset = 0;
      }
      var hi = readInt32BE(array, offset);
      var lo = readInt32BE(array, offset + 4);
      var result = hi * 4294967296 + lo;
      if (lo < 0) {
        result += 4294967296;
      }
      return result;
    }
    exports.readInt64BE = readInt64BE;
    function readUint64BE(array, offset) {
      if (offset === void 0) {
        offset = 0;
      }
      var hi = readUint32BE(array, offset);
      var lo = readUint32BE(array, offset + 4);
      return hi * 4294967296 + lo;
    }
    exports.readUint64BE = readUint64BE;
    function readInt64LE(array, offset) {
      if (offset === void 0) {
        offset = 0;
      }
      var lo = readInt32LE(array, offset);
      var hi = readInt32LE(array, offset + 4);
      var result = hi * 4294967296 + lo;
      if (lo < 0) {
        result += 4294967296;
      }
      return result;
    }
    exports.readInt64LE = readInt64LE;
    function readUint64LE(array, offset) {
      if (offset === void 0) {
        offset = 0;
      }
      var lo = readUint32LE(array, offset);
      var hi = readUint32LE(array, offset + 4);
      return hi * 4294967296 + lo;
    }
    exports.readUint64LE = readUint64LE;
    function writeUint64BE(value, out, offset) {
      if (out === void 0) {
        out = new Uint8Array(8);
      }
      if (offset === void 0) {
        offset = 0;
      }
      writeUint32BE(value / 4294967296 >>> 0, out, offset);
      writeUint32BE(value >>> 0, out, offset + 4);
      return out;
    }
    exports.writeUint64BE = writeUint64BE;
    exports.writeInt64BE = writeUint64BE;
    function writeUint64LE(value, out, offset) {
      if (out === void 0) {
        out = new Uint8Array(8);
      }
      if (offset === void 0) {
        offset = 0;
      }
      writeUint32LE(value >>> 0, out, offset);
      writeUint32LE(value / 4294967296 >>> 0, out, offset + 4);
      return out;
    }
    exports.writeUint64LE = writeUint64LE;
    exports.writeInt64LE = writeUint64LE;
    function readUintBE(bitLength, array, offset) {
      if (offset === void 0) {
        offset = 0;
      }
      if (bitLength % 8 !== 0) {
        throw new Error("readUintBE supports only bitLengths divisible by 8");
      }
      if (bitLength / 8 > array.length - offset) {
        throw new Error("readUintBE: array is too short for the given bitLength");
      }
      var result = 0;
      var mul = 1;
      for (var i2 = bitLength / 8 + offset - 1; i2 >= offset; i2--) {
        result += array[i2] * mul;
        mul *= 256;
      }
      return result;
    }
    exports.readUintBE = readUintBE;
    function readUintLE(bitLength, array, offset) {
      if (offset === void 0) {
        offset = 0;
      }
      if (bitLength % 8 !== 0) {
        throw new Error("readUintLE supports only bitLengths divisible by 8");
      }
      if (bitLength / 8 > array.length - offset) {
        throw new Error("readUintLE: array is too short for the given bitLength");
      }
      var result = 0;
      var mul = 1;
      for (var i2 = offset; i2 < offset + bitLength / 8; i2++) {
        result += array[i2] * mul;
        mul *= 256;
      }
      return result;
    }
    exports.readUintLE = readUintLE;
    function writeUintBE(bitLength, value, out, offset) {
      if (out === void 0) {
        out = new Uint8Array(bitLength / 8);
      }
      if (offset === void 0) {
        offset = 0;
      }
      if (bitLength % 8 !== 0) {
        throw new Error("writeUintBE supports only bitLengths divisible by 8");
      }
      if (!int_1.isSafeInteger(value)) {
        throw new Error("writeUintBE value must be an integer");
      }
      var div = 1;
      for (var i2 = bitLength / 8 + offset - 1; i2 >= offset; i2--) {
        out[i2] = value / div & 255;
        div *= 256;
      }
      return out;
    }
    exports.writeUintBE = writeUintBE;
    function writeUintLE(bitLength, value, out, offset) {
      if (out === void 0) {
        out = new Uint8Array(bitLength / 8);
      }
      if (offset === void 0) {
        offset = 0;
      }
      if (bitLength % 8 !== 0) {
        throw new Error("writeUintLE supports only bitLengths divisible by 8");
      }
      if (!int_1.isSafeInteger(value)) {
        throw new Error("writeUintLE value must be an integer");
      }
      var div = 1;
      for (var i2 = offset; i2 < offset + bitLength / 8; i2++) {
        out[i2] = value / div & 255;
        div *= 256;
      }
      return out;
    }
    exports.writeUintLE = writeUintLE;
    function readFloat32BE(array, offset) {
      if (offset === void 0) {
        offset = 0;
      }
      var view = new DataView(array.buffer, array.byteOffset, array.byteLength);
      return view.getFloat32(offset);
    }
    exports.readFloat32BE = readFloat32BE;
    function readFloat32LE(array, offset) {
      if (offset === void 0) {
        offset = 0;
      }
      var view = new DataView(array.buffer, array.byteOffset, array.byteLength);
      return view.getFloat32(offset, true);
    }
    exports.readFloat32LE = readFloat32LE;
    function readFloat64BE(array, offset) {
      if (offset === void 0) {
        offset = 0;
      }
      var view = new DataView(array.buffer, array.byteOffset, array.byteLength);
      return view.getFloat64(offset);
    }
    exports.readFloat64BE = readFloat64BE;
    function readFloat64LE(array, offset) {
      if (offset === void 0) {
        offset = 0;
      }
      var view = new DataView(array.buffer, array.byteOffset, array.byteLength);
      return view.getFloat64(offset, true);
    }
    exports.readFloat64LE = readFloat64LE;
    function writeFloat32BE(value, out, offset) {
      if (out === void 0) {
        out = new Uint8Array(4);
      }
      if (offset === void 0) {
        offset = 0;
      }
      var view = new DataView(out.buffer, out.byteOffset, out.byteLength);
      view.setFloat32(offset, value);
      return out;
    }
    exports.writeFloat32BE = writeFloat32BE;
    function writeFloat32LE(value, out, offset) {
      if (out === void 0) {
        out = new Uint8Array(4);
      }
      if (offset === void 0) {
        offset = 0;
      }
      var view = new DataView(out.buffer, out.byteOffset, out.byteLength);
      view.setFloat32(offset, value, true);
      return out;
    }
    exports.writeFloat32LE = writeFloat32LE;
    function writeFloat64BE(value, out, offset) {
      if (out === void 0) {
        out = new Uint8Array(8);
      }
      if (offset === void 0) {
        offset = 0;
      }
      var view = new DataView(out.buffer, out.byteOffset, out.byteLength);
      view.setFloat64(offset, value);
      return out;
    }
    exports.writeFloat64BE = writeFloat64BE;
    function writeFloat64LE(value, out, offset) {
      if (out === void 0) {
        out = new Uint8Array(8);
      }
      if (offset === void 0) {
        offset = 0;
      }
      var view = new DataView(out.buffer, out.byteOffset, out.byteLength);
      view.setFloat64(offset, value, true);
      return out;
    }
    exports.writeFloat64LE = writeFloat64LE;
  }
});

// ../../vendor/td-kwj-webgpu-msm/node_modules/@stablelib/wipe/lib/wipe.js
var require_wipe = __commonJS({
  "../../vendor/td-kwj-webgpu-msm/node_modules/@stablelib/wipe/lib/wipe.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    function wipe(array) {
      for (var i2 = 0; i2 < array.length; i2++) {
        array[i2] = 0;
      }
      return array;
    }
    exports.wipe = wipe;
  }
});

// ../../vendor/td-kwj-webgpu-msm/node_modules/@stablelib/blake2s/lib/blake2s.js
var require_blake2s = __commonJS({
  "../../vendor/td-kwj-webgpu-msm/node_modules/@stablelib/blake2s/lib/blake2s.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var binary_1 = require_binary();
    var wipe_1 = require_wipe();
    exports.BLOCK_SIZE = 64;
    exports.DIGEST_LENGTH = 32;
    exports.KEY_LENGTH = 32;
    exports.PERSONALIZATION_LENGTH = 8;
    exports.SALT_LENGTH = 8;
    exports.MAX_LEAF_SIZE = Math.pow(2, 32) - 1;
    exports.MAX_NODE_OFFSET = Math.pow(2, 48) - 1;
    exports.MAX_FANOUT = 255;
    exports.MAX_MAX_DEPTH = 255;
    var ALLOWED_CONFIG_KEYS = ["key", "salt", "personalization", "tree"];
    var ALLOWED_TREE_KEYS = [
      "fanout",
      "maxDepth",
      "leafSize",
      "nodeOffset",
      "nodeDepth",
      "innerDigestLength",
      "lastNode"
    ];
    var IV = new Uint32Array([
      1779033703,
      3144134277,
      1013904242,
      2773480762,
      1359893119,
      2600822924,
      528734635,
      1541459225
    ]);
    var BLAKE2s = (
      /** @class */
      function() {
        function BLAKE2s2(digestLength, config) {
          if (digestLength === void 0) {
            digestLength = 32;
          }
          this.digestLength = digestLength;
          this.blockSize = exports.BLOCK_SIZE;
          this._state = new Uint32Array(IV);
          this._buffer = new Uint8Array(exports.BLOCK_SIZE);
          this._bufferLength = 0;
          this._ctr0 = 0;
          this._ctr1 = 0;
          this._flag0 = 0;
          this._flag1 = 0;
          this._lastNode = false;
          this._finished = false;
          if (digestLength < 1 || digestLength > exports.DIGEST_LENGTH) {
            throw new Error("blake2s: wrong digest length");
          }
          if (config) {
            this.validateConfig(config);
          }
          var keyLength = 0;
          if (config && config.key) {
            keyLength = config.key.length;
          }
          var fanout = 1;
          var maxDepth = 1;
          if (config && config.tree) {
            fanout = config.tree.fanout;
            maxDepth = config.tree.maxDepth;
          }
          this._state[0] ^= digestLength | keyLength << 8 | fanout << 16 | maxDepth << 24;
          if (config && config.tree) {
            this._state[1] ^= config.tree.leafSize;
            var nofHi = config.tree.nodeOffset / 4294967296 >>> 0;
            var nofLo = config.tree.nodeOffset >>> 0;
            this._state[2] ^= nofLo;
            this._state[3] ^= nofHi | config.tree.nodeDepth << 16 | config.tree.innerDigestLength << 24;
            this._lastNode = config.tree.lastNode;
          }
          if (config && config.salt) {
            this._state[4] ^= binary_1.readUint32LE(config.salt, 0);
            this._state[5] ^= binary_1.readUint32LE(config.salt, 4);
          }
          if (config && config.personalization) {
            this._state[6] ^= binary_1.readUint32LE(config.personalization, 0);
            this._state[7] ^= binary_1.readUint32LE(config.personalization, 4);
          }
          this._initialState = new Uint32Array(this._state);
          if (config && config.key && keyLength > 0) {
            this._paddedKey = new Uint8Array(exports.BLOCK_SIZE);
            this._paddedKey.set(config.key);
            this._buffer.set(this._paddedKey);
            this._bufferLength = exports.BLOCK_SIZE;
          }
        }
        BLAKE2s2.prototype.reset = function() {
          this._state.set(this._initialState);
          if (this._paddedKey) {
            this._buffer.set(this._paddedKey);
            this._bufferLength = exports.BLOCK_SIZE;
          } else {
            this._bufferLength = 0;
          }
          this._ctr0 = 0;
          this._ctr1 = 0;
          this._flag0 = 0;
          this._flag1 = 0;
          this._finished = false;
          return this;
        };
        BLAKE2s2.prototype.validateConfig = function(config) {
          if (config.key && config.key.length > exports.KEY_LENGTH) {
            throw new Error("blake2s: wrong key length");
          }
          if (config.salt && config.salt.length !== exports.SALT_LENGTH) {
            throw new Error("blake2s: wrong salt length");
          }
          if (config.personalization && config.personalization.length !== exports.PERSONALIZATION_LENGTH) {
            throw new Error("blake2s: wrong personalization length");
          }
          if (config.tree) {
            if (config.tree.fanout < 0 || config.tree.fanout > exports.MAX_FANOUT) {
              throw new Error("blake2s: wrong tree fanout");
            }
            if (config.tree.maxDepth < 0 || config.tree.maxDepth > exports.MAX_MAX_DEPTH) {
              throw new Error("blake2s: wrong tree depth");
            }
            if (config.tree.leafSize < 0 || config.tree.leafSize > exports.MAX_LEAF_SIZE) {
              throw new Error("blake2s: wrong leaf size");
            }
            if (config.tree.innerDigestLength < 0 || config.tree.innerDigestLength > exports.DIGEST_LENGTH) {
              throw new Error("blake2s: wrong tree inner digest length");
            }
            if (config.tree.nodeOffset < 0 || config.tree.nodeOffset > exports.MAX_NODE_OFFSET) {
              throw new Error("blake2s: tree node offset is too large");
            }
          }
          for (var k in config) {
            if (ALLOWED_CONFIG_KEYS.indexOf(k) === -1) {
              throw new Error("blake2s: unexpected key in config: " + k);
            }
          }
          if (config.tree) {
            for (var k in config.tree) {
              if (ALLOWED_TREE_KEYS.indexOf(k) === -1) {
                throw new Error("blake2s: unexpected key in config.tree: " + k);
              }
            }
          }
        };
        BLAKE2s2.prototype.update = function(data, dataLength) {
          if (dataLength === void 0) {
            dataLength = data.length;
          }
          if (this._finished) {
            throw new Error("blake2s: can't update because hash was finished.");
          }
          var left = exports.BLOCK_SIZE - this._bufferLength;
          var dataPos = 0;
          if (dataLength === 0) {
            return this;
          }
          if (dataLength > left) {
            for (var i2 = 0; i2 < left; i2++) {
              this._buffer[this._bufferLength + i2] = data[dataPos + i2];
            }
            this._processBlock(exports.BLOCK_SIZE);
            dataPos += left;
            dataLength -= left;
            this._bufferLength = 0;
          }
          while (dataLength > exports.BLOCK_SIZE) {
            for (var i2 = 0; i2 < exports.BLOCK_SIZE; i2++) {
              this._buffer[i2] = data[dataPos + i2];
            }
            this._processBlock(exports.BLOCK_SIZE);
            dataPos += exports.BLOCK_SIZE;
            dataLength -= exports.BLOCK_SIZE;
            this._bufferLength = 0;
          }
          for (var i2 = 0; i2 < dataLength; i2++) {
            this._buffer[this._bufferLength + i2] = data[dataPos + i2];
          }
          this._bufferLength += dataLength;
          return this;
        };
        BLAKE2s2.prototype.finish = function(out) {
          if (!this._finished) {
            for (var i2 = this._bufferLength; i2 < exports.BLOCK_SIZE; i2++) {
              this._buffer[i2] = 0;
            }
            this._flag0 = 4294967295;
            if (this._lastNode) {
              this._flag1 = 4294967295;
            }
            this._processBlock(this._bufferLength);
            this._finished = true;
          }
          var tmp = this._buffer.subarray(0, 32);
          for (var i2 = 0; i2 < 8; i2++) {
            binary_1.writeUint32LE(this._state[i2], tmp, i2 * 4);
          }
          out.set(tmp.subarray(0, out.length));
          return this;
        };
        BLAKE2s2.prototype.digest = function() {
          var out = new Uint8Array(this.digestLength);
          this.finish(out);
          return out;
        };
        BLAKE2s2.prototype.clean = function() {
          wipe_1.wipe(this._state);
          wipe_1.wipe(this._buffer);
          wipe_1.wipe(this._initialState);
          if (this._paddedKey) {
            wipe_1.wipe(this._paddedKey);
          }
          this._bufferLength = 0;
          this._ctr0 = 0;
          this._ctr1 = 0;
          this._flag0 = 0;
          this._flag1 = 0;
          this._lastNode = false;
          this._finished = false;
        };
        BLAKE2s2.prototype.saveState = function() {
          if (this._finished) {
            throw new Error("blake2s: cannot save finished state");
          }
          return {
            state: new Uint32Array(this._state),
            buffer: new Uint8Array(this._buffer),
            bufferLength: this._bufferLength,
            ctr0: this._ctr0,
            ctr1: this._ctr1,
            flag0: this._flag0,
            flag1: this._flag1,
            lastNode: this._lastNode,
            paddedKey: this._paddedKey ? new Uint8Array(this._paddedKey) : void 0,
            initialState: new Uint32Array(this._initialState)
          };
        };
        BLAKE2s2.prototype.restoreState = function(savedState) {
          this._state.set(savedState.state);
          this._buffer.set(savedState.buffer);
          this._bufferLength = savedState.bufferLength;
          this._ctr0 = savedState.ctr0;
          this._ctr1 = savedState.ctr1;
          this._flag0 = savedState.flag0;
          this._flag1 = savedState.flag1;
          this._lastNode = savedState.lastNode;
          if (this._paddedKey) {
            wipe_1.wipe(this._paddedKey);
          }
          this._paddedKey = savedState.paddedKey ? new Uint8Array(savedState.paddedKey) : void 0;
          this._initialState.set(savedState.initialState);
          return this;
        };
        BLAKE2s2.prototype.cleanSavedState = function(savedState) {
          wipe_1.wipe(savedState.state);
          wipe_1.wipe(savedState.buffer);
          wipe_1.wipe(savedState.initialState);
          if (savedState.paddedKey) {
            wipe_1.wipe(savedState.paddedKey);
          }
          savedState.bufferLength = 0;
          savedState.ctr0 = 0;
          savedState.ctr1 = 0;
          savedState.flag0 = 0;
          savedState.flag1 = 0;
          savedState.lastNode = false;
        };
        BLAKE2s2.prototype._processBlock = function(length) {
          var nc = this._ctr0 + length;
          this._ctr0 = nc >>> 0;
          if (nc !== this._ctr0) {
            this._ctr1++;
          }
          var v0 = this._state[0], v1 = this._state[1], v2 = this._state[2], v3 = this._state[3], v4 = this._state[4], v5 = this._state[5], v6 = this._state[6], v7 = this._state[7], v8 = IV[0], v9 = IV[1], v10 = IV[2], v11 = IV[3], v12 = IV[4] ^ this._ctr0, v13 = IV[5] ^ this._ctr1, v14 = IV[6] ^ this._flag0, v15 = IV[7] ^ this._flag1;
          var x = this._buffer;
          var m0 = x[3] << 24 | x[2] << 16 | x[1] << 8 | x[0];
          var m1 = x[7] << 24 | x[6] << 16 | x[5] << 8 | x[4];
          var m2 = x[11] << 24 | x[10] << 16 | x[9] << 8 | x[8];
          var m3 = x[15] << 24 | x[14] << 16 | x[13] << 8 | x[12];
          var m4 = x[19] << 24 | x[18] << 16 | x[17] << 8 | x[16];
          var m5 = x[23] << 24 | x[22] << 16 | x[21] << 8 | x[20];
          var m6 = x[27] << 24 | x[26] << 16 | x[25] << 8 | x[24];
          var m7 = x[31] << 24 | x[30] << 16 | x[29] << 8 | x[28];
          var m8 = x[35] << 24 | x[34] << 16 | x[33] << 8 | x[32];
          var m9 = x[39] << 24 | x[38] << 16 | x[37] << 8 | x[36];
          var m10 = x[43] << 24 | x[42] << 16 | x[41] << 8 | x[40];
          var m11 = x[47] << 24 | x[46] << 16 | x[45] << 8 | x[44];
          var m12 = x[51] << 24 | x[50] << 16 | x[49] << 8 | x[48];
          var m13 = x[55] << 24 | x[54] << 16 | x[53] << 8 | x[52];
          var m14 = x[59] << 24 | x[58] << 16 | x[57] << 8 | x[56];
          var m15 = x[63] << 24 | x[62] << 16 | x[61] << 8 | x[60];
          v0 = v0 + m0 | 0;
          v0 = v0 + v4 | 0;
          v12 ^= v0;
          v12 = v12 << 32 - 16 | v12 >>> 16;
          v8 = v8 + v12 | 0;
          v4 ^= v8;
          v4 = v4 << 32 - 12 | v4 >>> 12;
          v1 = v1 + m2 | 0;
          v1 = v1 + v5 | 0;
          v13 ^= v1;
          v13 = v13 << 32 - 16 | v13 >>> 16;
          v9 = v9 + v13 | 0;
          v5 ^= v9;
          v5 = v5 << 32 - 12 | v5 >>> 12;
          v2 = v2 + m4 | 0;
          v2 = v2 + v6 | 0;
          v14 ^= v2;
          v14 = v14 << 32 - 16 | v14 >>> 16;
          v10 = v10 + v14 | 0;
          v6 ^= v10;
          v6 = v6 << 32 - 12 | v6 >>> 12;
          v3 = v3 + m6 | 0;
          v3 = v3 + v7 | 0;
          v15 ^= v3;
          v15 = v15 << 32 - 16 | v15 >>> 16;
          v11 = v11 + v15 | 0;
          v7 ^= v11;
          v7 = v7 << 32 - 12 | v7 >>> 12;
          v2 = v2 + m5 | 0;
          v2 = v2 + v6 | 0;
          v14 ^= v2;
          v14 = v14 << 32 - 8 | v14 >>> 8;
          v10 = v10 + v14 | 0;
          v6 ^= v10;
          v6 = v6 << 32 - 7 | v6 >>> 7;
          v3 = v3 + m7 | 0;
          v3 = v3 + v7 | 0;
          v15 ^= v3;
          v15 = v15 << 32 - 8 | v15 >>> 8;
          v11 = v11 + v15 | 0;
          v7 ^= v11;
          v7 = v7 << 32 - 7 | v7 >>> 7;
          v1 = v1 + m3 | 0;
          v1 = v1 + v5 | 0;
          v13 ^= v1;
          v13 = v13 << 32 - 8 | v13 >>> 8;
          v9 = v9 + v13 | 0;
          v5 ^= v9;
          v5 = v5 << 32 - 7 | v5 >>> 7;
          v0 = v0 + m1 | 0;
          v0 = v0 + v4 | 0;
          v12 ^= v0;
          v12 = v12 << 32 - 8 | v12 >>> 8;
          v8 = v8 + v12 | 0;
          v4 ^= v8;
          v4 = v4 << 32 - 7 | v4 >>> 7;
          v0 = v0 + m8 | 0;
          v0 = v0 + v5 | 0;
          v15 ^= v0;
          v15 = v15 << 32 - 16 | v15 >>> 16;
          v10 = v10 + v15 | 0;
          v5 ^= v10;
          v5 = v5 << 32 - 12 | v5 >>> 12;
          v1 = v1 + m10 | 0;
          v1 = v1 + v6 | 0;
          v12 ^= v1;
          v12 = v12 << 32 - 16 | v12 >>> 16;
          v11 = v11 + v12 | 0;
          v6 ^= v11;
          v6 = v6 << 32 - 12 | v6 >>> 12;
          v2 = v2 + m12 | 0;
          v2 = v2 + v7 | 0;
          v13 ^= v2;
          v13 = v13 << 32 - 16 | v13 >>> 16;
          v8 = v8 + v13 | 0;
          v7 ^= v8;
          v7 = v7 << 32 - 12 | v7 >>> 12;
          v3 = v3 + m14 | 0;
          v3 = v3 + v4 | 0;
          v14 ^= v3;
          v14 = v14 << 32 - 16 | v14 >>> 16;
          v9 = v9 + v14 | 0;
          v4 ^= v9;
          v4 = v4 << 32 - 12 | v4 >>> 12;
          v2 = v2 + m13 | 0;
          v2 = v2 + v7 | 0;
          v13 ^= v2;
          v13 = v13 << 32 - 8 | v13 >>> 8;
          v8 = v8 + v13 | 0;
          v7 ^= v8;
          v7 = v7 << 32 - 7 | v7 >>> 7;
          v3 = v3 + m15 | 0;
          v3 = v3 + v4 | 0;
          v14 ^= v3;
          v14 = v14 << 32 - 8 | v14 >>> 8;
          v9 = v9 + v14 | 0;
          v4 ^= v9;
          v4 = v4 << 32 - 7 | v4 >>> 7;
          v1 = v1 + m11 | 0;
          v1 = v1 + v6 | 0;
          v12 ^= v1;
          v12 = v12 << 32 - 8 | v12 >>> 8;
          v11 = v11 + v12 | 0;
          v6 ^= v11;
          v6 = v6 << 32 - 7 | v6 >>> 7;
          v0 = v0 + m9 | 0;
          v0 = v0 + v5 | 0;
          v15 ^= v0;
          v15 = v15 << 32 - 8 | v15 >>> 8;
          v10 = v10 + v15 | 0;
          v5 ^= v10;
          v5 = v5 << 32 - 7 | v5 >>> 7;
          v0 = v0 + m14 | 0;
          v0 = v0 + v4 | 0;
          v12 ^= v0;
          v12 = v12 << 32 - 16 | v12 >>> 16;
          v8 = v8 + v12 | 0;
          v4 ^= v8;
          v4 = v4 << 32 - 12 | v4 >>> 12;
          v1 = v1 + m4 | 0;
          v1 = v1 + v5 | 0;
          v13 ^= v1;
          v13 = v13 << 32 - 16 | v13 >>> 16;
          v9 = v9 + v13 | 0;
          v5 ^= v9;
          v5 = v5 << 32 - 12 | v5 >>> 12;
          v2 = v2 + m9 | 0;
          v2 = v2 + v6 | 0;
          v14 ^= v2;
          v14 = v14 << 32 - 16 | v14 >>> 16;
          v10 = v10 + v14 | 0;
          v6 ^= v10;
          v6 = v6 << 32 - 12 | v6 >>> 12;
          v3 = v3 + m13 | 0;
          v3 = v3 + v7 | 0;
          v15 ^= v3;
          v15 = v15 << 32 - 16 | v15 >>> 16;
          v11 = v11 + v15 | 0;
          v7 ^= v11;
          v7 = v7 << 32 - 12 | v7 >>> 12;
          v2 = v2 + m15 | 0;
          v2 = v2 + v6 | 0;
          v14 ^= v2;
          v14 = v14 << 32 - 8 | v14 >>> 8;
          v10 = v10 + v14 | 0;
          v6 ^= v10;
          v6 = v6 << 32 - 7 | v6 >>> 7;
          v3 = v3 + m6 | 0;
          v3 = v3 + v7 | 0;
          v15 ^= v3;
          v15 = v15 << 32 - 8 | v15 >>> 8;
          v11 = v11 + v15 | 0;
          v7 ^= v11;
          v7 = v7 << 32 - 7 | v7 >>> 7;
          v1 = v1 + m8 | 0;
          v1 = v1 + v5 | 0;
          v13 ^= v1;
          v13 = v13 << 32 - 8 | v13 >>> 8;
          v9 = v9 + v13 | 0;
          v5 ^= v9;
          v5 = v5 << 32 - 7 | v5 >>> 7;
          v0 = v0 + m10 | 0;
          v0 = v0 + v4 | 0;
          v12 ^= v0;
          v12 = v12 << 32 - 8 | v12 >>> 8;
          v8 = v8 + v12 | 0;
          v4 ^= v8;
          v4 = v4 << 32 - 7 | v4 >>> 7;
          v0 = v0 + m1 | 0;
          v0 = v0 + v5 | 0;
          v15 ^= v0;
          v15 = v15 << 32 - 16 | v15 >>> 16;
          v10 = v10 + v15 | 0;
          v5 ^= v10;
          v5 = v5 << 32 - 12 | v5 >>> 12;
          v1 = v1 + m0 | 0;
          v1 = v1 + v6 | 0;
          v12 ^= v1;
          v12 = v12 << 32 - 16 | v12 >>> 16;
          v11 = v11 + v12 | 0;
          v6 ^= v11;
          v6 = v6 << 32 - 12 | v6 >>> 12;
          v2 = v2 + m11 | 0;
          v2 = v2 + v7 | 0;
          v13 ^= v2;
          v13 = v13 << 32 - 16 | v13 >>> 16;
          v8 = v8 + v13 | 0;
          v7 ^= v8;
          v7 = v7 << 32 - 12 | v7 >>> 12;
          v3 = v3 + m5 | 0;
          v3 = v3 + v4 | 0;
          v14 ^= v3;
          v14 = v14 << 32 - 16 | v14 >>> 16;
          v9 = v9 + v14 | 0;
          v4 ^= v9;
          v4 = v4 << 32 - 12 | v4 >>> 12;
          v2 = v2 + m7 | 0;
          v2 = v2 + v7 | 0;
          v13 ^= v2;
          v13 = v13 << 32 - 8 | v13 >>> 8;
          v8 = v8 + v13 | 0;
          v7 ^= v8;
          v7 = v7 << 32 - 7 | v7 >>> 7;
          v3 = v3 + m3 | 0;
          v3 = v3 + v4 | 0;
          v14 ^= v3;
          v14 = v14 << 32 - 8 | v14 >>> 8;
          v9 = v9 + v14 | 0;
          v4 ^= v9;
          v4 = v4 << 32 - 7 | v4 >>> 7;
          v1 = v1 + m2 | 0;
          v1 = v1 + v6 | 0;
          v12 ^= v1;
          v12 = v12 << 32 - 8 | v12 >>> 8;
          v11 = v11 + v12 | 0;
          v6 ^= v11;
          v6 = v6 << 32 - 7 | v6 >>> 7;
          v0 = v0 + m12 | 0;
          v0 = v0 + v5 | 0;
          v15 ^= v0;
          v15 = v15 << 32 - 8 | v15 >>> 8;
          v10 = v10 + v15 | 0;
          v5 ^= v10;
          v5 = v5 << 32 - 7 | v5 >>> 7;
          v0 = v0 + m11 | 0;
          v0 = v0 + v4 | 0;
          v12 ^= v0;
          v12 = v12 << 32 - 16 | v12 >>> 16;
          v8 = v8 + v12 | 0;
          v4 ^= v8;
          v4 = v4 << 32 - 12 | v4 >>> 12;
          v1 = v1 + m12 | 0;
          v1 = v1 + v5 | 0;
          v13 ^= v1;
          v13 = v13 << 32 - 16 | v13 >>> 16;
          v9 = v9 + v13 | 0;
          v5 ^= v9;
          v5 = v5 << 32 - 12 | v5 >>> 12;
          v2 = v2 + m5 | 0;
          v2 = v2 + v6 | 0;
          v14 ^= v2;
          v14 = v14 << 32 - 16 | v14 >>> 16;
          v10 = v10 + v14 | 0;
          v6 ^= v10;
          v6 = v6 << 32 - 12 | v6 >>> 12;
          v3 = v3 + m15 | 0;
          v3 = v3 + v7 | 0;
          v15 ^= v3;
          v15 = v15 << 32 - 16 | v15 >>> 16;
          v11 = v11 + v15 | 0;
          v7 ^= v11;
          v7 = v7 << 32 - 12 | v7 >>> 12;
          v2 = v2 + m2 | 0;
          v2 = v2 + v6 | 0;
          v14 ^= v2;
          v14 = v14 << 32 - 8 | v14 >>> 8;
          v10 = v10 + v14 | 0;
          v6 ^= v10;
          v6 = v6 << 32 - 7 | v6 >>> 7;
          v3 = v3 + m13 | 0;
          v3 = v3 + v7 | 0;
          v15 ^= v3;
          v15 = v15 << 32 - 8 | v15 >>> 8;
          v11 = v11 + v15 | 0;
          v7 ^= v11;
          v7 = v7 << 32 - 7 | v7 >>> 7;
          v1 = v1 + m0 | 0;
          v1 = v1 + v5 | 0;
          v13 ^= v1;
          v13 = v13 << 32 - 8 | v13 >>> 8;
          v9 = v9 + v13 | 0;
          v5 ^= v9;
          v5 = v5 << 32 - 7 | v5 >>> 7;
          v0 = v0 + m8 | 0;
          v0 = v0 + v4 | 0;
          v12 ^= v0;
          v12 = v12 << 32 - 8 | v12 >>> 8;
          v8 = v8 + v12 | 0;
          v4 ^= v8;
          v4 = v4 << 32 - 7 | v4 >>> 7;
          v0 = v0 + m10 | 0;
          v0 = v0 + v5 | 0;
          v15 ^= v0;
          v15 = v15 << 32 - 16 | v15 >>> 16;
          v10 = v10 + v15 | 0;
          v5 ^= v10;
          v5 = v5 << 32 - 12 | v5 >>> 12;
          v1 = v1 + m3 | 0;
          v1 = v1 + v6 | 0;
          v12 ^= v1;
          v12 = v12 << 32 - 16 | v12 >>> 16;
          v11 = v11 + v12 | 0;
          v6 ^= v11;
          v6 = v6 << 32 - 12 | v6 >>> 12;
          v2 = v2 + m7 | 0;
          v2 = v2 + v7 | 0;
          v13 ^= v2;
          v13 = v13 << 32 - 16 | v13 >>> 16;
          v8 = v8 + v13 | 0;
          v7 ^= v8;
          v7 = v7 << 32 - 12 | v7 >>> 12;
          v3 = v3 + m9 | 0;
          v3 = v3 + v4 | 0;
          v14 ^= v3;
          v14 = v14 << 32 - 16 | v14 >>> 16;
          v9 = v9 + v14 | 0;
          v4 ^= v9;
          v4 = v4 << 32 - 12 | v4 >>> 12;
          v2 = v2 + m1 | 0;
          v2 = v2 + v7 | 0;
          v13 ^= v2;
          v13 = v13 << 32 - 8 | v13 >>> 8;
          v8 = v8 + v13 | 0;
          v7 ^= v8;
          v7 = v7 << 32 - 7 | v7 >>> 7;
          v3 = v3 + m4 | 0;
          v3 = v3 + v4 | 0;
          v14 ^= v3;
          v14 = v14 << 32 - 8 | v14 >>> 8;
          v9 = v9 + v14 | 0;
          v4 ^= v9;
          v4 = v4 << 32 - 7 | v4 >>> 7;
          v1 = v1 + m6 | 0;
          v1 = v1 + v6 | 0;
          v12 ^= v1;
          v12 = v12 << 32 - 8 | v12 >>> 8;
          v11 = v11 + v12 | 0;
          v6 ^= v11;
          v6 = v6 << 32 - 7 | v6 >>> 7;
          v0 = v0 + m14 | 0;
          v0 = v0 + v5 | 0;
          v15 ^= v0;
          v15 = v15 << 32 - 8 | v15 >>> 8;
          v10 = v10 + v15 | 0;
          v5 ^= v10;
          v5 = v5 << 32 - 7 | v5 >>> 7;
          v0 = v0 + m7 | 0;
          v0 = v0 + v4 | 0;
          v12 ^= v0;
          v12 = v12 << 32 - 16 | v12 >>> 16;
          v8 = v8 + v12 | 0;
          v4 ^= v8;
          v4 = v4 << 32 - 12 | v4 >>> 12;
          v1 = v1 + m3 | 0;
          v1 = v1 + v5 | 0;
          v13 ^= v1;
          v13 = v13 << 32 - 16 | v13 >>> 16;
          v9 = v9 + v13 | 0;
          v5 ^= v9;
          v5 = v5 << 32 - 12 | v5 >>> 12;
          v2 = v2 + m13 | 0;
          v2 = v2 + v6 | 0;
          v14 ^= v2;
          v14 = v14 << 32 - 16 | v14 >>> 16;
          v10 = v10 + v14 | 0;
          v6 ^= v10;
          v6 = v6 << 32 - 12 | v6 >>> 12;
          v3 = v3 + m11 | 0;
          v3 = v3 + v7 | 0;
          v15 ^= v3;
          v15 = v15 << 32 - 16 | v15 >>> 16;
          v11 = v11 + v15 | 0;
          v7 ^= v11;
          v7 = v7 << 32 - 12 | v7 >>> 12;
          v2 = v2 + m12 | 0;
          v2 = v2 + v6 | 0;
          v14 ^= v2;
          v14 = v14 << 32 - 8 | v14 >>> 8;
          v10 = v10 + v14 | 0;
          v6 ^= v10;
          v6 = v6 << 32 - 7 | v6 >>> 7;
          v3 = v3 + m14 | 0;
          v3 = v3 + v7 | 0;
          v15 ^= v3;
          v15 = v15 << 32 - 8 | v15 >>> 8;
          v11 = v11 + v15 | 0;
          v7 ^= v11;
          v7 = v7 << 32 - 7 | v7 >>> 7;
          v1 = v1 + m1 | 0;
          v1 = v1 + v5 | 0;
          v13 ^= v1;
          v13 = v13 << 32 - 8 | v13 >>> 8;
          v9 = v9 + v13 | 0;
          v5 ^= v9;
          v5 = v5 << 32 - 7 | v5 >>> 7;
          v0 = v0 + m9 | 0;
          v0 = v0 + v4 | 0;
          v12 ^= v0;
          v12 = v12 << 32 - 8 | v12 >>> 8;
          v8 = v8 + v12 | 0;
          v4 ^= v8;
          v4 = v4 << 32 - 7 | v4 >>> 7;
          v0 = v0 + m2 | 0;
          v0 = v0 + v5 | 0;
          v15 ^= v0;
          v15 = v15 << 32 - 16 | v15 >>> 16;
          v10 = v10 + v15 | 0;
          v5 ^= v10;
          v5 = v5 << 32 - 12 | v5 >>> 12;
          v1 = v1 + m5 | 0;
          v1 = v1 + v6 | 0;
          v12 ^= v1;
          v12 = v12 << 32 - 16 | v12 >>> 16;
          v11 = v11 + v12 | 0;
          v6 ^= v11;
          v6 = v6 << 32 - 12 | v6 >>> 12;
          v2 = v2 + m4 | 0;
          v2 = v2 + v7 | 0;
          v13 ^= v2;
          v13 = v13 << 32 - 16 | v13 >>> 16;
          v8 = v8 + v13 | 0;
          v7 ^= v8;
          v7 = v7 << 32 - 12 | v7 >>> 12;
          v3 = v3 + m15 | 0;
          v3 = v3 + v4 | 0;
          v14 ^= v3;
          v14 = v14 << 32 - 16 | v14 >>> 16;
          v9 = v9 + v14 | 0;
          v4 ^= v9;
          v4 = v4 << 32 - 12 | v4 >>> 12;
          v2 = v2 + m0 | 0;
          v2 = v2 + v7 | 0;
          v13 ^= v2;
          v13 = v13 << 32 - 8 | v13 >>> 8;
          v8 = v8 + v13 | 0;
          v7 ^= v8;
          v7 = v7 << 32 - 7 | v7 >>> 7;
          v3 = v3 + m8 | 0;
          v3 = v3 + v4 | 0;
          v14 ^= v3;
          v14 = v14 << 32 - 8 | v14 >>> 8;
          v9 = v9 + v14 | 0;
          v4 ^= v9;
          v4 = v4 << 32 - 7 | v4 >>> 7;
          v1 = v1 + m10 | 0;
          v1 = v1 + v6 | 0;
          v12 ^= v1;
          v12 = v12 << 32 - 8 | v12 >>> 8;
          v11 = v11 + v12 | 0;
          v6 ^= v11;
          v6 = v6 << 32 - 7 | v6 >>> 7;
          v0 = v0 + m6 | 0;
          v0 = v0 + v5 | 0;
          v15 ^= v0;
          v15 = v15 << 32 - 8 | v15 >>> 8;
          v10 = v10 + v15 | 0;
          v5 ^= v10;
          v5 = v5 << 32 - 7 | v5 >>> 7;
          v0 = v0 + m9 | 0;
          v0 = v0 + v4 | 0;
          v12 ^= v0;
          v12 = v12 << 32 - 16 | v12 >>> 16;
          v8 = v8 + v12 | 0;
          v4 ^= v8;
          v4 = v4 << 32 - 12 | v4 >>> 12;
          v1 = v1 + m5 | 0;
          v1 = v1 + v5 | 0;
          v13 ^= v1;
          v13 = v13 << 32 - 16 | v13 >>> 16;
          v9 = v9 + v13 | 0;
          v5 ^= v9;
          v5 = v5 << 32 - 12 | v5 >>> 12;
          v2 = v2 + m2 | 0;
          v2 = v2 + v6 | 0;
          v14 ^= v2;
          v14 = v14 << 32 - 16 | v14 >>> 16;
          v10 = v10 + v14 | 0;
          v6 ^= v10;
          v6 = v6 << 32 - 12 | v6 >>> 12;
          v3 = v3 + m10 | 0;
          v3 = v3 + v7 | 0;
          v15 ^= v3;
          v15 = v15 << 32 - 16 | v15 >>> 16;
          v11 = v11 + v15 | 0;
          v7 ^= v11;
          v7 = v7 << 32 - 12 | v7 >>> 12;
          v2 = v2 + m4 | 0;
          v2 = v2 + v6 | 0;
          v14 ^= v2;
          v14 = v14 << 32 - 8 | v14 >>> 8;
          v10 = v10 + v14 | 0;
          v6 ^= v10;
          v6 = v6 << 32 - 7 | v6 >>> 7;
          v3 = v3 + m15 | 0;
          v3 = v3 + v7 | 0;
          v15 ^= v3;
          v15 = v15 << 32 - 8 | v15 >>> 8;
          v11 = v11 + v15 | 0;
          v7 ^= v11;
          v7 = v7 << 32 - 7 | v7 >>> 7;
          v1 = v1 + m7 | 0;
          v1 = v1 + v5 | 0;
          v13 ^= v1;
          v13 = v13 << 32 - 8 | v13 >>> 8;
          v9 = v9 + v13 | 0;
          v5 ^= v9;
          v5 = v5 << 32 - 7 | v5 >>> 7;
          v0 = v0 + m0 | 0;
          v0 = v0 + v4 | 0;
          v12 ^= v0;
          v12 = v12 << 32 - 8 | v12 >>> 8;
          v8 = v8 + v12 | 0;
          v4 ^= v8;
          v4 = v4 << 32 - 7 | v4 >>> 7;
          v0 = v0 + m14 | 0;
          v0 = v0 + v5 | 0;
          v15 ^= v0;
          v15 = v15 << 32 - 16 | v15 >>> 16;
          v10 = v10 + v15 | 0;
          v5 ^= v10;
          v5 = v5 << 32 - 12 | v5 >>> 12;
          v1 = v1 + m11 | 0;
          v1 = v1 + v6 | 0;
          v12 ^= v1;
          v12 = v12 << 32 - 16 | v12 >>> 16;
          v11 = v11 + v12 | 0;
          v6 ^= v11;
          v6 = v6 << 32 - 12 | v6 >>> 12;
          v2 = v2 + m6 | 0;
          v2 = v2 + v7 | 0;
          v13 ^= v2;
          v13 = v13 << 32 - 16 | v13 >>> 16;
          v8 = v8 + v13 | 0;
          v7 ^= v8;
          v7 = v7 << 32 - 12 | v7 >>> 12;
          v3 = v3 + m3 | 0;
          v3 = v3 + v4 | 0;
          v14 ^= v3;
          v14 = v14 << 32 - 16 | v14 >>> 16;
          v9 = v9 + v14 | 0;
          v4 ^= v9;
          v4 = v4 << 32 - 12 | v4 >>> 12;
          v2 = v2 + m8 | 0;
          v2 = v2 + v7 | 0;
          v13 ^= v2;
          v13 = v13 << 32 - 8 | v13 >>> 8;
          v8 = v8 + v13 | 0;
          v7 ^= v8;
          v7 = v7 << 32 - 7 | v7 >>> 7;
          v3 = v3 + m13 | 0;
          v3 = v3 + v4 | 0;
          v14 ^= v3;
          v14 = v14 << 32 - 8 | v14 >>> 8;
          v9 = v9 + v14 | 0;
          v4 ^= v9;
          v4 = v4 << 32 - 7 | v4 >>> 7;
          v1 = v1 + m12 | 0;
          v1 = v1 + v6 | 0;
          v12 ^= v1;
          v12 = v12 << 32 - 8 | v12 >>> 8;
          v11 = v11 + v12 | 0;
          v6 ^= v11;
          v6 = v6 << 32 - 7 | v6 >>> 7;
          v0 = v0 + m1 | 0;
          v0 = v0 + v5 | 0;
          v15 ^= v0;
          v15 = v15 << 32 - 8 | v15 >>> 8;
          v10 = v10 + v15 | 0;
          v5 ^= v10;
          v5 = v5 << 32 - 7 | v5 >>> 7;
          v0 = v0 + m2 | 0;
          v0 = v0 + v4 | 0;
          v12 ^= v0;
          v12 = v12 << 32 - 16 | v12 >>> 16;
          v8 = v8 + v12 | 0;
          v4 ^= v8;
          v4 = v4 << 32 - 12 | v4 >>> 12;
          v1 = v1 + m6 | 0;
          v1 = v1 + v5 | 0;
          v13 ^= v1;
          v13 = v13 << 32 - 16 | v13 >>> 16;
          v9 = v9 + v13 | 0;
          v5 ^= v9;
          v5 = v5 << 32 - 12 | v5 >>> 12;
          v2 = v2 + m0 | 0;
          v2 = v2 + v6 | 0;
          v14 ^= v2;
          v14 = v14 << 32 - 16 | v14 >>> 16;
          v10 = v10 + v14 | 0;
          v6 ^= v10;
          v6 = v6 << 32 - 12 | v6 >>> 12;
          v3 = v3 + m8 | 0;
          v3 = v3 + v7 | 0;
          v15 ^= v3;
          v15 = v15 << 32 - 16 | v15 >>> 16;
          v11 = v11 + v15 | 0;
          v7 ^= v11;
          v7 = v7 << 32 - 12 | v7 >>> 12;
          v2 = v2 + m11 | 0;
          v2 = v2 + v6 | 0;
          v14 ^= v2;
          v14 = v14 << 32 - 8 | v14 >>> 8;
          v10 = v10 + v14 | 0;
          v6 ^= v10;
          v6 = v6 << 32 - 7 | v6 >>> 7;
          v3 = v3 + m3 | 0;
          v3 = v3 + v7 | 0;
          v15 ^= v3;
          v15 = v15 << 32 - 8 | v15 >>> 8;
          v11 = v11 + v15 | 0;
          v7 ^= v11;
          v7 = v7 << 32 - 7 | v7 >>> 7;
          v1 = v1 + m10 | 0;
          v1 = v1 + v5 | 0;
          v13 ^= v1;
          v13 = v13 << 32 - 8 | v13 >>> 8;
          v9 = v9 + v13 | 0;
          v5 ^= v9;
          v5 = v5 << 32 - 7 | v5 >>> 7;
          v0 = v0 + m12 | 0;
          v0 = v0 + v4 | 0;
          v12 ^= v0;
          v12 = v12 << 32 - 8 | v12 >>> 8;
          v8 = v8 + v12 | 0;
          v4 ^= v8;
          v4 = v4 << 32 - 7 | v4 >>> 7;
          v0 = v0 + m4 | 0;
          v0 = v0 + v5 | 0;
          v15 ^= v0;
          v15 = v15 << 32 - 16 | v15 >>> 16;
          v10 = v10 + v15 | 0;
          v5 ^= v10;
          v5 = v5 << 32 - 12 | v5 >>> 12;
          v1 = v1 + m7 | 0;
          v1 = v1 + v6 | 0;
          v12 ^= v1;
          v12 = v12 << 32 - 16 | v12 >>> 16;
          v11 = v11 + v12 | 0;
          v6 ^= v11;
          v6 = v6 << 32 - 12 | v6 >>> 12;
          v2 = v2 + m15 | 0;
          v2 = v2 + v7 | 0;
          v13 ^= v2;
          v13 = v13 << 32 - 16 | v13 >>> 16;
          v8 = v8 + v13 | 0;
          v7 ^= v8;
          v7 = v7 << 32 - 12 | v7 >>> 12;
          v3 = v3 + m1 | 0;
          v3 = v3 + v4 | 0;
          v14 ^= v3;
          v14 = v14 << 32 - 16 | v14 >>> 16;
          v9 = v9 + v14 | 0;
          v4 ^= v9;
          v4 = v4 << 32 - 12 | v4 >>> 12;
          v2 = v2 + m14 | 0;
          v2 = v2 + v7 | 0;
          v13 ^= v2;
          v13 = v13 << 32 - 8 | v13 >>> 8;
          v8 = v8 + v13 | 0;
          v7 ^= v8;
          v7 = v7 << 32 - 7 | v7 >>> 7;
          v3 = v3 + m9 | 0;
          v3 = v3 + v4 | 0;
          v14 ^= v3;
          v14 = v14 << 32 - 8 | v14 >>> 8;
          v9 = v9 + v14 | 0;
          v4 ^= v9;
          v4 = v4 << 32 - 7 | v4 >>> 7;
          v1 = v1 + m5 | 0;
          v1 = v1 + v6 | 0;
          v12 ^= v1;
          v12 = v12 << 32 - 8 | v12 >>> 8;
          v11 = v11 + v12 | 0;
          v6 ^= v11;
          v6 = v6 << 32 - 7 | v6 >>> 7;
          v0 = v0 + m13 | 0;
          v0 = v0 + v5 | 0;
          v15 ^= v0;
          v15 = v15 << 32 - 8 | v15 >>> 8;
          v10 = v10 + v15 | 0;
          v5 ^= v10;
          v5 = v5 << 32 - 7 | v5 >>> 7;
          v0 = v0 + m12 | 0;
          v0 = v0 + v4 | 0;
          v12 ^= v0;
          v12 = v12 << 32 - 16 | v12 >>> 16;
          v8 = v8 + v12 | 0;
          v4 ^= v8;
          v4 = v4 << 32 - 12 | v4 >>> 12;
          v1 = v1 + m1 | 0;
          v1 = v1 + v5 | 0;
          v13 ^= v1;
          v13 = v13 << 32 - 16 | v13 >>> 16;
          v9 = v9 + v13 | 0;
          v5 ^= v9;
          v5 = v5 << 32 - 12 | v5 >>> 12;
          v2 = v2 + m14 | 0;
          v2 = v2 + v6 | 0;
          v14 ^= v2;
          v14 = v14 << 32 - 16 | v14 >>> 16;
          v10 = v10 + v14 | 0;
          v6 ^= v10;
          v6 = v6 << 32 - 12 | v6 >>> 12;
          v3 = v3 + m4 | 0;
          v3 = v3 + v7 | 0;
          v15 ^= v3;
          v15 = v15 << 32 - 16 | v15 >>> 16;
          v11 = v11 + v15 | 0;
          v7 ^= v11;
          v7 = v7 << 32 - 12 | v7 >>> 12;
          v2 = v2 + m13 | 0;
          v2 = v2 + v6 | 0;
          v14 ^= v2;
          v14 = v14 << 32 - 8 | v14 >>> 8;
          v10 = v10 + v14 | 0;
          v6 ^= v10;
          v6 = v6 << 32 - 7 | v6 >>> 7;
          v3 = v3 + m10 | 0;
          v3 = v3 + v7 | 0;
          v15 ^= v3;
          v15 = v15 << 32 - 8 | v15 >>> 8;
          v11 = v11 + v15 | 0;
          v7 ^= v11;
          v7 = v7 << 32 - 7 | v7 >>> 7;
          v1 = v1 + m15 | 0;
          v1 = v1 + v5 | 0;
          v13 ^= v1;
          v13 = v13 << 32 - 8 | v13 >>> 8;
          v9 = v9 + v13 | 0;
          v5 ^= v9;
          v5 = v5 << 32 - 7 | v5 >>> 7;
          v0 = v0 + m5 | 0;
          v0 = v0 + v4 | 0;
          v12 ^= v0;
          v12 = v12 << 32 - 8 | v12 >>> 8;
          v8 = v8 + v12 | 0;
          v4 ^= v8;
          v4 = v4 << 32 - 7 | v4 >>> 7;
          v0 = v0 + m0 | 0;
          v0 = v0 + v5 | 0;
          v15 ^= v0;
          v15 = v15 << 32 - 16 | v15 >>> 16;
          v10 = v10 + v15 | 0;
          v5 ^= v10;
          v5 = v5 << 32 - 12 | v5 >>> 12;
          v1 = v1 + m6 | 0;
          v1 = v1 + v6 | 0;
          v12 ^= v1;
          v12 = v12 << 32 - 16 | v12 >>> 16;
          v11 = v11 + v12 | 0;
          v6 ^= v11;
          v6 = v6 << 32 - 12 | v6 >>> 12;
          v2 = v2 + m9 | 0;
          v2 = v2 + v7 | 0;
          v13 ^= v2;
          v13 = v13 << 32 - 16 | v13 >>> 16;
          v8 = v8 + v13 | 0;
          v7 ^= v8;
          v7 = v7 << 32 - 12 | v7 >>> 12;
          v3 = v3 + m8 | 0;
          v3 = v3 + v4 | 0;
          v14 ^= v3;
          v14 = v14 << 32 - 16 | v14 >>> 16;
          v9 = v9 + v14 | 0;
          v4 ^= v9;
          v4 = v4 << 32 - 12 | v4 >>> 12;
          v2 = v2 + m2 | 0;
          v2 = v2 + v7 | 0;
          v13 ^= v2;
          v13 = v13 << 32 - 8 | v13 >>> 8;
          v8 = v8 + v13 | 0;
          v7 ^= v8;
          v7 = v7 << 32 - 7 | v7 >>> 7;
          v3 = v3 + m11 | 0;
          v3 = v3 + v4 | 0;
          v14 ^= v3;
          v14 = v14 << 32 - 8 | v14 >>> 8;
          v9 = v9 + v14 | 0;
          v4 ^= v9;
          v4 = v4 << 32 - 7 | v4 >>> 7;
          v1 = v1 + m3 | 0;
          v1 = v1 + v6 | 0;
          v12 ^= v1;
          v12 = v12 << 32 - 8 | v12 >>> 8;
          v11 = v11 + v12 | 0;
          v6 ^= v11;
          v6 = v6 << 32 - 7 | v6 >>> 7;
          v0 = v0 + m7 | 0;
          v0 = v0 + v5 | 0;
          v15 ^= v0;
          v15 = v15 << 32 - 8 | v15 >>> 8;
          v10 = v10 + v15 | 0;
          v5 ^= v10;
          v5 = v5 << 32 - 7 | v5 >>> 7;
          v0 = v0 + m13 | 0;
          v0 = v0 + v4 | 0;
          v12 ^= v0;
          v12 = v12 << 32 - 16 | v12 >>> 16;
          v8 = v8 + v12 | 0;
          v4 ^= v8;
          v4 = v4 << 32 - 12 | v4 >>> 12;
          v1 = v1 + m7 | 0;
          v1 = v1 + v5 | 0;
          v13 ^= v1;
          v13 = v13 << 32 - 16 | v13 >>> 16;
          v9 = v9 + v13 | 0;
          v5 ^= v9;
          v5 = v5 << 32 - 12 | v5 >>> 12;
          v2 = v2 + m12 | 0;
          v2 = v2 + v6 | 0;
          v14 ^= v2;
          v14 = v14 << 32 - 16 | v14 >>> 16;
          v10 = v10 + v14 | 0;
          v6 ^= v10;
          v6 = v6 << 32 - 12 | v6 >>> 12;
          v3 = v3 + m3 | 0;
          v3 = v3 + v7 | 0;
          v15 ^= v3;
          v15 = v15 << 32 - 16 | v15 >>> 16;
          v11 = v11 + v15 | 0;
          v7 ^= v11;
          v7 = v7 << 32 - 12 | v7 >>> 12;
          v2 = v2 + m1 | 0;
          v2 = v2 + v6 | 0;
          v14 ^= v2;
          v14 = v14 << 32 - 8 | v14 >>> 8;
          v10 = v10 + v14 | 0;
          v6 ^= v10;
          v6 = v6 << 32 - 7 | v6 >>> 7;
          v3 = v3 + m9 | 0;
          v3 = v3 + v7 | 0;
          v15 ^= v3;
          v15 = v15 << 32 - 8 | v15 >>> 8;
          v11 = v11 + v15 | 0;
          v7 ^= v11;
          v7 = v7 << 32 - 7 | v7 >>> 7;
          v1 = v1 + m14 | 0;
          v1 = v1 + v5 | 0;
          v13 ^= v1;
          v13 = v13 << 32 - 8 | v13 >>> 8;
          v9 = v9 + v13 | 0;
          v5 ^= v9;
          v5 = v5 << 32 - 7 | v5 >>> 7;
          v0 = v0 + m11 | 0;
          v0 = v0 + v4 | 0;
          v12 ^= v0;
          v12 = v12 << 32 - 8 | v12 >>> 8;
          v8 = v8 + v12 | 0;
          v4 ^= v8;
          v4 = v4 << 32 - 7 | v4 >>> 7;
          v0 = v0 + m5 | 0;
          v0 = v0 + v5 | 0;
          v15 ^= v0;
          v15 = v15 << 32 - 16 | v15 >>> 16;
          v10 = v10 + v15 | 0;
          v5 ^= v10;
          v5 = v5 << 32 - 12 | v5 >>> 12;
          v1 = v1 + m15 | 0;
          v1 = v1 + v6 | 0;
          v12 ^= v1;
          v12 = v12 << 32 - 16 | v12 >>> 16;
          v11 = v11 + v12 | 0;
          v6 ^= v11;
          v6 = v6 << 32 - 12 | v6 >>> 12;
          v2 = v2 + m8 | 0;
          v2 = v2 + v7 | 0;
          v13 ^= v2;
          v13 = v13 << 32 - 16 | v13 >>> 16;
          v8 = v8 + v13 | 0;
          v7 ^= v8;
          v7 = v7 << 32 - 12 | v7 >>> 12;
          v3 = v3 + m2 | 0;
          v3 = v3 + v4 | 0;
          v14 ^= v3;
          v14 = v14 << 32 - 16 | v14 >>> 16;
          v9 = v9 + v14 | 0;
          v4 ^= v9;
          v4 = v4 << 32 - 12 | v4 >>> 12;
          v2 = v2 + m6 | 0;
          v2 = v2 + v7 | 0;
          v13 ^= v2;
          v13 = v13 << 32 - 8 | v13 >>> 8;
          v8 = v8 + v13 | 0;
          v7 ^= v8;
          v7 = v7 << 32 - 7 | v7 >>> 7;
          v3 = v3 + m10 | 0;
          v3 = v3 + v4 | 0;
          v14 ^= v3;
          v14 = v14 << 32 - 8 | v14 >>> 8;
          v9 = v9 + v14 | 0;
          v4 ^= v9;
          v4 = v4 << 32 - 7 | v4 >>> 7;
          v1 = v1 + m4 | 0;
          v1 = v1 + v6 | 0;
          v12 ^= v1;
          v12 = v12 << 32 - 8 | v12 >>> 8;
          v11 = v11 + v12 | 0;
          v6 ^= v11;
          v6 = v6 << 32 - 7 | v6 >>> 7;
          v0 = v0 + m0 | 0;
          v0 = v0 + v5 | 0;
          v15 ^= v0;
          v15 = v15 << 32 - 8 | v15 >>> 8;
          v10 = v10 + v15 | 0;
          v5 ^= v10;
          v5 = v5 << 32 - 7 | v5 >>> 7;
          v0 = v0 + m6 | 0;
          v0 = v0 + v4 | 0;
          v12 ^= v0;
          v12 = v12 << 32 - 16 | v12 >>> 16;
          v8 = v8 + v12 | 0;
          v4 ^= v8;
          v4 = v4 << 32 - 12 | v4 >>> 12;
          v1 = v1 + m14 | 0;
          v1 = v1 + v5 | 0;
          v13 ^= v1;
          v13 = v13 << 32 - 16 | v13 >>> 16;
          v9 = v9 + v13 | 0;
          v5 ^= v9;
          v5 = v5 << 32 - 12 | v5 >>> 12;
          v2 = v2 + m11 | 0;
          v2 = v2 + v6 | 0;
          v14 ^= v2;
          v14 = v14 << 32 - 16 | v14 >>> 16;
          v10 = v10 + v14 | 0;
          v6 ^= v10;
          v6 = v6 << 32 - 12 | v6 >>> 12;
          v3 = v3 + m0 | 0;
          v3 = v3 + v7 | 0;
          v15 ^= v3;
          v15 = v15 << 32 - 16 | v15 >>> 16;
          v11 = v11 + v15 | 0;
          v7 ^= v11;
          v7 = v7 << 32 - 12 | v7 >>> 12;
          v2 = v2 + m3 | 0;
          v2 = v2 + v6 | 0;
          v14 ^= v2;
          v14 = v14 << 32 - 8 | v14 >>> 8;
          v10 = v10 + v14 | 0;
          v6 ^= v10;
          v6 = v6 << 32 - 7 | v6 >>> 7;
          v3 = v3 + m8 | 0;
          v3 = v3 + v7 | 0;
          v15 ^= v3;
          v15 = v15 << 32 - 8 | v15 >>> 8;
          v11 = v11 + v15 | 0;
          v7 ^= v11;
          v7 = v7 << 32 - 7 | v7 >>> 7;
          v1 = v1 + m9 | 0;
          v1 = v1 + v5 | 0;
          v13 ^= v1;
          v13 = v13 << 32 - 8 | v13 >>> 8;
          v9 = v9 + v13 | 0;
          v5 ^= v9;
          v5 = v5 << 32 - 7 | v5 >>> 7;
          v0 = v0 + m15 | 0;
          v0 = v0 + v4 | 0;
          v12 ^= v0;
          v12 = v12 << 32 - 8 | v12 >>> 8;
          v8 = v8 + v12 | 0;
          v4 ^= v8;
          v4 = v4 << 32 - 7 | v4 >>> 7;
          v0 = v0 + m12 | 0;
          v0 = v0 + v5 | 0;
          v15 ^= v0;
          v15 = v15 << 32 - 16 | v15 >>> 16;
          v10 = v10 + v15 | 0;
          v5 ^= v10;
          v5 = v5 << 32 - 12 | v5 >>> 12;
          v1 = v1 + m13 | 0;
          v1 = v1 + v6 | 0;
          v12 ^= v1;
          v12 = v12 << 32 - 16 | v12 >>> 16;
          v11 = v11 + v12 | 0;
          v6 ^= v11;
          v6 = v6 << 32 - 12 | v6 >>> 12;
          v2 = v2 + m1 | 0;
          v2 = v2 + v7 | 0;
          v13 ^= v2;
          v13 = v13 << 32 - 16 | v13 >>> 16;
          v8 = v8 + v13 | 0;
          v7 ^= v8;
          v7 = v7 << 32 - 12 | v7 >>> 12;
          v3 = v3 + m10 | 0;
          v3 = v3 + v4 | 0;
          v14 ^= v3;
          v14 = v14 << 32 - 16 | v14 >>> 16;
          v9 = v9 + v14 | 0;
          v4 ^= v9;
          v4 = v4 << 32 - 12 | v4 >>> 12;
          v2 = v2 + m4 | 0;
          v2 = v2 + v7 | 0;
          v13 ^= v2;
          v13 = v13 << 32 - 8 | v13 >>> 8;
          v8 = v8 + v13 | 0;
          v7 ^= v8;
          v7 = v7 << 32 - 7 | v7 >>> 7;
          v3 = v3 + m5 | 0;
          v3 = v3 + v4 | 0;
          v14 ^= v3;
          v14 = v14 << 32 - 8 | v14 >>> 8;
          v9 = v9 + v14 | 0;
          v4 ^= v9;
          v4 = v4 << 32 - 7 | v4 >>> 7;
          v1 = v1 + m7 | 0;
          v1 = v1 + v6 | 0;
          v12 ^= v1;
          v12 = v12 << 32 - 8 | v12 >>> 8;
          v11 = v11 + v12 | 0;
          v6 ^= v11;
          v6 = v6 << 32 - 7 | v6 >>> 7;
          v0 = v0 + m2 | 0;
          v0 = v0 + v5 | 0;
          v15 ^= v0;
          v15 = v15 << 32 - 8 | v15 >>> 8;
          v10 = v10 + v15 | 0;
          v5 ^= v10;
          v5 = v5 << 32 - 7 | v5 >>> 7;
          v0 = v0 + m10 | 0;
          v0 = v0 + v4 | 0;
          v12 ^= v0;
          v12 = v12 << 32 - 16 | v12 >>> 16;
          v8 = v8 + v12 | 0;
          v4 ^= v8;
          v4 = v4 << 32 - 12 | v4 >>> 12;
          v1 = v1 + m8 | 0;
          v1 = v1 + v5 | 0;
          v13 ^= v1;
          v13 = v13 << 32 - 16 | v13 >>> 16;
          v9 = v9 + v13 | 0;
          v5 ^= v9;
          v5 = v5 << 32 - 12 | v5 >>> 12;
          v2 = v2 + m7 | 0;
          v2 = v2 + v6 | 0;
          v14 ^= v2;
          v14 = v14 << 32 - 16 | v14 >>> 16;
          v10 = v10 + v14 | 0;
          v6 ^= v10;
          v6 = v6 << 32 - 12 | v6 >>> 12;
          v3 = v3 + m1 | 0;
          v3 = v3 + v7 | 0;
          v15 ^= v3;
          v15 = v15 << 32 - 16 | v15 >>> 16;
          v11 = v11 + v15 | 0;
          v7 ^= v11;
          v7 = v7 << 32 - 12 | v7 >>> 12;
          v2 = v2 + m6 | 0;
          v2 = v2 + v6 | 0;
          v14 ^= v2;
          v14 = v14 << 32 - 8 | v14 >>> 8;
          v10 = v10 + v14 | 0;
          v6 ^= v10;
          v6 = v6 << 32 - 7 | v6 >>> 7;
          v3 = v3 + m5 | 0;
          v3 = v3 + v7 | 0;
          v15 ^= v3;
          v15 = v15 << 32 - 8 | v15 >>> 8;
          v11 = v11 + v15 | 0;
          v7 ^= v11;
          v7 = v7 << 32 - 7 | v7 >>> 7;
          v1 = v1 + m4 | 0;
          v1 = v1 + v5 | 0;
          v13 ^= v1;
          v13 = v13 << 32 - 8 | v13 >>> 8;
          v9 = v9 + v13 | 0;
          v5 ^= v9;
          v5 = v5 << 32 - 7 | v5 >>> 7;
          v0 = v0 + m2 | 0;
          v0 = v0 + v4 | 0;
          v12 ^= v0;
          v12 = v12 << 32 - 8 | v12 >>> 8;
          v8 = v8 + v12 | 0;
          v4 ^= v8;
          v4 = v4 << 32 - 7 | v4 >>> 7;
          v0 = v0 + m15 | 0;
          v0 = v0 + v5 | 0;
          v15 ^= v0;
          v15 = v15 << 32 - 16 | v15 >>> 16;
          v10 = v10 + v15 | 0;
          v5 ^= v10;
          v5 = v5 << 32 - 12 | v5 >>> 12;
          v1 = v1 + m9 | 0;
          v1 = v1 + v6 | 0;
          v12 ^= v1;
          v12 = v12 << 32 - 16 | v12 >>> 16;
          v11 = v11 + v12 | 0;
          v6 ^= v11;
          v6 = v6 << 32 - 12 | v6 >>> 12;
          v2 = v2 + m3 | 0;
          v2 = v2 + v7 | 0;
          v13 ^= v2;
          v13 = v13 << 32 - 16 | v13 >>> 16;
          v8 = v8 + v13 | 0;
          v7 ^= v8;
          v7 = v7 << 32 - 12 | v7 >>> 12;
          v3 = v3 + m13 | 0;
          v3 = v3 + v4 | 0;
          v14 ^= v3;
          v14 = v14 << 32 - 16 | v14 >>> 16;
          v9 = v9 + v14 | 0;
          v4 ^= v9;
          v4 = v4 << 32 - 12 | v4 >>> 12;
          v2 = v2 + m12 | 0;
          v2 = v2 + v7 | 0;
          v13 ^= v2;
          v13 = v13 << 32 - 8 | v13 >>> 8;
          v8 = v8 + v13 | 0;
          v7 ^= v8;
          v7 = v7 << 32 - 7 | v7 >>> 7;
          v3 = v3 + m0 | 0;
          v3 = v3 + v4 | 0;
          v14 ^= v3;
          v14 = v14 << 32 - 8 | v14 >>> 8;
          v9 = v9 + v14 | 0;
          v4 ^= v9;
          v4 = v4 << 32 - 7 | v4 >>> 7;
          v1 = v1 + m14 | 0;
          v1 = v1 + v6 | 0;
          v12 ^= v1;
          v12 = v12 << 32 - 8 | v12 >>> 8;
          v11 = v11 + v12 | 0;
          v6 ^= v11;
          v6 = v6 << 32 - 7 | v6 >>> 7;
          v0 = v0 + m11 | 0;
          v0 = v0 + v5 | 0;
          v15 ^= v0;
          v15 = v15 << 32 - 8 | v15 >>> 8;
          v10 = v10 + v15 | 0;
          v5 ^= v10;
          v5 = v5 << 32 - 7 | v5 >>> 7;
          this._state[0] ^= v0 ^ v8;
          this._state[1] ^= v1 ^ v9;
          this._state[2] ^= v2 ^ v10;
          this._state[3] ^= v3 ^ v11;
          this._state[4] ^= v4 ^ v12;
          this._state[5] ^= v5 ^ v13;
          this._state[6] ^= v6 ^ v14;
          this._state[7] ^= v7 ^ v15;
        };
        return BLAKE2s2;
      }()
    );
    exports.BLAKE2s = BLAKE2s;
    function hash(data, digestLength, config) {
      if (digestLength === void 0) {
        digestLength = exports.DIGEST_LENGTH;
      }
      var h2 = new BLAKE2s(digestLength, config);
      h2.update(data);
      var digest = h2.digest();
      h2.clean();
      return digest;
    }
    exports.hash = hash;
  }
});

// ../../vendor/td-kwj-webgpu-msm/node_modules/@stablelib/blake2xs/lib/blake2xs.js
var require_blake2xs = __commonJS({
  "../../vendor/td-kwj-webgpu-msm/node_modules/@stablelib/blake2xs/lib/blake2xs.js"(exports) {
    "use strict";
    var __assign = exports && exports.__assign || Object.assign || function(t2) {
      for (var s, i2 = 1, n = arguments.length; i2 < n; i2++) {
        s = arguments[i2];
        for (var p2 in s) if (Object.prototype.hasOwnProperty.call(s, p2))
          t2[p2] = s[p2];
      }
      return t2;
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    var blake2s_1 = require_blake2s();
    exports.BLOCK_SIZE = blake2s_1.BLOCK_SIZE;
    var wipe_1 = require_wipe();
    exports.MAX_DIGEST_LENGTH = 65534;
    var UNKNOWN_DIGEST_LENGTH = 65535;
    function nodeOffsetWithXOFDigestLength(nodeOffset, digestLength) {
      if (nodeOffset > Math.pow(2, 32) - 1) {
        throw new Error("BLAKE2Xs: node offset " + nodeOffset + " it too big");
      }
      return digestLength * 4294967296 + nodeOffset;
    }
    var BLAKE2Xs = function() {
      function BLAKE2Xs2(digestLength, config) {
        if (digestLength === void 0) {
          digestLength = UNKNOWN_DIGEST_LENGTH;
        }
        this.digestLength = digestLength;
        this.blockSize = blake2s_1.BLOCK_SIZE;
        this._buf = new Uint8Array(blake2s_1.DIGEST_LENGTH);
        this._bufPos = blake2s_1.DIGEST_LENGTH;
        this.finish = this.stream;
        if (digestLength <= 0 || digestLength > UNKNOWN_DIGEST_LENGTH) {
          throw new Error("BLAKE2Xs: incorrect digest length");
        }
        var rootConfig = __assign({}, config, { tree: config && config.tree ? config.tree : {
          fanout: 1,
          maxDepth: 1,
          leafSize: 0,
          nodeOffset: 0,
          nodeDepth: 0,
          innerDigestLength: 0,
          lastNode: false
        } });
        rootConfig.tree.nodeOffset = nodeOffsetWithXOFDigestLength(rootConfig.tree.nodeOffset, digestLength);
        this._hash = new blake2s_1.BLAKE2s(blake2s_1.DIGEST_LENGTH, rootConfig);
        this._outConfig = __assign({}, rootConfig, { key: void 0, tree: {
          fanout: 0,
          maxDepth: 0,
          leafSize: blake2s_1.DIGEST_LENGTH,
          nodeOffset: nodeOffsetWithXOFDigestLength(0, digestLength),
          nodeDepth: 0,
          innerDigestLength: blake2s_1.DIGEST_LENGTH,
          lastNode: false
        } });
        this._left = digestLength;
      }
      BLAKE2Xs2.prototype.update = function(data, dataLength) {
        if (dataLength === void 0) {
          dataLength = data.length;
        }
        this._hash.update(data, dataLength);
        return this;
      };
      BLAKE2Xs2.prototype.stream = function(dst) {
        if (!this._h0) {
          this._h0 = new Uint8Array(blake2s_1.DIGEST_LENGTH);
          this._hash.finish(this._h0);
        }
        if (dst.length === 0) {
          return this;
        }
        if (dst.length > this._left) {
          throw new Error("BLAKE2Xs: cannot generate more bytes");
        }
        for (var i2 = 0; i2 < dst.length; i2++) {
          if (this._bufPos >= blake2s_1.DIGEST_LENGTH) {
            var dlen = this._left < blake2s_1.DIGEST_LENGTH ? this._left : blake2s_1.DIGEST_LENGTH;
            var h2 = new blake2s_1.BLAKE2s(dlen, this._outConfig);
            h2.update(this._h0);
            h2.finish(this._buf);
            h2.clean();
            this._bufPos = 0;
            this._outConfig.tree.nodeOffset++;
          }
          dst[i2] = this._buf[this._bufPos];
          this._bufPos++;
          this._left--;
        }
        return this;
      };
      BLAKE2Xs2.prototype.digest = function() {
        var out = new Uint8Array(this.digestLength);
        this.finish(out);
        return out;
      };
      BLAKE2Xs2.prototype.reset = function() {
        this._hash.reset();
        this._h0 = void 0;
        return this;
      };
      BLAKE2Xs2.prototype.clean = function() {
        this._hash.clean();
        wipe_1.wipe(this._buf);
        this._bufPos = 0;
        this.digestLength = 0;
      };
      return BLAKE2Xs2;
    }();
    exports.BLAKE2Xs = BLAKE2Xs;
    function xof(digestLength, data, key) {
      var h2 = new BLAKE2Xs(digestLength, { key });
      h2.update(data);
      var out = h2.digest();
      h2.clean();
      return out;
    }
    exports.xof = xof;
  }
});

// ../../vendor/td-kwj-webgpu-msm/node_modules/@celo/bls12377js/dist/src/bls.js
var require_bls = __commonJS({
  "../../vendor/td-kwj-webgpu-msm/node_modules/@celo/bls12377js/dist/src/bls.js"(exports) {
    "use strict";
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    exports.__esModule = true;
    exports.tryAndIncrement = exports.signPoPCommon = exports.signPoPNonCompat = exports.signPoP = exports.privateToPublicBytes = exports.padBytes = exports.g2Generator = exports.g1Generator = exports.decompressG2 = exports.compressG2 = exports.decompressG1 = exports.compressG1 = exports.getMiddlePoint = exports.bigToBuffer = exports.bufferToBig = exports.arrayToBuffer = exports.bufferToArray = exports.uint8ArrayToBuffer = exports.reverse = void 0;
    var defs_1 = require_defs();
    var bigInt2 = require_BigInteger();
    var f_1 = __importDefault(require_f());
    var f2_1 = __importDefault(require_f2());
    var g1_1 = __importDefault(require_g1());
    var g2_1 = __importDefault(require_g2());
    var blake2xs_1 = require_blake2xs();
    function reverse(src) {
      var buffer = new Buffer(src.length);
      for (var i2 = 0, j = src.length - 1; i2 <= j; ++i2, --j) {
        buffer[i2] = src[j];
        buffer[j] = src[i2];
      }
      return buffer;
    }
    exports.reverse = reverse;
    function uint8ArrayToBuffer(src) {
      var buffer = new Buffer(src.length);
      for (var i2 = 0; i2 < src.length; i2++) {
        buffer[i2] = src[i2];
      }
      return buffer;
    }
    exports.uint8ArrayToBuffer = uint8ArrayToBuffer;
    function bufferToArray(buf) {
      return buf.toJSON().data;
    }
    exports.bufferToArray = bufferToArray;
    function arrayToBuffer(arr) {
      return new Buffer(arr);
    }
    exports.arrayToBuffer = arrayToBuffer;
    function bufferToBig(buf) {
      var arr = bufferToArray(reverse(buf));
      return bigInt2.fromArray(arr, 256);
    }
    exports.bufferToBig = bufferToBig;
    function bigToBuffer(num) {
      var arr = num.toArray(256).value;
      return reverse(arrayToBuffer(arr));
    }
    exports.bigToBuffer = bigToBuffer;
    function getMiddlePoint() {
      var modulus = bigInt2(defs_1.Defs.modulus);
      return modulus.subtract(1).over(2);
    }
    exports.getMiddlePoint = getMiddlePoint;
    function compressG1(g) {
      var gAffine = g.toAffine();
      var x = padBytes(bigToBuffer(gAffine.x().toBig()), defs_1.Defs.fByteSize);
      var y = gAffine.y().toBig();
      if (y.compare(getMiddlePoint()) > 0) {
        x[x.length - 1] |= 128;
      }
      return x;
    }
    exports.compressG1 = compressG1;
    function decompressG1(bytes) {
      var possibleXBytes = bytes;
      var greatest = (possibleXBytes[possibleXBytes.length - 1] & 128) == 128;
      possibleXBytes[possibleXBytes.length - 1] &= 1;
      var possibleXBig = bufferToBig(possibleXBytes);
      var possibleX = f_1["default"].fromBig(possibleXBig);
      var y = possibleX.multiply(possibleX).multiply(possibleX).add(f_1["default"].fromBig(bigInt2(1))).sqrt();
      var negy = y.negate().toBig();
      var negyIsGreatest = false;
      if (negy.compare(getMiddlePoint()) > 0) {
        negyIsGreatest = true;
      }
      if (negyIsGreatest && greatest) {
        y = y.negate();
      }
      if (!negyIsGreatest && !greatest) {
        y = y.negate();
      }
      return g1_1["default"].fromElements(possibleX, y);
    }
    exports.decompressG1 = decompressG1;
    function compressG2(g) {
      var gAffine = g.toAffine();
      var x = gAffine.x().toFs();
      var x0 = padBytes(bigToBuffer(x[0].toBig()), defs_1.Defs.fByteSize);
      var x1 = padBytes(bigToBuffer(x[1].toBig()), defs_1.Defs.fByteSize);
      var y = gAffine.y().toFs();
      var y0 = y[0].toBig();
      var y1 = y[1].toBig();
      var xBytes = Buffer.concat([x0, x1]);
      if (y1.compare(getMiddlePoint()) > 0) {
        xBytes[xBytes.length - 1] |= 128;
      } else if (y1.compare(bigInt2(0)) == 0 && y0.compare(getMiddlePoint()) > 0) {
        xBytes[xBytes.length - 1] |= 128;
      }
      return xBytes;
    }
    exports.compressG2 = compressG2;
    function decompressG2(bytes) {
      var possibleX0Bytes = bytes.slice(0, bytes.length / 2);
      possibleX0Bytes[possibleX0Bytes.length - 1] &= 1;
      var possibleX0Big = bufferToBig(possibleX0Bytes);
      var possibleX0 = f_1["default"].fromBig(possibleX0Big);
      var possibleX1Bytes = bytes.slice(bytes.length / 2, bytes.length);
      var greatest = (possibleX1Bytes[possibleX1Bytes.length - 1] & 128) == 128;
      possibleX1Bytes[possibleX1Bytes.length - 1] &= 1;
      var possibleX1Big = bufferToBig(possibleX1Bytes);
      var possibleX1 = f_1["default"].fromBig(possibleX1Big);
      var possibleX = f2_1["default"].fromElements(possibleX0, possibleX1);
      var y = possibleX.multiply(possibleX).multiply(possibleX).add(f2_1["default"].fromElements(f_1["default"].fromBig(defs_1.Defs.bTwist[0]), f_1["default"].fromBig(defs_1.Defs.bTwist[1]))).sqrt();
      var negy = y.negate().toFs();
      var negy0 = negy[0].toBig();
      var negy1 = negy[1].toBig();
      var negyIsGreatest = false;
      if (negy1.compare(getMiddlePoint()) > 0) {
        negyIsGreatest = true;
      } else if (negy1.compare(getMiddlePoint()) == 0 && negy0.compare(getMiddlePoint()) > 0) {
        negyIsGreatest = true;
      }
      if (negyIsGreatest && greatest) {
        y = y.negate();
      }
      if (!negyIsGreatest && !greatest) {
        y = y.negate();
      }
      return g2_1["default"].fromElements(possibleX, y);
    }
    exports.decompressG2 = decompressG2;
    function g1Generator() {
      return g1_1["default"].fromElements(f_1["default"].fromBig(defs_1.Defs.g1Generator[0]), f_1["default"].fromBig(defs_1.Defs.g1Generator[1]));
    }
    exports.g1Generator = g1Generator;
    function g2Generator() {
      return g2_1["default"].fromElements(f2_1["default"].fromElements(f_1["default"].fromBig(defs_1.Defs.g2Generator[0][0]), f_1["default"].fromBig(defs_1.Defs.g2Generator[0][1])), f2_1["default"].fromElements(f_1["default"].fromBig(defs_1.Defs.g2Generator[1][0]), f_1["default"].fromBig(defs_1.Defs.g2Generator[1][1])));
    }
    exports.g2Generator = g2Generator;
    function padBytes(buf, expectedLength) {
      var result = new Buffer(buf);
      while (result.length < expectedLength) {
        result = Buffer.concat([
          result,
          new Buffer(1)
        ]);
      }
      return result;
    }
    exports.padBytes = padBytes;
    function privateToPublicBytes(privateKey) {
      var privateKeyBig = bufferToBig(privateKey);
      var publicKeyBytes = compressG2(g2Generator().scalarMult(privateKeyBig));
      return publicKeyBytes;
    }
    exports.privateToPublicBytes = privateToPublicBytes;
    function signPoP(privateKey, address) {
      return signPoPCommon(privateKey, address, true);
    }
    exports.signPoP = signPoP;
    function signPoPNonCompat(privateKey, address) {
      return signPoPCommon(privateKey, address, false);
    }
    exports.signPoPNonCompat = signPoPNonCompat;
    function signPoPCommon(privateKey, address, compat) {
      var privateKeyBig = bufferToBig(privateKey);
      var messagePoint = tryAndIncrement(new Buffer("ULforpop"), address, compat);
      var signedMessage = messagePoint.scalarMult(privateKeyBig);
      var signedMessageScaled = signedMessage.scalarMult(defs_1.Defs.g1Cofactor);
      var signatureBytes = compressG1(signedMessageScaled);
      return signatureBytes;
    }
    exports.signPoPCommon = signPoPCommon;
    function tryAndIncrement(domain, message, compat) {
      var xofDigestLength = 512 / 8;
      for (var i2 = 0; i2 < 256; i2++) {
        var counter = new Buffer(1);
        counter[0] = i2;
        var messageWithCounter = Buffer.concat([
          counter,
          message
        ]);
        var hash = uint8ArrayToBuffer(new blake2xs_1.BLAKE2Xs(xofDigestLength, { personalization: domain }).update(messageWithCounter).digest());
        var possibleXBytes = hash.slice(0, 384 / 8);
        var signPosition = compat ? 2 : 128;
        var greatest = (possibleXBytes[possibleXBytes.length - 1] & signPosition) == signPosition;
        possibleXBytes[possibleXBytes.length - 1] &= 1;
        var possibleXBig = bufferToBig(possibleXBytes);
        var possibleX = void 0;
        try {
          possibleX = f_1["default"].fromBig(possibleXBig);
        } catch (e2) {
          continue;
        }
        var y = void 0;
        try {
          y = possibleX.multiply(possibleX).multiply(possibleX).add(f_1["default"].fromBig(bigInt2(1))).sqrt();
          var negy = y.negate().toBig();
          var negyIsGreatest = false;
          if (negy.compare(getMiddlePoint()) > 0) {
            negyIsGreatest = true;
          }
          if (negyIsGreatest && greatest) {
            y = y.negate();
          }
          if (!negyIsGreatest && !greatest) {
            y = y.negate();
          }
        } catch (e2) {
          continue;
        }
        return g1_1["default"].fromElements(possibleX, y);
      }
      throw new Error("couldn't sign pop");
    }
    exports.tryAndIncrement = tryAndIncrement;
  }
});

// ../../vendor/td-kwj-webgpu-msm/node_modules/@celo/bls12377js/dist/index.js
var require_dist = __commonJS({
  "../../vendor/td-kwj-webgpu-msm/node_modules/@celo/bls12377js/dist/index.js"(exports) {
    "use strict";
    var __createBinding = exports && exports.__createBinding || (Object.create ? function(o2, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o2, k2, desc);
    } : function(o2, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o2[k2] = m[k];
    });
    var __setModuleDefault = exports && exports.__setModuleDefault || (Object.create ? function(o2, v) {
      Object.defineProperty(o2, "default", { enumerable: true, value: v });
    } : function(o2, v) {
      o2["default"] = v;
    });
    var __importStar = exports && exports.__importStar || function(mod) {
      if (mod && mod.__esModule) return mod;
      var result = {};
      if (mod != null) {
        for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
      }
      __setModuleDefault(result, mod);
      return result;
    };
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    exports.__esModule = true;
    exports.Defs = exports.BLS = exports.G2 = exports.G1 = exports.F2 = exports.F = void 0;
    var f_1 = __importDefault(require_f());
    exports.F = f_1["default"];
    var f2_1 = __importDefault(require_f2());
    exports.F2 = f2_1["default"];
    var g1_1 = __importDefault(require_g1());
    exports.G1 = g1_1["default"];
    var g2_1 = __importDefault(require_g2());
    exports.G2 = g2_1["default"];
    var BLS = __importStar(require_bls());
    exports.BLS = BLS;
    var defs_1 = require_defs();
    exports.Defs = defs_1.Defs;
  }
});

// ../../vendor/td-kwj-webgpu-msm/node_modules/file-uri-to-path/index.js
var require_file_uri_to_path = __commonJS({
  "../../vendor/td-kwj-webgpu-msm/node_modules/file-uri-to-path/index.js"(exports, module) {
    var sep = __require("path").sep || "/";
    module.exports = fileUriToPath;
    function fileUriToPath(uri) {
      if ("string" != typeof uri || uri.length <= 7 || "file://" != uri.substring(0, 7)) {
        throw new TypeError("must pass in a file:// URI to convert to a file path");
      }
      var rest = decodeURI(uri.substring(7));
      var firstSlash = rest.indexOf("/");
      var host = rest.substring(0, firstSlash);
      var path = rest.substring(firstSlash + 1);
      if ("localhost" == host) host = "";
      if (host) {
        host = sep + sep + host;
      }
      path = path.replace(/^(.+)\|/, "$1:");
      if (sep == "\\") {
        path = path.replace(/\//g, "\\");
      }
      if (/^.+\:/.test(path)) {
      } else {
        path = sep + path;
      }
      return host + path;
    }
  }
});

// ../../vendor/td-kwj-webgpu-msm/node_modules/bindings/bindings.js
var require_bindings = __commonJS({
  "../../vendor/td-kwj-webgpu-msm/node_modules/bindings/bindings.js"(exports, module) {
    var fs = __require("fs");
    var path = __require("path");
    var fileURLToPath = require_file_uri_to_path();
    var join = path.join;
    var dirname = path.dirname;
    var exists = fs.accessSync && function(path2) {
      try {
        fs.accessSync(path2);
      } catch (e2) {
        return false;
      }
      return true;
    } || fs.existsSync || path.existsSync;
    var defaults = {
      arrow: process.env.NODE_BINDINGS_ARROW || " \u2192 ",
      compiled: process.env.NODE_BINDINGS_COMPILED_DIR || "compiled",
      platform: process.platform,
      arch: process.arch,
      nodePreGyp: "node-v" + process.versions.modules + "-" + process.platform + "-" + process.arch,
      version: process.versions.node,
      bindings: "bindings.node",
      try: [
        // node-gyp's linked version in the "build" dir
        ["module_root", "build", "bindings"],
        // node-waf and gyp_addon (a.k.a node-gyp)
        ["module_root", "build", "Debug", "bindings"],
        ["module_root", "build", "Release", "bindings"],
        // Debug files, for development (legacy behavior, remove for node v0.9)
        ["module_root", "out", "Debug", "bindings"],
        ["module_root", "Debug", "bindings"],
        // Release files, but manually compiled (legacy behavior, remove for node v0.9)
        ["module_root", "out", "Release", "bindings"],
        ["module_root", "Release", "bindings"],
        // Legacy from node-waf, node <= 0.4.x
        ["module_root", "build", "default", "bindings"],
        // Production "Release" buildtype binary (meh...)
        ["module_root", "compiled", "version", "platform", "arch", "bindings"],
        // node-qbs builds
        ["module_root", "addon-build", "release", "install-root", "bindings"],
        ["module_root", "addon-build", "debug", "install-root", "bindings"],
        ["module_root", "addon-build", "default", "install-root", "bindings"],
        // node-pre-gyp path ./lib/binding/{node_abi}-{platform}-{arch}
        ["module_root", "lib", "binding", "nodePreGyp", "bindings"]
      ]
    };
    function bindings(opts) {
      if (typeof opts == "string") {
        opts = { bindings: opts };
      } else if (!opts) {
        opts = {};
      }
      Object.keys(defaults).map(function(i3) {
        if (!(i3 in opts)) opts[i3] = defaults[i3];
      });
      if (!opts.module_root) {
        opts.module_root = exports.getRoot(exports.getFileName());
      }
      if (path.extname(opts.bindings) != ".node") {
        opts.bindings += ".node";
      }
      var requireFunc = typeof __webpack_require__ === "function" ? __non_webpack_require__ : __require;
      var tries = [], i2 = 0, l2 = opts.try.length, n, b2, err;
      for (; i2 < l2; i2++) {
        n = join.apply(
          null,
          opts.try[i2].map(function(p2) {
            return opts[p2] || p2;
          })
        );
        tries.push(n);
        try {
          b2 = opts.path ? requireFunc.resolve(n) : requireFunc(n);
          if (!opts.path) {
            b2.path = n;
          }
          return b2;
        } catch (e2) {
          if (e2.code !== "MODULE_NOT_FOUND" && e2.code !== "QUALIFIED_PATH_RESOLUTION_FAILED" && !/not find/i.test(e2.message)) {
            throw e2;
          }
        }
      }
      err = new Error(
        "Could not locate the bindings file. Tried:\n" + tries.map(function(a) {
          return opts.arrow + a;
        }).join("\n")
      );
      err.tries = tries;
      throw err;
    }
    module.exports = exports = bindings;
    exports.getFileName = function getFileName(calling_file) {
      var origPST = Error.prepareStackTrace, origSTL = Error.stackTraceLimit, dummy = {}, fileName;
      Error.stackTraceLimit = 10;
      Error.prepareStackTrace = function(e2, st) {
        for (var i2 = 0, l2 = st.length; i2 < l2; i2++) {
          fileName = st[i2].getFileName();
          if (fileName !== __filename) {
            if (calling_file) {
              if (fileName !== calling_file) {
                return;
              }
            } else {
              return;
            }
          }
        }
      };
      Error.captureStackTrace(dummy);
      dummy.stack;
      Error.prepareStackTrace = origPST;
      Error.stackTraceLimit = origSTL;
      var fileSchema = "file://";
      if (fileName.indexOf(fileSchema) === 0) {
        fileName = fileURLToPath(fileName);
      }
      return fileName;
    };
    exports.getRoot = function getRoot(file) {
      var dir = dirname(file), prev;
      while (true) {
        if (dir === ".") {
          dir = process.cwd();
        }
        if (exists(join(dir, "package.json")) || exists(join(dir, "node_modules"))) {
          return dir;
        }
        if (prev === dir) {
          throw new Error(
            'Could not find module root given file: "' + file + '". Do you have a `package.json` file? '
          );
        }
        prev = dir;
        dir = join(dir, "..");
      }
    };
  }
});

// ../../vendor/td-kwj-webgpu-msm/node_modules/bigint-buffer/dist/node.js
var require_node = __commonJS({
  "../../vendor/td-kwj-webgpu-msm/node_modules/bigint-buffer/dist/node.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var converter;
    {
      try {
        converter = require_bindings()("bigint_buffer");
      } catch (e2) {
        console.warn("bigint: Failed to load bindings, pure JS will be used (try npm run rebuild?)");
      }
    }
    function toBigIntLE(buf) {
      if (converter === void 0) {
        const reversed = Buffer.from(buf);
        reversed.reverse();
        const hex = reversed.toString("hex");
        if (hex.length === 0) {
          return BigInt(0);
        }
        return BigInt(`0x${hex}`);
      }
      return converter.toBigInt(buf, false);
    }
    exports.toBigIntLE = toBigIntLE;
    function toBigIntBE(buf) {
      if (converter === void 0) {
        const hex = buf.toString("hex");
        if (hex.length === 0) {
          return BigInt(0);
        }
        return BigInt(`0x${hex}`);
      }
      return converter.toBigInt(buf, true);
    }
    exports.toBigIntBE = toBigIntBE;
    function toBufferLE2(num, width) {
      if (converter === void 0) {
        const hex = num.toString(16);
        const buffer = Buffer.from(hex.padStart(width * 2, "0").slice(0, width * 2), "hex");
        buffer.reverse();
        return buffer;
      }
      return converter.fromBigInt(num, Buffer.allocUnsafe(width), false);
    }
    exports.toBufferLE = toBufferLE2;
    function toBufferBE(num, width) {
      if (converter === void 0) {
        const hex = num.toString(16);
        return Buffer.from(hex.padStart(width * 2, "0").slice(0, width * 2), "hex");
      }
      return converter.fromBigInt(num, Buffer.allocUnsafe(width), true);
    }
    exports.toBufferBE = toBufferBE;
  }
});

// ../../vendor/td-kwj-webgpu-msm/src/submission/submission.ts
import assert2 from "assert";

// ../../vendor/td-kwj-webgpu-msm/src/submission/implementation/cuzk/bls12_377.ts
var import_bls12377js = __toESM(require_dist(), 1);
var import_big_integer = __toESM(require_BigInteger(), 1);
var base_field_modulus = {};
base_field_modulus[0 /* BLS12_377 */] = BigInt(
  "0x01ae3a4617c510eac63b05c06ca1493b1a22d9f300f5138f1ef3622fba094800170b5d44300000008508c00000000001"
);
base_field_modulus[1 /* Edwards_BLS12 */] = BigInt(
  "0x12ab655e9a2ca55660b44d1e5c37b00159aa76fed00000010a11800000000001"
);
var BASE_FIELD = BigInt(
  "0x1ae3a4617c510eac63b05c06ca1493b1a22d9f300f5138f1ef3622fba094800170b5d44300000008508c00000000001"
);
function createBaseF(val) {
  return import_bls12377js.F.fromString(val.toString());
}
var createAffinePoint = (x, y, z) => {
  let x_b = createBaseF(x);
  let y_b = createBaseF(y);
  const z_b = createBaseF(z);
  if (z_b.toBig().eq(0)) {
    const pt = import_bls12377js.G1.fromElements(
      createBaseF(BigInt(0)),
      createBaseF(BigInt(1))
    ).scalarMult((0, import_big_integer.default)(0));
    return pt;
  }
  const z_inv = z_b.inverse();
  x_b = x_b.multiply(z_inv);
  y_b = y_b.multiply(z_inv);
  const p2 = import_bls12377js.G1.fromElements(x_b, y_b);
  return p2;
};
var ZERO = createAffinePoint(BigInt(0), BigInt(1), BigInt(0));
var negate = (pt) => {
  if (pt.equals(ZERO)) {
    return pt;
  }
  return pt.negate();
};
var scalarMult = (pt, scalar) => {
  return pt.scalarMult((0, import_big_integer.default)(scalar.toString()));
};
var get_bigint_x_y = (pt) => {
  const x = Object(pt.x().toBig())["value"];
  const y = Object(pt.y().toBig())["value"];
  return { x, y };
};

// ../../vendor/td-kwj-webgpu-msm/src/reference/params/AleoConstants.ts
var ALEO_FIELD_MODULUS = BigInt("8444461749428370424248824938781546531375899335154063827935233455917409239041");
var EDWARDS_A = BigInt("8444461749428370424248824938781546531375899335154063827935233455917409239040");
var EDWARDS_D = BigInt("3021");
var SUBGROUP_CHARACTERISTIC = BigInt("2111115437357092606062206234695386632838870926408408195193685246394721360383");
var BLS12_377_BASE_FIELD = BigInt("258664426012969094010652733694893533536393512754914660539884262666720468348340822774968888139573360124440321458177");
var BLS12_377_SCALAR_FIELD = BigInt("8444461749428370424248824938781546531375899335154063827935233455917409239041");

// ../../vendor/td-kwj-webgpu-msm/src/reference/webgpu/utils.ts
var readBigIntsFromBufferLE = (buffer, bigIntSize = 256) => {
  const totalBigInts = buffer.length / (bigIntSize / 8);
  const bigInts = [];
  for (let i2 = 0; i2 < totalBigInts; i2++) {
    const singleBigIntBuffer = buffer.slice(i2 * (bigIntSize / 8), (i2 + 1) * (bigIntSize / 8));
    const bigIntBufferString = singleBigIntBuffer.reverse().toString("hex");
    const singleBigInt = BigInt("0x" + bigIntBufferString);
    bigInts.push(singleBigInt);
  }
  return bigInts;
};

// ../../vendor/td-kwj-webgpu-msm/node_modules/mustache/mustache.mjs
var objectToString = Object.prototype.toString;
var isArray = Array.isArray || function isArrayPolyfill(object) {
  return objectToString.call(object) === "[object Array]";
};
function isFunction(object) {
  return typeof object === "function";
}
function typeStr(obj) {
  return isArray(obj) ? "array" : typeof obj;
}
function escapeRegExp(string) {
  return string.replace(/[\-\[\]{}()*+?.,\\\^$|#\s]/g, "\\$&");
}
function hasProperty(obj, propName) {
  return obj != null && typeof obj === "object" && propName in obj;
}
function primitiveHasOwnProperty(primitive, propName) {
  return primitive != null && typeof primitive !== "object" && primitive.hasOwnProperty && primitive.hasOwnProperty(propName);
}
var regExpTest = RegExp.prototype.test;
function testRegExp(re, string) {
  return regExpTest.call(re, string);
}
var nonSpaceRe = /\S/;
function isWhitespace(string) {
  return !testRegExp(nonSpaceRe, string);
}
var entityMap = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
  "/": "&#x2F;",
  "`": "&#x60;",
  "=": "&#x3D;"
};
function escapeHtml(string) {
  return String(string).replace(/[&<>"'`=\/]/g, function fromEntityMap(s) {
    return entityMap[s];
  });
}
var whiteRe = /\s*/;
var spaceRe = /\s+/;
var equalsRe = /\s*=/;
var curlyRe = /\s*\}/;
var tagRe = /#|\^|\/|>|\{|&|=|!/;
function parseTemplate(template, tags) {
  if (!template)
    return [];
  var lineHasNonSpace = false;
  var sections = [];
  var tokens = [];
  var spaces = [];
  var hasTag = false;
  var nonSpace = false;
  var indentation = "";
  var tagIndex = 0;
  function stripSpace() {
    if (hasTag && !nonSpace) {
      while (spaces.length)
        delete tokens[spaces.pop()];
    } else {
      spaces = [];
    }
    hasTag = false;
    nonSpace = false;
  }
  var openingTagRe, closingTagRe, closingCurlyRe;
  function compileTags(tagsToCompile) {
    if (typeof tagsToCompile === "string")
      tagsToCompile = tagsToCompile.split(spaceRe, 2);
    if (!isArray(tagsToCompile) || tagsToCompile.length !== 2)
      throw new Error("Invalid tags: " + tagsToCompile);
    openingTagRe = new RegExp(escapeRegExp(tagsToCompile[0]) + "\\s*");
    closingTagRe = new RegExp("\\s*" + escapeRegExp(tagsToCompile[1]));
    closingCurlyRe = new RegExp("\\s*" + escapeRegExp("}" + tagsToCompile[1]));
  }
  compileTags(tags || mustache.tags);
  var scanner = new Scanner(template);
  var start, type, value, chr, token, openSection;
  while (!scanner.eos()) {
    start = scanner.pos;
    value = scanner.scanUntil(openingTagRe);
    if (value) {
      for (var i2 = 0, valueLength = value.length; i2 < valueLength; ++i2) {
        chr = value.charAt(i2);
        if (isWhitespace(chr)) {
          spaces.push(tokens.length);
          indentation += chr;
        } else {
          nonSpace = true;
          lineHasNonSpace = true;
          indentation += " ";
        }
        tokens.push(["text", chr, start, start + 1]);
        start += 1;
        if (chr === "\n") {
          stripSpace();
          indentation = "";
          tagIndex = 0;
          lineHasNonSpace = false;
        }
      }
    }
    if (!scanner.scan(openingTagRe))
      break;
    hasTag = true;
    type = scanner.scan(tagRe) || "name";
    scanner.scan(whiteRe);
    if (type === "=") {
      value = scanner.scanUntil(equalsRe);
      scanner.scan(equalsRe);
      scanner.scanUntil(closingTagRe);
    } else if (type === "{") {
      value = scanner.scanUntil(closingCurlyRe);
      scanner.scan(curlyRe);
      scanner.scanUntil(closingTagRe);
      type = "&";
    } else {
      value = scanner.scanUntil(closingTagRe);
    }
    if (!scanner.scan(closingTagRe))
      throw new Error("Unclosed tag at " + scanner.pos);
    if (type == ">") {
      token = [type, value, start, scanner.pos, indentation, tagIndex, lineHasNonSpace];
    } else {
      token = [type, value, start, scanner.pos];
    }
    tagIndex++;
    tokens.push(token);
    if (type === "#" || type === "^") {
      sections.push(token);
    } else if (type === "/") {
      openSection = sections.pop();
      if (!openSection)
        throw new Error('Unopened section "' + value + '" at ' + start);
      if (openSection[1] !== value)
        throw new Error('Unclosed section "' + openSection[1] + '" at ' + start);
    } else if (type === "name" || type === "{" || type === "&") {
      nonSpace = true;
    } else if (type === "=") {
      compileTags(value);
    }
  }
  stripSpace();
  openSection = sections.pop();
  if (openSection)
    throw new Error('Unclosed section "' + openSection[1] + '" at ' + scanner.pos);
  return nestTokens(squashTokens(tokens));
}
function squashTokens(tokens) {
  var squashedTokens = [];
  var token, lastToken;
  for (var i2 = 0, numTokens = tokens.length; i2 < numTokens; ++i2) {
    token = tokens[i2];
    if (token) {
      if (token[0] === "text" && lastToken && lastToken[0] === "text") {
        lastToken[1] += token[1];
        lastToken[3] = token[3];
      } else {
        squashedTokens.push(token);
        lastToken = token;
      }
    }
  }
  return squashedTokens;
}
function nestTokens(tokens) {
  var nestedTokens = [];
  var collector = nestedTokens;
  var sections = [];
  var token, section;
  for (var i2 = 0, numTokens = tokens.length; i2 < numTokens; ++i2) {
    token = tokens[i2];
    switch (token[0]) {
      case "#":
      case "^":
        collector.push(token);
        sections.push(token);
        collector = token[4] = [];
        break;
      case "/":
        section = sections.pop();
        section[5] = token[2];
        collector = sections.length > 0 ? sections[sections.length - 1][4] : nestedTokens;
        break;
      default:
        collector.push(token);
    }
  }
  return nestedTokens;
}
function Scanner(string) {
  this.string = string;
  this.tail = string;
  this.pos = 0;
}
Scanner.prototype.eos = function eos() {
  return this.tail === "";
};
Scanner.prototype.scan = function scan(re) {
  var match = this.tail.match(re);
  if (!match || match.index !== 0)
    return "";
  var string = match[0];
  this.tail = this.tail.substring(string.length);
  this.pos += string.length;
  return string;
};
Scanner.prototype.scanUntil = function scanUntil(re) {
  var index = this.tail.search(re), match;
  switch (index) {
    case -1:
      match = this.tail;
      this.tail = "";
      break;
    case 0:
      match = "";
      break;
    default:
      match = this.tail.substring(0, index);
      this.tail = this.tail.substring(index);
  }
  this.pos += match.length;
  return match;
};
function Context(view, parentContext) {
  this.view = view;
  this.cache = { ".": this.view };
  this.parent = parentContext;
}
Context.prototype.push = function push(view) {
  return new Context(view, this);
};
Context.prototype.lookup = function lookup(name) {
  var cache = this.cache;
  var value;
  if (cache.hasOwnProperty(name)) {
    value = cache[name];
  } else {
    var context = this, intermediateValue, names, index, lookupHit = false;
    while (context) {
      if (name.indexOf(".") > 0) {
        intermediateValue = context.view;
        names = name.split(".");
        index = 0;
        while (intermediateValue != null && index < names.length) {
          if (index === names.length - 1)
            lookupHit = hasProperty(intermediateValue, names[index]) || primitiveHasOwnProperty(intermediateValue, names[index]);
          intermediateValue = intermediateValue[names[index++]];
        }
      } else {
        intermediateValue = context.view[name];
        lookupHit = hasProperty(context.view, name);
      }
      if (lookupHit) {
        value = intermediateValue;
        break;
      }
      context = context.parent;
    }
    cache[name] = value;
  }
  if (isFunction(value))
    value = value.call(this.view);
  return value;
};
function Writer() {
  this.templateCache = {
    _cache: {},
    set: function set(key, value) {
      this._cache[key] = value;
    },
    get: function get(key) {
      return this._cache[key];
    },
    clear: function clear() {
      this._cache = {};
    }
  };
}
Writer.prototype.clearCache = function clearCache() {
  if (typeof this.templateCache !== "undefined") {
    this.templateCache.clear();
  }
};
Writer.prototype.parse = function parse(template, tags) {
  var cache = this.templateCache;
  var cacheKey = template + ":" + (tags || mustache.tags).join(":");
  var isCacheEnabled = typeof cache !== "undefined";
  var tokens = isCacheEnabled ? cache.get(cacheKey) : void 0;
  if (tokens == void 0) {
    tokens = parseTemplate(template, tags);
    isCacheEnabled && cache.set(cacheKey, tokens);
  }
  return tokens;
};
Writer.prototype.render = function render(template, view, partials, config) {
  var tags = this.getConfigTags(config);
  var tokens = this.parse(template, tags);
  var context = view instanceof Context ? view : new Context(view, void 0);
  return this.renderTokens(tokens, context, partials, template, config);
};
Writer.prototype.renderTokens = function renderTokens(tokens, context, partials, originalTemplate, config) {
  var buffer = "";
  var token, symbol, value;
  for (var i2 = 0, numTokens = tokens.length; i2 < numTokens; ++i2) {
    value = void 0;
    token = tokens[i2];
    symbol = token[0];
    if (symbol === "#") value = this.renderSection(token, context, partials, originalTemplate, config);
    else if (symbol === "^") value = this.renderInverted(token, context, partials, originalTemplate, config);
    else if (symbol === ">") value = this.renderPartial(token, context, partials, config);
    else if (symbol === "&") value = this.unescapedValue(token, context);
    else if (symbol === "name") value = this.escapedValue(token, context, config);
    else if (symbol === "text") value = this.rawValue(token);
    if (value !== void 0)
      buffer += value;
  }
  return buffer;
};
Writer.prototype.renderSection = function renderSection(token, context, partials, originalTemplate, config) {
  var self = this;
  var buffer = "";
  var value = context.lookup(token[1]);
  function subRender(template) {
    return self.render(template, context, partials, config);
  }
  if (!value) return;
  if (isArray(value)) {
    for (var j = 0, valueLength = value.length; j < valueLength; ++j) {
      buffer += this.renderTokens(token[4], context.push(value[j]), partials, originalTemplate, config);
    }
  } else if (typeof value === "object" || typeof value === "string" || typeof value === "number") {
    buffer += this.renderTokens(token[4], context.push(value), partials, originalTemplate, config);
  } else if (isFunction(value)) {
    if (typeof originalTemplate !== "string")
      throw new Error("Cannot use higher-order sections without the original template");
    value = value.call(context.view, originalTemplate.slice(token[3], token[5]), subRender);
    if (value != null)
      buffer += value;
  } else {
    buffer += this.renderTokens(token[4], context, partials, originalTemplate, config);
  }
  return buffer;
};
Writer.prototype.renderInverted = function renderInverted(token, context, partials, originalTemplate, config) {
  var value = context.lookup(token[1]);
  if (!value || isArray(value) && value.length === 0)
    return this.renderTokens(token[4], context, partials, originalTemplate, config);
};
Writer.prototype.indentPartial = function indentPartial(partial, indentation, lineHasNonSpace) {
  var filteredIndentation = indentation.replace(/[^ \t]/g, "");
  var partialByNl = partial.split("\n");
  for (var i2 = 0; i2 < partialByNl.length; i2++) {
    if (partialByNl[i2].length && (i2 > 0 || !lineHasNonSpace)) {
      partialByNl[i2] = filteredIndentation + partialByNl[i2];
    }
  }
  return partialByNl.join("\n");
};
Writer.prototype.renderPartial = function renderPartial(token, context, partials, config) {
  if (!partials) return;
  var tags = this.getConfigTags(config);
  var value = isFunction(partials) ? partials(token[1]) : partials[token[1]];
  if (value != null) {
    var lineHasNonSpace = token[6];
    var tagIndex = token[5];
    var indentation = token[4];
    var indentedValue = value;
    if (tagIndex == 0 && indentation) {
      indentedValue = this.indentPartial(value, indentation, lineHasNonSpace);
    }
    var tokens = this.parse(indentedValue, tags);
    return this.renderTokens(tokens, context, partials, indentedValue, config);
  }
};
Writer.prototype.unescapedValue = function unescapedValue(token, context) {
  var value = context.lookup(token[1]);
  if (value != null)
    return value;
};
Writer.prototype.escapedValue = function escapedValue(token, context, config) {
  var escape = this.getConfigEscape(config) || mustache.escape;
  var value = context.lookup(token[1]);
  if (value != null)
    return typeof value === "number" && escape === mustache.escape ? String(value) : escape(value);
};
Writer.prototype.rawValue = function rawValue(token) {
  return token[1];
};
Writer.prototype.getConfigTags = function getConfigTags(config) {
  if (isArray(config)) {
    return config;
  } else if (config && typeof config === "object") {
    return config.tags;
  } else {
    return void 0;
  }
};
Writer.prototype.getConfigEscape = function getConfigEscape(config) {
  if (config && typeof config === "object" && !isArray(config)) {
    return config.escape;
  } else {
    return void 0;
  }
};
var mustache = {
  name: "mustache.js",
  version: "4.2.0",
  tags: ["{{", "}}"],
  clearCache: void 0,
  escape: void 0,
  parse: void 0,
  render: void 0,
  Scanner: void 0,
  Context: void 0,
  Writer: void 0,
  /**
   * Allows a user to override the default caching strategy, by providing an
   * object with set, get and clear methods. This can also be used to disable
   * the cache by setting it to the literal `undefined`.
   */
  set templateCache(cache) {
    defaultWriter.templateCache = cache;
  },
  /**
   * Gets the default or overridden caching object from the default writer.
   */
  get templateCache() {
    return defaultWriter.templateCache;
  }
};
var defaultWriter = new Writer();
mustache.clearCache = function clearCache2() {
  return defaultWriter.clearCache();
};
mustache.parse = function parse2(template, tags) {
  return defaultWriter.parse(template, tags);
};
mustache.render = function render2(template, view, partials, config) {
  if (typeof template !== "string") {
    throw new TypeError('Invalid template! Template should be a "string" but "' + typeStr(template) + '" was given as the first argument for mustache#render(template, view, partials)');
  }
  return defaultWriter.render(template, view, partials, config);
};
mustache.escape = escapeHtml;
mustache.Scanner = Scanner;
mustache.Context = Context;
mustache.Writer = Writer;
var mustache_default = mustache;

// ../../vendor/td-kwj-webgpu-msm/src/submission/implementation/wgsl/cuzk/convert_point_coords_and_decompose_scalars.template.wgsl
var convert_point_coords_and_decompose_scalars_template_default = "{{> structs }}\n{{> bigint_funcs }}\n{{> field_funcs }}\n{{> barrett_funcs }}\n{{> montgomery_product_funcs }}\n{{ > extract_word_from_bytes_le_funcs }}\n\n// Input buffers\n@group(0) @binding(0)\nvar<storage, read> first_half: array<u32>;\n@group(0) @binding(1)\nvar<storage, read> second_half: array<u32>;\n@group(0) @binding(2)\nvar<storage, read> scalars: array<u32>;\n\n// Output buffers\n@group(0) @binding(3)\nvar<storage, read_write> point_x: array<BigInt>;\n@group(0) @binding(4)\nvar<storage, read_write> point_y: array<BigInt>;\n@group(0) @binding(5)\nvar<storage, read_write> chunks: array<u32>;\n\n// Uniform buffer for parameters\n@group(0) @binding(6)\nvar<uniform> input_size: u32;\n\nconst NUM_SUBTASKS = {{ num_subtasks }}u;\n\n// Scalar chunk bitwidth\nconst CHUNK_SIZE = {{ chunk_size }}u;\n\nfn get_r() -> BigInt {\n    var r: BigInt;\n{{{ r_limbs }}}\n    return r;\n}\n\n@compute\n@workgroup_size({{ workgroup_size }})\nfn main(@builtin(global_invocation_id) global_id: vec3<u32>) {\n    let gidx = global_id.x; \n    let gidy = global_id.y; \n    let id = gidx * {{ num_y_workgroups }}u + gidy;\n\n    let INPUT_SIZE = input_size;\n    let NUM_16_BIT_WORDS_PER_COORD = {{ num_16_bit_words_per_coord }}u;\n\n    // Store the x and y coordinates as byte arrays for easier indexing\n    // Problem:\n    //   x_coords contains input_size * 12 u32s\n    //   y_coords contains input_size * 12 u32s\n    // \n    //   x_bytes needs to have 25 16-bit values stored as u32s\n    //   y_bytes needs to have 25 16-bit values stored as u32s\n\n    var x_bytes: array<u32, {{ num_16_bit_words_per_coord }}>;\n    var y_bytes: array<u32, {{ num_16_bit_words_per_coord }}>;\n    var h = INPUT_SIZE / 2u;\n\n    for (var i = 0u; i < 12u; i ++) {\n        var x: u32;\n        var y: u32;\n\n        if (id < h) {\n            x = first_half[id * 24u + i];\n            y = first_half[id * 24u + i + 12u];\n        } else {\n            x = second_half[(id - h) * 24u + i];\n            y = second_half[(id - h) * 24u + i + 12u];\n        }\n\n        x_bytes[NUM_16_BIT_WORDS_PER_COORD - 1 - (i * 2)] = x & 65535u;\n        x_bytes[NUM_16_BIT_WORDS_PER_COORD - 1 - (i * 2) - 1] = x >> 16u;\n\n        y_bytes[NUM_16_BIT_WORDS_PER_COORD - 1 - (i * 2)] = y & 65535u;\n        y_bytes[NUM_16_BIT_WORDS_PER_COORD - 1 - (i * 2) - 1] = y >> 16u;\n    }\n\n    // Convert the byte arrays to BigInts with word_size limbs\n    var x_bigint: BigInt;\n    var y_bigint: BigInt;\n    for (var i = 0u; i < NUM_WORDS - 1u; i ++) {\n        x_bigint.limbs[i] = extract_word_from_coord_bytes_le(x_bytes, i, WORD_SIZE);\n        y_bigint.limbs[i] = extract_word_from_coord_bytes_le(y_bytes, i, WORD_SIZE);\n    }\n\n    let shift = (((NUM_WORDS * WORD_SIZE - 256u) + 16u) - WORD_SIZE);\n    x_bigint.limbs[NUM_WORDS - 1u] = x_bytes[0] >> shift;\n    y_bigint.limbs[NUM_WORDS - 1u] = y_bytes[0] >> shift;\n\n    // Convert x and y coordinates to Montgomery form\n    var r = get_r();\n    point_x[id] = field_mul(&x_bigint, &r);\n    point_y[id] = field_mul(&y_bigint, &r);\n\n    // Note that we only compute the t and z coordinates in the SMVP shader\n    // as WebGPU limits the number of buffers per shader to 8.\n\n    // Decompose scalars\n    var scalar_bytes: array<u32, 16>;\n    for (var i = 0u; i < 8u; i++) {\n        let s = scalars[id * 8 + i];\n        let hi = s >> 16u;\n        let lo = s & 65535u;\n        scalar_bytes[15 - (i * 2)] = lo;\n        scalar_bytes[15 - (i * 2) - 1] = hi;\n    }\n\n    // Extract scalar chunks and store them in chunks_arr\n    var chunks_arr: array<u32, {{ num_subtasks }}>;\n    for (var i = 0u; i < NUM_SUBTASKS; i++) {\n        let offset = i * INPUT_SIZE;\n        chunks_arr[i] = extract_word_from_bytes_le(scalar_bytes, i, CHUNK_SIZE);\n    }\n    chunks_arr[NUM_SUBTASKS - 1] = scalar_bytes[0] >> (((NUM_SUBTASKS * CHUNK_SIZE - 256u) + 16u) - CHUNK_SIZE);\n\n    // Iterate through chunks_arr to compute the signed indices\n    let l = {{ num_columns }}u;\n    let s = l / 2u;\n\n    var signed_slices: array<i32, {{ num_subtasks }}>;\n    var carry = 0u;\n    for (var i = 0u; i < NUM_SUBTASKS; i ++) {\n        signed_slices[i] = i32(chunks_arr[i] + carry);\n        if (signed_slices[i] >= i32(s)) {\n            signed_slices[i] = (i32(l) - signed_slices[i]) * -1i;\n            carry = 1u;\n        } else {\n            carry = 0u;\n        }\n    }\n\n    for (var i = 0u; i < NUM_SUBTASKS; i++) {\n        let offset = i * INPUT_SIZE;\n\n        // Note that we add s (half_num_columns) to the bucket index so we\n        // don't store negative values, while retaining information about the\n        // sign of the original index.\n        chunks[id + offset] = u32(signed_slices[i]) + s;\n    }\n\n    {{{ recompile }}}\n}\n";

// ../../vendor/td-kwj-webgpu-msm/src/submission/implementation/wgsl/cuzk/extract_word_from_bytes_le.template.wgsl
var extract_word_from_bytes_le_template_default = "fn extract_word_from_coord_bytes_le(\n    input: array<u32, {{ num_16_bit_words_per_coord }}>,\n    word_idx: u32,\n    chunk_size: u32\n) -> u32 {\n    var word = 0u;\n    let start_byte_idx = {{ num_16_bit_words_per_coord }}u - 1u - ((word_idx * chunk_size + chunk_size) / 16u);\n    let end_byte_idx = {{ num_16_bit_words_per_coord }}u - 1u - ((word_idx * chunk_size) / 16u);\n\n    let start_byte_offset = (word_idx * chunk_size + chunk_size) % 16u;\n    let end_byte_offset = (word_idx * chunk_size) % 16u;\n\n    var mask = 0u;\n    if (start_byte_offset > 0u) {\n        mask = (2u << (start_byte_offset - 1u)) - 1u;\n    }\n    if (start_byte_idx == end_byte_idx) {\n        word = (input[start_byte_idx] & mask) >> end_byte_offset;\n    } else {\n        word = (input[start_byte_idx] & mask) << (16u - end_byte_offset);\n        word += input[end_byte_idx] >> end_byte_offset;\n    }\n\n    return word;\n}\n\nfn extract_word_from_bytes_le(\n    input: array<u32, 16>,\n    word_idx: u32,\n    chunk_size: u32\n) -> u32 {\n    var word = 0u;\n    let start_byte_idx = 15u - ((word_idx * chunk_size + chunk_size) / 16u);\n    let end_byte_idx = 15u - ((word_idx * chunk_size) / 16u);\n\n    let start_byte_offset = (word_idx * chunk_size + chunk_size) % 16u;\n    let end_byte_offset = (word_idx * chunk_size) % 16u;\n\n    var mask = 0u;\n    if (start_byte_offset > 0u) {\n        mask = (2u << (start_byte_offset - 1u)) - 1u;\n    }\n    if (start_byte_idx == end_byte_idx) {\n        word = (input[start_byte_idx] & mask) >> end_byte_offset;\n    } else {\n        word = (input[start_byte_idx] & mask) << (16u - end_byte_offset);\n        word += input[end_byte_idx] >> end_byte_offset;\n    }\n\n    return word;\n}\n";

// ../../vendor/td-kwj-webgpu-msm/src/submission/implementation/wgsl/struct/structs.template.wgsl
var structs_template_default = "struct Point {\n  x: BigInt,\n  y: BigInt,\n  z: BigInt\n}\n\nstruct BigInt {\n    limbs: array<u32, {{ num_words }}>\n}\n";

// ../../vendor/td-kwj-webgpu-msm/src/submission/implementation/wgsl/bigint/bigint.template.wgsl
var bigint_template_default = "fn bigint_double(a: ptr<function, BigInt>, res: ptr<function, BigInt>) -> u32 {\n    var carry: u32 = 0u;\n    for (var j: u32 = 0u; j < NUM_WORDS; j ++) {\n        let c: u32 = ((*a).limbs[j] * 2u) + carry;\n        (*res).limbs[j] = c & MASK;\n        carry = c >> WORD_SIZE;\n    }\n    return carry;\n}\n\nfn bigint_add(a: ptr<function, BigInt>, b: ptr<function, BigInt>, res: ptr<function, BigInt>) -> u32 {\n    var carry: u32 = 0u;\n    for (var j: u32 = 0u; j < NUM_WORDS; j ++) {\n        let c: u32 = (*a).limbs[j] + (*b).limbs[j] + carry;\n        (*res).limbs[j] = c & MASK;\n        carry = c >> WORD_SIZE;\n    }\n    return carry;\n}\n\nfn bigint_sub(a: ptr<function, BigInt>, b: ptr<function, BigInt>, res: ptr<function, BigInt>) -> u32 {\n    var borrow: u32 = 0u;\n    for (var i: u32 = 0u; i < NUM_WORDS; i = i + 1u) {\n        (*res).limbs[i] = (*a).limbs[i] - (*b).limbs[i] - borrow;\n        if ((*a).limbs[i] < ((*b).limbs[i] + borrow)) {\n            (*res).limbs[i] += TWO_POW_WORD_SIZE;\n            borrow = 1u;\n        } else {\n            borrow = 0u;\n        }\n    }\n    return borrow;\n}\n\nfn bigint_gt(x: ptr<function, BigInt>, y: ptr<function, BigInt>) -> u32 {\n    for (var idx = 0u; idx < NUM_WORDS; idx ++) {\n        var i = NUM_WORDS - 1u - idx;\n        if ((*x).limbs[i] < (*y).limbs[i]) {\n            return 0u;\n        } else if ((*x).limbs[i] > (*y).limbs[i]) {\n            return 1u;\n        }\n    }\n    return 0u;\n}\n";

// ../../vendor/td-kwj-webgpu-msm/src/submission/implementation/wgsl/field/field.template.wgsl
var field_template_default = "fn fr_add(a: ptr<function, BigInt>, b: ptr<function, BigInt>) -> BigInt { \n    var res: BigInt;\n    bigint_add(a, b, &res);\n    return fr_reduce(&res);\n}\n\nfn fr_reduce(a: ptr<function, BigInt>) -> BigInt {\n    var res: BigInt;\n    var p: BigInt = get_p();\n    var underflow = bigint_sub(a, &p, &res);\n    if (underflow == 1u) {\n        return *a;\n    }\n\n    return res;\n}\n\nfn fr_sub(a: ptr<function, BigInt>, b: ptr<function, BigInt>) -> BigInt { \n    var res: BigInt;\n    \n    var c = bigint_gt(a, b);\n    if (c == 0u) { // a < b\n        var r: BigInt;\n        bigint_sub(b, a, &r);\n        var p = get_p();\n        bigint_sub(&p, &r, &res);\n        return res;\n    } else { // a > b\n        bigint_sub(a, b, &res);\n        return res;\n    }\n}\n";

// ../../vendor/td-kwj-webgpu-msm/src/submission/implementation/wgsl/curve/ec_bls12_377.template.wgsl
var ec_bls12_377_template_default = "fn is_zero(coord: BigInt) -> bool {\n    for (var i = 0u; i < NUM_WORDS; i ++) {\n        if (coord.limbs[i] != 0u) {\n            return false;\n        }\n    }\n    return true;\n}\n\n// Adds any two projective points\n// https://www.hyperelliptic.org/EFD/g1p/auto-shortw-projective.html#addition-add-2002-bj\n// 16M, 5 add, 4 sub\nfn add_points(p1: Point, p2: Point) -> Point {\n    var X1 = p1.x; var Y1 = p1.y; var Z1 = p1.z;\n    var X2 = p2.x; var Y2 = p2.y; var Z2 = p2.z;\n\n    if (is_zero(Z1)) {\n        return p2;\n    }\n    if (is_zero(Z2)) {\n        return p1;\n    }\n\n    var U1 = montgomery_product(&X1, &Z2);\n    var U2 = montgomery_product(&X2, &Z1);\n    var S1 = montgomery_product(&Y1, &Z2);\n    var S2 = montgomery_product(&Y2, &Z1);\n    var ZZ = montgomery_product(&Z1, &Z2);\n    var T = fr_add(&U1, &U2);\n    var M = fr_add(&S1, &S2);\n    var U1U2 = montgomery_product(&U1, &U2);\n    var TT = montgomery_product(&T, &T);\n    var R = fr_sub(&TT, &U1U2);\n    var F = montgomery_product(&ZZ, &M);\n    var L = montgomery_product(&M, &F);\n    var G = montgomery_product(&T, &L);\n    var RR = montgomery_product(&R, &R);\n    var W = fr_sub(&RR, &G);\n    var FW = montgomery_product(&F, &W);\n    var X3 = fr_add(&FW, &FW);\n    var W2 = fr_add(&W, &W);\n    var GW2 = fr_sub(&G, &W2);\n    var RGW2 = montgomery_product(&R, &GW2);\n    var LL = montgomery_product(&L, &L);\n    var Y3 = fr_sub(&RGW2, &LL);\n\n    var FF = montgomery_product(&F, &F);\n    var FFF = montgomery_product(&FF, &F);\n    var Z3 = fr_add(&FFF, &FFF);\n\n    return Point(X3, Y3, Z3);\n}\n\n// https://www.hyperelliptic.org/EFD/g1p/auto-shortw-projective.html#doubling-dbl-2007-bl\nfn double_point(p1: Point) -> Point {\n    // 10M + 7add + 4 sub\n    var x = p1.x; var y = p1.y; var z = p1.z;\n    var XX = montgomery_product(&x, &x);\n    var w = fr_add(&XX, &XX);\n    w = fr_add(&w, &XX);\n    var y1z1 = montgomery_product(&y, &z);\n    var s = fr_add(&y1z1, &y1z1);\n    var ss = montgomery_product(&s, &s);\n    var sss = montgomery_product(&ss, &s);\n    var R = montgomery_product(&y, &s);\n    var RR = montgomery_product(&R, &R);\n    var X1R = fr_add(&x, &R);\n    var X1RX1R = montgomery_product(&X1R, &X1R);\n    var xxrr = fr_add(&XX, &RR);\n    var B = fr_sub(&X1RX1R, &xxrr);\n    var ww = montgomery_product(&w, &w);\n    var bb = fr_add(&B, &B);\n    var h = fr_sub(&ww, &bb);\n    var X3 = montgomery_product(&h, &s);\n    var bh = fr_sub(&B, &h);\n    var RRRR = fr_add(&RR, &RR);\n    var wbh = montgomery_product(&w, &bh);\n    var Y3 = fr_sub(&wbh, &RRRR);\n    return Point(X3, Y3, sss);\n}\n\n";

// ../../vendor/td-kwj-webgpu-msm/src/submission/implementation/wgsl/cuzk/barrett.template.wgsl
var barrett_template_default = "const W_MASK = {{ w_mask }}u;\nconst SLACK = {{ slack }}u;\n\nstruct BigIntWide {\n    limbs: array<u32, {{ num_words_mul_two }}>\n}\n\nfn get_mu() -> BigInt {\n    var mu: BigInt;\n{{{ mu_limbs }}}\n    return mu;\n}\n\nfn get_p_wide() -> BigIntWide {\n    var p: BigIntWide;\n{{{ p_limbs }}}\n    return p;\n}\n\nfn mul(a: ptr<function, BigInt>, b: ptr<function, BigInt>) -> BigIntWide {\n    var res: BigIntWide;\n    for (var i = 0u; i < NUM_WORDS; i = i + 1u) {\n        for (var j = 0u; j < NUM_WORDS; j = j + 1u) {\n            let c = (*a).limbs[i] * (*b).limbs[j];\n            res.limbs[i+j] += c & W_MASK;\n            res.limbs[i+j+1] += c >> WORD_SIZE;\n        }   \n    }\n\n    // start from 0 and carry the extra over to the next index\n    for (var i = 0u; i < 2 * NUM_WORDS - 1; i = i + 1u) {\n        res.limbs[i+1] += res.limbs[i] >> WORD_SIZE;\n        res.limbs[i] = res.limbs[i] & W_MASK;\n    }\n    return res;\n}\n\nfn sub_512(a: ptr<function, BigIntWide>, b: ptr<function, BigIntWide>, res: ptr<function, BigIntWide>) -> u32 {\n    var borrow = 0u;\n    for (var i = 0u; i < 2u * NUM_WORDS; i = i + 1u) {\n        (*res).limbs[i] = (*a).limbs[i] - (*b).limbs[i] - borrow;\n        if ((*a).limbs[i] < ((*b).limbs[i] + borrow)) {\n            (*res).limbs[i] += W_MASK + 1u;\n            borrow = 1u;\n        } else {\n            borrow = 0u;\n        }\n    }\n    return borrow;\n}\n\nfn get_higher_with_slack(a: ptr<function, BigIntWide>) -> BigInt {\n    var out: BigInt;\n    for (var i = 0u; i < NUM_WORDS; i = i + 1u) {\n        out.limbs[i] = (((*a).limbs[i + NUM_WORDS] << SLACK) + ((*a).limbs[i + NUM_WORDS - 1] >> (WORD_SIZE - SLACK))) & W_MASK;\n    }\n    return out;\n}\n\nfn field_mul(a: ptr<function, BigInt>, b: ptr<function, BigInt>) -> BigInt {\n    var xy: BigIntWide = mul(a, b);\n    var xy_hi: BigInt = get_higher_with_slack(&xy);\n    var mu = get_mu();\n    var l: BigIntWide = mul(&xy_hi, &mu);\n    var l_hi: BigInt = get_higher_with_slack(&l);\n    var p = get_p();\n    var lp: BigIntWide = mul(&l_hi, &p);\n    var r_wide: BigIntWide;\n    sub_512(&xy, &lp, &r_wide);\n\n    var r_wide_reduced: BigIntWide;\n    var p_wide = get_p_wide();\n    var underflow = sub_512(&r_wide, &p_wide, &r_wide_reduced);\n    if (underflow == 0u) {\n        r_wide = r_wide_reduced;\n    }\n    var r: BigInt;\n    for (var i = 0u; i < NUM_WORDS; i = i + 1u) {\n        r.limbs[i] = r_wide.limbs[i];\n    }\n    return fr_reduce(&r);\n}\n";

// ../../vendor/td-kwj-webgpu-msm/src/submission/implementation/wgsl/montgomery/mont_pro_product.template.wgsl
var mont_pro_product_template_default = "const NUM_WORDS = {{ num_words }}u;\nconst WORD_SIZE = {{ word_size }}u;\nconst MASK = {{ mask }}u;\nconst TWO_POW_WORD_SIZE = {{ two_pow_word_size }}u;\nconst N0 = {{ n0 }}u;\n\nfn get_p() -> BigInt {\n    var p: BigInt;\n{{{ p_limbs }}}\n    return p;\n}\n\n// An optimised variant of the Montgomery product algorithm from\n// https://github.com/mitschabaude/montgomery#13-x-30-bit-multiplication\nfn montgomery_product(x: ptr<function, BigInt>, y: ptr<function, BigInt>) -> BigInt {\n    var s: BigInt;\n    var p = get_p();\n\n    for (var i = 0u; i < NUM_WORDS; i ++) {\n        var t = s.limbs[0] + (*x).limbs[i] * (*y).limbs[0];\n\n        var tprime = t & MASK;\n\n        var qi = (N0 * tprime) & MASK;\n\n        var c = (t + qi * p.limbs[0]) >> WORD_SIZE;\n\n        s.limbs[0] = s.limbs[1] + (*x).limbs[i] * (*y).limbs[1] + qi * p.limbs[1] + c;\n\n        // Since nSafe = 32 when NUM_WORDS = 20, we can perform the following\n        // iterations without performing a carry.\n        for (var j = 2u; j < NUM_WORDS; j ++) {\n            s.limbs[j - 1u] = s.limbs[j] + (*x).limbs[i] * (*y).limbs[j] + qi * p.limbs[j];\n        }\n\n        s.limbs[NUM_WORDS - 2u] = (*x).limbs[i] * (*y).limbs[NUM_WORDS - 1u] + qi * p.limbs[NUM_WORDS - 1u];\n    }\n\n    // To paraphrase mitschabaude: a last round of carries to ensure that each\n    // limb is at most WORD_SIZE bits\n    var c = 0u;\n    for (var i = 0u; i < NUM_WORDS; i ++) {\n        var v = s.limbs[i] + c;\n        c = v >> WORD_SIZE;\n        s.limbs[i] = v & MASK;\n    }\n\n    return conditional_reduce(&s, &p);\n}\n\nfn conditional_reduce(x: ptr<function, BigInt>, y: ptr<function, BigInt>) -> BigInt {\n    // Determine if x > y\n    var x_gt_y = bigint_gt(x, y);\n\n    if (x_gt_y == 1u) {\n        var res: BigInt;\n        bigint_sub(x, y, &res);\n        return res;\n    }\n\n    return *x;\n}\n";

// ../../vendor/td-kwj-webgpu-msm/src/submission/implementation/wgsl/cuzk/transpose_serial.wgsl
var transpose_serial_default = '/// Input storage buffers.\n@group(0) @binding(0)\nvar<storage, read> all_csr_col_idx: array<u32>;\n\n/// Output storage buffers.\n@group(0) @binding(1)\nvar<storage, read_write> all_csc_col_ptr: array<atomic<u32>>;\n@group(0) @binding(2)\nvar<storage, read_write> all_csc_val_idxs: array<u32>;\n\n/// Intermediate storage buffer.\n@group(0) @binding(3)\nvar<storage, read_write> all_curr: array<u32>;\n\n/// Uniform storage buffer. Used instead of shader template constants\n/// to avoid recompiling the shader if either value changes.\n@group(0) @binding(4)\nvar<uniform> params: vec3<u32>;\n\n/// Serial transpose algo adapted from Wang et al, 2016, "Parallel\n/// Transposition of Sparse Data Structures".\n/// https://synergy.cs.vt.edu/pubs/papers/wang-transposition-ics16.pdf\n\n/// This shader implements a serial transpose algorithm, but each thread in\n/// the workgroup handles the CSR matrix for a subtask, so num_subtasks\n/// transpositions happen in parallel.\n\n/// Note that there is no csr_row_ptr input buffer; rather, we calculate it\n/// on the fly using calc_start_end. We also do not rearrange the nonzero\n/// elements in-place, but instead output an array of their new positions\n/// (all_csc_val_idxs).\n@compute\n@workgroup_size({{ workgroup_size }})\nfn main(@builtin(global_invocation_id) global_id: vec3<u32>) {    \n    /// Subtask id.\n    let subtask_idx = global_id.x;\n\n    /// Number of rows.\n    let m = params[0];\n\n    /// Number of columns.\n    let n = params[1];\n\n    /// Input size.\n    let input_size = params[2];\n\n    /// Index offsets depending on the subtask ID (aka thread ID) and the slice length.\n    let ccp_offset = subtask_idx * (n + 1u);\n    let cci_offset = subtask_idx * input_size;\n    let curr_offset = subtask_idx * n;\n\n    /// "Count the number of nonzero elements in each column" (Wang et al, 2016).\n    for (var j = 0u; j < input_size; j++) {\n        atomicAdd(&all_csc_col_ptr[ccp_offset + all_csr_col_idx[cci_offset + j] + 1u], 1u);\n    }\n\n    /// Prefix sum, aka cumulative/incremental sum.\n    for (var i = 1u; i < n + 1u; i++) {\n        var incremental_sum = atomicLoad(&all_csc_col_ptr[ccp_offset + i - 1u]);\n        atomicAdd(&all_csc_col_ptr[ccp_offset + i], incremental_sum);\n    }\n\n    /// "Traverse the nonzero elements again and move them to their final\n    /// positions determined by the column offsets in csc_col_ptr and their\n    /// current relative positions in curr." (Wang et al, 2016).\n    var val = 0u;\n    for (var j = 0u; j < input_size; j++) {\n        var loc = atomicLoad(&all_csc_col_ptr[ccp_offset + all_csr_col_idx[cci_offset + j]]);\n        loc += all_curr[curr_offset + all_csr_col_idx[cci_offset + j]];\n        all_curr[curr_offset + all_csr_col_idx[cci_offset + j]]++;\n        all_csc_val_idxs[cci_offset + loc] = val;\n        val++;\n    }\n\n    {{{ recompile }}}\n}';

// ../../vendor/td-kwj-webgpu-msm/src/submission/implementation/wgsl/cuzk/smvp_bls12_377.template.wgsl
var smvp_bls12_377_template_default = "{{> structs }}\n{{> montgomery_product_funcs }}\n{{> field_funcs }}\n{{> bigint_funcs }}\n{{> ec_funcs }}\n\n// Input buffers\n@group(0) @binding(0)\nvar<storage, read> row_ptr: array<u32>;\n@group(0) @binding(1)\nvar<storage, read> val_idx: array<u32>;\n@group(0) @binding(2)\nvar<storage, read> new_point_x: array<BigInt>;\n@group(0) @binding(3)\nvar<storage, read> new_point_y: array<BigInt>;\n\n// Output buffers\n@group(0) @binding(4)\nvar<storage, read_write> bucket_x: array<BigInt>;\n@group(0) @binding(5)\nvar<storage, read_write> bucket_y: array<BigInt>;\n@group(0) @binding(6)\nvar<storage, read_write> bucket_z: array<BigInt>;\n\n// Params buffer\n@group(0) @binding(7)\nvar<uniform> params: vec4<u32>;\n\nfn get_r() -> BigInt {\n    var r: BigInt;\n{{{ r_limbs }}}\n    return r;\n}\n\nfn get_paf() -> Point {\n    var result: Point;\n    result.y = get_r();\n    return result;\n}\n\n// This double-and-add code is adapted from the ZPrize test harness:\n// https://github.com/demox-labs/webgpu-msm/blob/main/src/reference/webgpu/wgsl/Curve.ts#L78\nfn double_and_add(point: Point, scalar: u32) -> Point {\n    // Set result to the point at infinity\n    var result: Point = get_paf();\n\n    var s = scalar;\n    var temp = point;\n\n    while (s != 0u) {\n        if ((s & 1u) == 1u) {\n            result = add_points(result, temp);\n        }\n        temp = double_point(temp);\n        s = s >> 1u;\n    }\n    return result;\n}\n\n// Point negation only involves multiplying the Y coordinate by -1 in\n// the field\nfn negate_point(point: Point) -> Point {\n    var p = get_p();\n    var y = point.y;\n    var neg_y: BigInt;\n    bigint_sub(&p, &y, &neg_y);\n    return Point(point.x, neg_y, point.z);\n}\n\n@compute\n@workgroup_size({{ workgroup_size }})\nfn main(@builtin(global_invocation_id) global_id: vec3<u32>) {    \n    let input_size = params[0];\n    let num_y_workgroups = params[1];\n    let num_z_workgroups = params[2];\n    let subtask_offset = params[3];\n\n    let gidx = global_id.x; \n    let gidy = global_id.y; \n    var gidz = global_id.z;\n    let id = (gidx * num_y_workgroups + gidy) * num_z_workgroups + gidz;\n\n    let num_columns = {{ num_columns }}u;\n    let l = num_columns;\n    let h = {{ half_num_columns }}u;\n\n    // Define custom subtask_idx\n    let subtask_idx = (id / h);\n\n    var inf = get_paf();\n\n    let rp_offset = (subtask_idx + subtask_offset) * (num_columns + 1u);\n\n    // As we use the signed bucket index technique, each thread handles two\n    // buckets.\n    for (var j = 0u; j < 2u; j ++) {\n        var row_idx = (id % h) + h;\n        if (j == 1u) {\n            row_idx = h - (id % h);\n        }\n\n        if (j == 0u && id % h == 0u) {\n            row_idx = 0u;\n        }\n\n        let row_begin = row_ptr[rp_offset + row_idx];\n        let row_end = row_ptr[rp_offset + row_idx + 1u];\n        var sum = inf;\n\n        // Add up all the points in the bucket\n        for (var k = row_begin; k < row_end; k ++) {\n            let idx = val_idx[(subtask_idx + subtask_offset) * input_size + k];\n\n            var x = new_point_x[idx];\n            var y = new_point_y[idx];\n            var z = get_r();\n            let pt = Point(x, y, z);\n\n            sum = add_points(sum, pt);\n        }\n\n        // Negate the point if the recovered bucket index is negative.\n        // Since we've added half_num_columns to each scalar chunk in\n        // convert_point_coords_and_decompose_scalars.template.wgsl, we know if\n        // the original bucket index is negative if it is less than\n        // half_num_columns.\n        var bucket_idx = 0u;\n        if (h > row_idx) {\n            bucket_idx = h - row_idx;\n            sum = negate_point(sum);\n        } else {\n            bucket_idx = row_idx - h;\n        }\n\n        let bi = id + subtask_offset * h;\n\n        if (bucket_idx > 0u) {\n            // Store the result in buckets[thread_id]. Each thread must use\n            // a unique storage location (thread_id) to prevent race\n            // conditions.\n            if (j == 1) {\n                // Since the point has been set, add to it.\n                let bucket = Point(\n                    bucket_x[bi],\n                    bucket_y[bi],\n                    bucket_z[bi]\n                );\n                sum = add_points(bucket, sum);\n            }\n\n            // Set the point. Since no point has been set when j == 0, we can just\n            // overwrite the data.\n            bucket_x[bi] = sum.x;\n            bucket_y[bi] = sum.y;\n            bucket_z[bi] = sum.z;\n        }\n    }\n\n    {{{ recompile }}}\n}\n";

// ../../vendor/td-kwj-webgpu-msm/src/submission/implementation/wgsl/cuzk/bpr.template.wgsl
var bpr_template_default = "{{> structs }}\n{{> montgomery_product_funcs }}\n{{> field_funcs }}\n{{> bigint_funcs }}\n{{> ec_funcs }}\n\n/// Used as input buffers for the bucket sums from SMVP, but also repurposed to\n/// store the m points.\n@group(0) @binding(0)\nvar<storage, read_write> bucket_sum_x: array<BigInt>;\n@group(0) @binding(1)\nvar<storage, read_write> bucket_sum_y: array<BigInt>;\n@group(0) @binding(2)\nvar<storage, read_write> bucket_sum_z: array<BigInt>;\n\n// Output buffers to store the g points\n@group(0) @binding(3)\nvar<storage, read_write> g_points_x: array<BigInt>;\n@group(0) @binding(4)\nvar<storage, read_write> g_points_y: array<BigInt>;\n@group(0) @binding(5)\nvar<storage, read_write> g_points_z: array<BigInt>;\n\n// Unfiform storage buffer.\n@group(0) @binding(6)\nvar<uniform> params: vec3<u32>;\n\nfn get_r() -> BigInt {\n    var r: BigInt;\n{{{ r_limbs }}}\n    return r;\n}\n\nfn get_paf() -> Point {\n    var result: Point;\n    result.y = get_r();\n    return result;\n}\n\n/// This double-and-add code is adapted from the ZPrize test harness:\n/// https://github.com/demox-labs/webgpu-msm/blob/main/src/reference/webgpu/wgsl/Curve.ts#L78.\nfn double_and_add(point: Point, scalar: u32) -> Point {\n    /// Set result to the point at infinity.\n    var result: Point = get_paf();\n\n    var s = scalar;\n    var temp = point;\n\n    while (s != 0u) {\n        if ((s & 1u) == 1u) {\n            result = add_points(result, temp);\n        }\n        temp = double_point(temp);\n        s = s >> 1u;\n    }\n    return result;\n}\n\nfn load_bucket_sum(idx: u32) -> Point {\n    return Point(\n        bucket_sum_x[idx],\n        bucket_sum_y[idx],\n        bucket_sum_z[idx]\n    );\n}\n\n@compute\n@workgroup_size({{ workgroup_size }})\nfn stage_1(@builtin(global_invocation_id) global_id: vec3<u32>) {    \n    let thread_id = global_id.x; \n    let num_threads_per_subtask = {{ workgroup_size }}u;\n\n    let subtask_idx = params[0]; // 0, 2, 4, 6, ...\n    let num_columns = params[1]; // 65536\n    let num_subtasks_per_bpr = params[2]; // Must be a power of 2\n\n    /// Number of buckets per subtask.\n    let num_buckets_per_subtask = num_columns / 2u; // 2 ** 15 = 32768\n\n    // e.g. if each iteration handles 2 subtasks and there are 32768 buckets\n    // per subtask, the number of buckets handled per BPR iteration is 65536\n    let num_buckets_per_bpr = num_buckets_per_subtask * num_subtasks_per_bpr;\n\n    /// Number of buckets to reduce per thread.\n    let buckets_per_thread = num_buckets_per_subtask / \n                             num_threads_per_subtask;\n\n    let multiplier = subtask_idx + (thread_id / num_threads_per_subtask);\n    let offset = num_buckets_per_subtask * multiplier;\n\n    var idx = offset;\n    if (thread_id % num_threads_per_subtask != 0u) {\n        idx = (num_threads_per_subtask - (thread_id % num_threads_per_subtask)) * \n              buckets_per_thread + offset;\n    }\n\n    var m = load_bucket_sum(idx);\n    var g = m;\n\n    for (var i = 0u; i < buckets_per_thread - 1u; i ++) {\n        let idx = (num_threads_per_subtask - (thread_id % num_threads_per_subtask)) * \n                  buckets_per_thread - 1u - i;\n        let bi = offset + idx;\n        let b = load_bucket_sum(bi);\n        m = add_points(m, b);\n        g = add_points(g, m);\n    }\n\n    bucket_sum_x[idx] = m.x;\n    bucket_sum_y[idx] = m.y;\n    bucket_sum_z[idx] = m.z;\n\n    let t = (subtask_idx / num_subtasks_per_bpr) * \n            (num_threads_per_subtask * num_subtasks_per_bpr) +\n            thread_id;\n    g_points_x[t] = g.x;\n    g_points_y[t] = g.y;\n    g_points_z[t] = g.z;\n\n    {{{ recompile }}}\n}\n\n@compute\n@workgroup_size({{ workgroup_size }})\nfn stage_2(@builtin(global_invocation_id) global_id: vec3<u32>) {    \n    let thread_id = global_id.x; \n    let num_threads_per_subtask = {{ workgroup_size }}u;\n\n    let subtask_idx = params[0]; // 0, 2, 4, 6, ...\n    let num_columns = params[1]; // 65536\n    let num_subtasks_per_bpr = params[2]; // Must be a power of 2\n\n    /// Number of buckets per subtask.\n    let num_buckets_per_subtask = num_columns / 2u; // 2 ** 15 = 32768\n\n    // e.g. if each iteration handles 2 subtasks and there are 32768 buckets\n    // per subtask, the number of buckets handled per BPR iteration is 65536\n    let num_buckets_per_bpr = num_buckets_per_subtask * num_subtasks_per_bpr;\n\n    /// Number of buckets to reduce per thread.\n    let buckets_per_thread = num_buckets_per_subtask / \n                             num_threads_per_subtask;\n\n    let multiplier = subtask_idx + (thread_id / num_threads_per_subtask);\n    let offset = num_buckets_per_subtask * multiplier;\n\n    var idx = offset;\n    if (thread_id % num_threads_per_subtask != 0u) {\n        idx = (num_threads_per_subtask - (thread_id % num_threads_per_subtask)) * \n              buckets_per_thread + offset;\n    }\n\n    var m = load_bucket_sum(idx);\n\n    let t = (subtask_idx / num_subtasks_per_bpr) * \n            (num_threads_per_subtask * num_subtasks_per_bpr) +\n            thread_id;\n    var g = Point(\n        g_points_x[t],\n        g_points_y[t],\n        g_points_z[t],\n    );\n\n    /// Perform scalar mul on m and add the result to g.\n    let s = buckets_per_thread * (num_threads_per_subtask - (thread_id % num_threads_per_subtask) - 1u);\n    g = add_points(g, double_and_add(m, s));\n\n    g_points_x[t] = g.x;\n    g_points_y[t] = g.y;\n    g_points_z[t] = g.z;\n\n    {{{ recompile }}}\n}\n";

// ../../vendor/td-kwj-webgpu-msm/src/submission/implementation/cuzk/utils.ts
import assert from "assert";

// ../../vendor/td-kwj-webgpu-msm/node_modules/bigint-crypto-utils/dist/index.node.esm.js
function t(n) {
  return n >= 0 ? n : -n;
}
function e(n) {
  if ("number" == typeof n && (n = BigInt(n)), 1n === n) return 1;
  let t2 = 1;
  do {
    t2++;
  } while ((n >>= 1n) > 1n);
  return t2;
}
function r(n, t2) {
  if ("number" == typeof n && (n = BigInt(n)), "number" == typeof t2 && (t2 = BigInt(t2)), n <= 0n || t2 <= 0n) throw new RangeError("a and b MUST be > 0");
  let e2 = 0n, r2 = 1n, o2 = 1n, i2 = 0n;
  for (; 0n !== n; ) {
    const u2 = t2 / n, s = t2 % n, a = e2 - o2 * u2, c = r2 - i2 * u2;
    t2 = n, n = s, e2 = o2, r2 = i2, o2 = a, i2 = c;
  }
  return { g: t2, x: e2, y: r2 };
}
function o(n, t2) {
  if ("number" == typeof n && (n = BigInt(n)), "number" == typeof t2 && (t2 = BigInt(t2)), t2 <= 0n) throw new RangeError("n must be > 0");
  const e2 = n % t2;
  return e2 < 0n ? e2 + t2 : e2;
}
function i(n, t2) {
  const e2 = r(o(n, t2), t2);
  if (1n !== e2.g) throw new RangeError(`${n.toString()} does not have inverse modulo ${t2.toString()}`);
  return o(e2.x, t2);
}
function u(n, t2, e2) {
  if (n.length !== t2.length) throw new RangeError("The remainders and modulos arrays should have the same length");
  const r2 = e2 ?? t2.reduce((n2, t3) => n2 * t3, 1n);
  return t2.reduce((t3, e3, u2) => {
    const s = r2 / e3;
    return o(t3 + s * i(s, e3) % r2 * n[u2] % r2, r2);
  }, 0n);
}
function h(n) {
  return n.map((n2) => n2[0] ** (n2[1] - 1n) * (n2[0] - 1n)).reduce((n2, t2) => t2 * n2, 1n);
}
function d(n, e2, r2, s) {
  if ("number" == typeof n && (n = BigInt(n)), "number" == typeof e2 && (e2 = BigInt(e2)), "number" == typeof r2 && (r2 = BigInt(r2)), r2 <= 0n) throw new RangeError("n must be > 0");
  if (1n === r2) return 0n;
  if (n = o(n, r2), e2 < 0n) return i(d(n, t(e2), r2, s), r2);
  if (void 0 !== s) return function(n2, t2, e3, r3) {
    const o2 = r3.map((n3) => n3[0] ** n3[1]), i2 = r3.map((n3) => h([n3])), s2 = i2.map((e4, r4) => d(n2, t2 % e4, o2[r4]));
    return u(s2, o2, e3);
  }(n, e2, r2, function(n2) {
    const t2 = {};
    return n2.forEach((n3) => {
      if ("bigint" == typeof n3 || "number" == typeof n3) {
        const e3 = String(n3);
        void 0 === t2[e3] ? t2[e3] = { p: BigInt(n3), k: 1n } : t2[e3].k += 1n;
      } else {
        const e3 = String(n3[0]);
        void 0 === t2[e3] ? t2[e3] = { p: BigInt(n3[0]), k: BigInt(n3[1]) } : t2[e3].k += BigInt(n3[1]);
      }
    }), Object.values(t2).map((n3) => [n3.p, n3.k]);
  }(s));
  let a = 1n;
  for (; e2 > 0; ) e2 % 2n === 1n && (a = a * n % r2), e2 /= 2n, n = n ** 2n % r2;
  return a;
}
function l(n) {
  let t2 = 0n;
  for (const e2 of n.values()) {
    t2 = (t2 << 8n) + BigInt(e2);
  }
  return t2;
}
var b = await import("crypto");
function w(n, t2 = false) {
  if (n < 1) throw new RangeError("byteLength MUST be > 0");
  {
    const e2 = b.randomBytes(n);
    return t2 && (e2[0] = 128 | e2[0]), e2;
  }
}
function B(n, t2 = false) {
  if (n < 1) throw new RangeError("bitLength MUST be > 0");
  const e2 = w(Math.ceil(n / 8), false), r2 = n % 8;
  if (0 !== r2 && (e2[0] = e2[0] & 2 ** r2 - 1), t2) {
    const n2 = 0 !== r2 ? 2 ** (r2 - 1) : 128;
    e2[0] = e2[0] | n2;
  }
  return e2;
}
function I(n, t2 = 1n) {
  if (n <= t2) throw new RangeError("Arguments MUST be: max > min");
  const r2 = n - t2, o2 = e(r2);
  let i2;
  do {
    i2 = l(B(o2));
  } while (i2 > r2);
  return i2 + t2;
}
var _ = false;
try {
  await import("worker_threads"), _ = true;
} catch (o2) {
  console.log("[bigint-crypto-utils] WARNING:\nThis node version doesn't support worker_threads. You should enable them in order to greatly speedup the generation of big prime numbers.\n  \xB7 With Node >=11 it is enabled by default (consider upgrading).\n  \xB7 With Node 10, starting with 10.5.0, you can enable worker_threads at runtime executing node --experimental-worker ");
}
function M(n, t2) {
  if (2n === n) return true;
  if (0n === (1n & n) || 1n === n) return false;
  const e2 = [3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n, 41n, 43n, 47n, 53n, 59n, 61n, 67n, 71n, 73n, 79n, 83n, 89n, 97n, 101n, 103n, 107n, 109n, 113n, 127n, 131n, 137n, 139n, 149n, 151n, 157n, 163n, 167n, 173n, 179n, 181n, 191n, 193n, 197n, 199n, 211n, 223n, 227n, 229n, 233n, 239n, 241n, 251n, 257n, 263n, 269n, 271n, 277n, 281n, 283n, 293n, 307n, 311n, 313n, 317n, 331n, 337n, 347n, 349n, 353n, 359n, 367n, 373n, 379n, 383n, 389n, 397n, 401n, 409n, 419n, 421n, 431n, 433n, 439n, 443n, 449n, 457n, 461n, 463n, 467n, 479n, 487n, 491n, 499n, 503n, 509n, 521n, 523n, 541n, 547n, 557n, 563n, 569n, 571n, 577n, 587n, 593n, 599n, 601n, 607n, 613n, 617n, 619n, 631n, 641n, 643n, 647n, 653n, 659n, 661n, 673n, 677n, 683n, 691n, 701n, 709n, 719n, 727n, 733n, 739n, 743n, 751n, 757n, 761n, 769n, 773n, 787n, 797n, 809n, 811n, 821n, 823n, 827n, 829n, 839n, 853n, 857n, 859n, 863n, 877n, 881n, 883n, 887n, 907n, 911n, 919n, 929n, 937n, 941n, 947n, 953n, 967n, 971n, 977n, 983n, 991n, 997n, 1009n, 1013n, 1019n, 1021n, 1031n, 1033n, 1039n, 1049n, 1051n, 1061n, 1063n, 1069n, 1087n, 1091n, 1093n, 1097n, 1103n, 1109n, 1117n, 1123n, 1129n, 1151n, 1153n, 1163n, 1171n, 1181n, 1187n, 1193n, 1201n, 1213n, 1217n, 1223n, 1229n, 1231n, 1237n, 1249n, 1259n, 1277n, 1279n, 1283n, 1289n, 1291n, 1297n, 1301n, 1303n, 1307n, 1319n, 1321n, 1327n, 1361n, 1367n, 1373n, 1381n, 1399n, 1409n, 1423n, 1427n, 1429n, 1433n, 1439n, 1447n, 1451n, 1453n, 1459n, 1471n, 1481n, 1483n, 1487n, 1489n, 1493n, 1499n, 1511n, 1523n, 1531n, 1543n, 1549n, 1553n, 1559n, 1567n, 1571n, 1579n, 1583n, 1597n];
  for (let t3 = 0; t3 < e2.length && e2[t3] <= n; t3++) {
    const r3 = e2[t3];
    if (n === r3) return true;
    if (n % r3 === 0n) return false;
  }
  let r2 = 0n;
  const o2 = n - 1n;
  let i2 = o2;
  for (; i2 % 2n === 0n; ) i2 /= 2n, ++r2;
  const u2 = o2 / 2n ** r2;
  do {
    let t3 = d(I(o2, 2n), u2, n);
    if (1n === t3 || t3 === o2) continue;
    let e3 = 1;
    for (; e3 < r2 && (t3 = d(t3, 2n, n), t3 !== o2); ) {
      if (1n === t3) return false;
      e3++;
    }
    if (t3 !== o2) return false;
  } while (0 != --t2);
  return true;
}
if (_) try {
  E = await import("worker_threads");
  if (!E.isMainThread && null !== E.parentPort) {
    const n = E.parentPort;
    n.on("message", function(t2) {
      if (void 0 !== t2?._bcu?.iterations && void 0 !== t2?._bcu?.rnd) {
        const e2 = { _bcu: { isPrime: M(t2._bcu.rnd, t2._bcu.iterations), value: t2._bcu.rnd, id: t2._bcu.id } };
        n.postMessage(e2);
      }
    });
  }
} catch (n) {
}
var E;
var R = await import("os");
try {
  k = await import("worker_threads");
} catch {
}
var k;

// ../../vendor/td-kwj-webgpu-msm/src/submission/implementation/cuzk/utils.ts
var import_bigint_buffer = __toESM(require_node(), 1);
var decompose_scalars_signed = (scalars, num_words2, word_size2) => {
  const l2 = 2 ** word_size2;
  const shift = 2 ** (word_size2 - 1);
  const as_limbs = [];
  for (const scalar of scalars) {
    const limbs = to_words_le(scalar, num_words2, word_size2);
    const signed_slices = Array(limbs.length).fill(0);
    let carry = 0;
    for (let i2 = 0; i2 < limbs.length; i2++) {
      signed_slices[i2] = limbs[i2] + carry;
      if (signed_slices[i2] >= l2 / 2) {
        signed_slices[i2] = (l2 - signed_slices[i2]) * -1;
        if (signed_slices[i2] === -0) {
          signed_slices[i2] = 0;
        }
        carry = 1;
      } else {
        carry = 0;
      }
    }
    if (carry === 1) {
      console.error(scalar);
      throw new Error("final carry is 1");
    }
    as_limbs.push(Array.from(signed_slices).map((x) => x + shift));
  }
  const result = [];
  for (let i2 = 0; i2 < num_words2; i2++) {
    const t2 = as_limbs.map((limbs) => limbs[i2]);
    result.push(t2);
  }
  return result;
};
var u8s_to_bigints = (u8s, num_words2, word_size2) => {
  const num_u8s_per_scalar = num_words2 * 4;
  const result = [];
  for (let i2 = 0; i2 < u8s.length / num_u8s_per_scalar; i2++) {
    const p2 = i2 * num_u8s_per_scalar;
    const s = u8s.slice(p2, p2 + num_u8s_per_scalar);
    result.push(u8s_to_bigint(s, num_words2, word_size2));
  }
  return result;
};
var u8s_to_bigints_without_assertion = (u8s, num_words2, word_size2) => {
  const num_u8s_per_scalar = num_words2 * 4;
  const result = [];
  for (let i2 = 0; i2 < u8s.length / num_u8s_per_scalar; i2++) {
    const p2 = i2 * num_u8s_per_scalar;
    const s = u8s.slice(p2, p2 + num_u8s_per_scalar);
    result.push(u8s_to_bigint_without_assertion(s, num_words2, word_size2));
  }
  return result;
};
var u8s_to_bigint = (u8s, num_words2, word_size2) => {
  const a = new Uint16Array(u8s.buffer);
  const limbs = [];
  for (let i2 = 0; i2 < a.length; i2 += 2) {
    limbs.push(a[i2]);
  }
  return from_words_le(new Uint16Array(limbs), num_words2, word_size2);
};
var u8s_to_bigint_without_assertion = (u8s, num_words2, word_size2) => {
  const a = new Uint16Array(u8s.buffer);
  const limbs = [];
  for (let i2 = 0; i2 < a.length; i2 += 2) {
    limbs.push(a[i2]);
  }
  return from_words_le_without_assertion(new Uint16Array(limbs), num_words2, word_size2);
};
var numbers_to_u8s_for_gpu = (vals) => {
  const max = 2 ** 32;
  for (const val of vals) {
    assert(val < max);
  }
  const b2 = new Uint32Array(vals);
  return new Uint8Array(b2.buffer);
};
var u8s_to_numbers = (u8s) => {
  const result = [];
  assert(u8s.length % 4 === 0);
  for (let i2 = 0; i2 < u8s.length / 4; i2++) {
    const n0 = u8s[i2 * 4];
    const n1 = u8s[i2 * 4 + 1];
    result.push(n1 * 256 + n0);
  }
  return result;
};
var u8s_to_numbers_32 = (u8s) => {
  const result = [];
  assert(u8s.length % 4 === 0);
  for (let i2 = 0; i2 < u8s.length / 4; i2++) {
    const n0 = u8s[i2 * 4];
    const n1 = u8s[i2 * 4 + 1];
    const n2 = u8s[i2 * 4 + 2];
    const n3 = u8s[i2 * 4 + 3];
    result.push(n3 * 16777216 + n2 * 65536 + n1 * 256 + n0);
  }
  return result;
};
var gen_wgsl_limbs_code = (val, var_name, num_words2, word_size2) => {
  const limbs = to_words_le(val, num_words2, word_size2);
  let r2 = "";
  for (let i2 = 0; i2 < limbs.length; i2++) {
    r2 += `    ${var_name}.limbs[${i2}] = ` + limbs[i2].toString() + "u;\n";
  }
  return r2;
};
var gen_p_limbs = (p2, num_words2, word_size2) => {
  return gen_wgsl_limbs_code(p2, "p", num_words2, word_size2);
};
var gen_r_limbs = (r2, num_words2, word_size2) => {
  return gen_wgsl_limbs_code(r2, "r", num_words2, word_size2);
};
var gen_mu_limbs = (p2, num_words2, word_size2) => {
  let x = BigInt(1);
  while (BigInt(2) ** x < p2) {
    x += BigInt(1);
  }
  const mu = BigInt(4) ** x / p2;
  return gen_wgsl_limbs_code(mu, "mu", num_words2, word_size2);
};
var to_words_le = (val, num_words2, word_size2) => {
  const words = new Uint16Array(num_words2);
  const mask = BigInt(2 ** word_size2 - 1);
  for (let i2 = 0; i2 < num_words2; i2++) {
    const idx = num_words2 - 1 - i2;
    const shift = BigInt(idx * word_size2);
    const w2 = val >> shift & mask;
    words[idx] = Number(w2);
  }
  return words;
};
var from_words_le = (words, num_words2, word_size2) => {
  assert(num_words2 == words.length);
  let val = BigInt(0);
  for (let i2 = 0; i2 < num_words2; i2++) {
    assert(words[i2] < 2 ** word_size2);
    assert(words[i2] >= 0);
    val += BigInt(2) ** BigInt((num_words2 - i2 - 1) * word_size2) * BigInt(words[num_words2 - 1 - i2]);
  }
  return val;
};
var from_words_le_without_assertion = (words, num_words2, word_size2) => {
  let val = BigInt(0);
  for (let i2 = 0; i2 < num_words2; i2++) {
    val += BigInt(2) ** BigInt((num_words2 - i2 - 1) * word_size2) * BigInt(words[num_words2 - 1 - i2]);
  }
  return val;
};
var calc_num_words = (word_size2, p_width) => {
  let num_words2 = Math.floor(p_width / word_size2);
  while (num_words2 * word_size2 <= p_width) {
    num_words2++;
  }
  if (p_width === 377 && word_size2 === 15) {
    num_words2 = 27;
  }
  return num_words2;
};
var compute_mont_radix = (num_words2, word_size2) => {
  return BigInt(2) ** BigInt(num_words2 * word_size2);
};
var compute_mont_constants = (p2, r2, word_size2) => {
  const egcdResult = r(r2, p2);
  let rinv2 = egcdResult.x;
  let pprime = egcdResult.y;
  if (rinv2 < BigInt(0)) {
    rinv2 = rinv2 % p2 + p2;
  }
  if (pprime < BigInt(0)) {
    pprime = pprime % r2 + r2;
  }
  let x = (r2 * rinv2 - p2 * pprime) % p2;
  if (x < BigInt(0)) {
    x += p2;
  }
  assert(x === BigInt(1));
  assert(r2 * rinv2 % p2 === BigInt(1));
  assert(p2 * pprime % r2 === BigInt(1));
  const neg_n_inv = r2 - pprime;
  const n0 = Number(neg_n_inv % BigInt(2) ** BigInt(word_size2));
  return { rinv: rinv2, n0 };
};
var compute_misc_params = (p2, word_size2) => {
  assert(word_size2 > 0);
  const p_width = p2.toString(2).length;
  const max_int_width = 32;
  const num_words2 = calc_num_words(word_size2, p_width);
  const max_terms = num_words2 * 2;
  const rhs = 2 ** max_int_width;
  let k = 1;
  while (k * 2 ** (2 * word_size2) <= rhs) {
    k += 1;
  }
  const nsafe = Math.floor(k / 2);
  const r2 = compute_mont_radix(num_words2, word_size2);
  const { rinv: rinv2, n0 } = compute_mont_constants(p2, r2, word_size2);
  const z = num_words2 * word_size2 - p_width;
  const barrett_domb_m = BigInt(2 ** (2 * p_width + z)) / p2;
  return {
    word_size: word_size2,
    num_words: num_words2,
    max_terms,
    k,
    nsafe,
    n0: BigInt(n0),
    r: r2 % p2,
    rinv: rinv2,
    barrett_domb_m
  };
};

// ../../vendor/td-kwj-webgpu-msm/src/submission/implementation/cuzk/shader_manager.ts
var ShaderManager = class {
  p;
  word_size;
  chunk_size;
  input_size;
  num_words;
  index_shift;
  mask;
  two_pow_word_size;
  two_pow_chunk_size;
  n0;
  r;
  rinv;
  p_bitlength;
  slack;
  w_mask;
  p_limbs;
  r_limbs;
  mu_limbs;
  recompile = "";
  constructor(word_size2, chunk_size, input_size, force_recompile = false) {
    this.p = base_field_modulus[0 /* BLS12_377 */];
    const params2 = compute_misc_params(this.p, word_size2);
    this.word_size = word_size2;
    this.chunk_size = chunk_size;
    this.input_size = input_size;
    this.n0 = params2.n0;
    this.num_words = params2.num_words;
    this.r = params2.r;
    this.rinv = params2.rinv;
    this.mask = 2 ** word_size2 - 1;
    this.index_shift = 2 ** (chunk_size - 1);
    this.two_pow_word_size = 2 ** word_size2;
    this.two_pow_chunk_size = 2 ** chunk_size;
    this.p_limbs = gen_p_limbs(this.p, this.num_words, word_size2);
    this.r_limbs = gen_r_limbs(this.r, this.num_words, word_size2);
    this.mu_limbs = gen_mu_limbs(this.p, this.num_words, word_size2);
    this.p_bitlength = this.p.toString(2).length;
    this.slack = this.num_words * word_size2 - this.p_bitlength;
    this.w_mask = (1 << word_size2) - 1;
    if (force_recompile) {
      const rand = Math.round(Math.random() * 1e17) % 2 ** 32;
      this.recompile = `
                var recompile = ${rand}u;
                recompile += 1u;
            `.trim();
    }
  }
  gen_convert_points_and_decomp_scalars_shader(workgroup_size, num_y_workgroups, num_subtasks, num_columns) {
    const num_16_bit_words_per_coord = Math.ceil(
      this.num_words * this.word_size / 16
    );
    const shaderCode = mustache_default.render(
      convert_point_coords_and_decompose_scalars_template_default,
      {
        workgroup_size,
        num_y_workgroups,
        num_subtasks,
        num_columns,
        num_words: this.num_words,
        word_size: this.word_size,
        n0: this.n0,
        mask: this.mask,
        two_pow_word_size: this.two_pow_word_size,
        two_pow_chunk_size: this.two_pow_chunk_size,
        index_shift: this.index_shift,
        p_limbs: this.p_limbs,
        r_limbs: this.r_limbs,
        mu_limbs: this.mu_limbs,
        w_mask: this.w_mask,
        slack: this.slack,
        num_words_mul_two: this.num_words * 2,
        num_words_plus_one: this.num_words + 1,
        chunk_size: this.chunk_size,
        input_size: this.input_size,
        num_16_bit_words_per_coord,
        recompile: this.recompile
      },
      {
        structs: structs_template_default,
        bigint_funcs: bigint_template_default,
        field_funcs: field_template_default,
        barrett_funcs: barrett_template_default,
        montgomery_product_funcs: mont_pro_product_template_default,
        extract_word_from_bytes_le_funcs: extract_word_from_bytes_le_template_default
      }
    );
    return shaderCode;
  }
  gen_transpose_shader(workgroup_size) {
    const shaderCode = mustache_default.render(
      transpose_serial_default,
      {
        workgroup_size,
        recompile: this.recompile
      },
      {}
    );
    return shaderCode;
  }
  gen_smvp_shader(workgroup_size, num_csr_cols) {
    const shaderCode = mustache_default.render(
      smvp_bls12_377_template_default,
      {
        word_size: this.word_size,
        num_words: this.num_words,
        n0: this.n0,
        p_limbs: this.p_limbs,
        r_limbs: this.r_limbs,
        mask: this.mask,
        two_pow_word_size: this.two_pow_word_size,
        index_shift: this.index_shift,
        workgroup_size,
        num_columns: num_csr_cols,
        half_num_columns: num_csr_cols / 2,
        recompile: this.recompile
      },
      {
        structs: structs_template_default,
        bigint_funcs: bigint_template_default,
        montgomery_product_funcs: mont_pro_product_template_default,
        field_funcs: field_template_default,
        ec_funcs: ec_bls12_377_template_default
      }
    );
    return shaderCode;
  }
  gen_bpr_shader(workgroup_size) {
    const shaderCode = mustache_default.render(
      bpr_template_default,
      {
        word_size: this.word_size,
        num_words: this.num_words,
        n0: this.n0,
        p_limbs: this.p_limbs,
        r_limbs: this.r_limbs,
        mask: this.mask,
        two_pow_word_size: this.two_pow_word_size,
        index_shift: this.index_shift,
        workgroup_size,
        recompile: this.recompile
      },
      {
        structs: structs_template_default,
        bigint_funcs: bigint_template_default,
        montgomery_product_funcs: mont_pro_product_template_default,
        field_funcs: field_template_default,
        ec_funcs: ec_bls12_377_template_default
      }
    );
    return shaderCode;
  }
};

// ../../vendor/td-kwj-webgpu-msm/src/submission/implementation/cuzk/gpu.ts
var get_device = async () => {
  const gpuErrMsg = "Please use a browser that has WebGPU enabled.";
  const adapter = await navigator.gpu.requestAdapter({
    powerPreference: "high-performance"
  });
  if (!adapter) {
    console.log(gpuErrMsg);
    throw Error("Couldn't request WebGPU adapter.");
  }
  const device = await adapter.requestDevice();
  return device;
};
var read_write_buffer_usage = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST;
var create_and_write_sb = (device, buffer) => {
  const sb = device.createBuffer({
    size: buffer.length,
    usage: read_write_buffer_usage
  });
  device.queue.writeBuffer(sb, 0, buffer);
  return sb;
};
var create_and_write_ub = (device, buffer) => {
  const ub = device.createBuffer({
    size: buffer.length,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
  });
  device.queue.writeBuffer(ub, 0, buffer);
  return ub;
};
var create_sb = (device, size) => {
  return device.createBuffer({
    size,
    usage: read_write_buffer_usage
  });
};
var read_from_gpu = async (device, commandEncoder, storage_buffers, custom_size = 0, source_offset = 0, dest_offset = 0) => {
  const staging_buffers = [];
  for (const storage_buffer of storage_buffers) {
    const size = custom_size === 0 ? storage_buffer.size : custom_size;
    const staging_buffer = device.createBuffer({
      size,
      usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST
    });
    commandEncoder.copyBufferToBuffer(
      storage_buffer,
      source_offset,
      staging_buffer,
      dest_offset,
      size
    );
    staging_buffers.push(staging_buffer);
  }
  device.queue.submit([commandEncoder.finish()]);
  const data = [];
  for (let i2 = 0; i2 < staging_buffers.length; i2++) {
    await staging_buffers[i2].mapAsync(
      GPUMapMode.READ,
      0,
      staging_buffers[i2].size
    );
    const result_data = staging_buffers[i2].getMappedRange(0, staging_buffers[i2].size).slice(0);
    staging_buffers[i2].unmap();
    data.push(new Uint8Array(result_data));
  }
  return data;
};
var create_bind_group_layout = (device, types) => {
  const entries = [];
  for (let i2 = 0; i2 < types.length; i2++) {
    entries.push({
      binding: i2,
      visibility: GPUShaderStage.COMPUTE,
      buffer: { type: types[i2] }
    });
  }
  return device.createBindGroupLayout({ entries });
};
var create_bind_group = (device, layout, buffers) => {
  const entries = [];
  for (let i2 = 0; i2 < buffers.length; i2++) {
    entries.push({
      binding: i2,
      resource: { buffer: buffers[i2] }
    });
  }
  return device.createBindGroup({ layout, entries });
};
var create_compute_pipeline = async (device, bindGroupLayouts, code, entryPoint) => {
  const m = device.createShaderModule({ code });
  return device.createComputePipelineAsync({
    layout: device.createPipelineLayout({ bindGroupLayouts }),
    compute: { module: m, entryPoint }
  });
};
var execute_pipeline = async (commandEncoder, computePipeline, bindGroup, num_x_workgroups, num_y_workgroups = 1, num_z_workgroups = 1) => {
  const passEncoder = commandEncoder.beginComputePass();
  passEncoder.setPipeline(computePipeline);
  passEncoder.setBindGroup(0, bindGroup);
  passEncoder.dispatchWorkgroups(
    num_x_workgroups,
    num_y_workgroups,
    num_z_workgroups
  );
  passEncoder.end();
};

// ../../vendor/td-kwj-webgpu-msm/src/submission/implementation/cuzk/transpose.ts
var calc_start_end = (m, n, i2) => {
  if (i2 < m) {
    return [i2 * n, i2 * n + n];
  } else {
    return [m * n, m * n];
  }
};
var cpu_transpose = (all_csr_col_idx, n, m, num_subtasks, input_size) => {
  const all_csc_col_ptr = Array(num_subtasks * (n + 1)).fill(0);
  const all_csc_row_idx = Array(num_subtasks * input_size).fill(0);
  const all_csc_vals = Array(num_subtasks * input_size).fill(0);
  const all_curr = Array(num_subtasks * n).fill(0);
  for (let subtask_idx = 0; subtask_idx < num_subtasks; subtask_idx++) {
    const ccp_offset = subtask_idx * (n + 1);
    const cci_offset = subtask_idx * input_size;
    const curr_offset = subtask_idx * n;
    for (let i2 = 0; i2 < m; i2++) {
      const [start, end] = calc_start_end(m, n, i2);
      for (let j = start; j < end; j++) {
        all_csc_col_ptr[ccp_offset + all_csr_col_idx[cci_offset + j] + 1]++;
      }
    }
    for (let i2 = 1; i2 < n + 1; i2++) {
      all_csc_col_ptr[ccp_offset + i2] += all_csc_col_ptr[ccp_offset + i2 - 1];
    }
    let val = 0;
    for (let i2 = 0; i2 < m; i2++) {
      const [start, end] = calc_start_end(m, n, i2);
      for (let j = start; j < end; j++) {
        const loc = all_csc_col_ptr[ccp_offset + all_csr_col_idx[cci_offset + j]] + all_curr[curr_offset + all_csr_col_idx[cci_offset + j]]++;
        all_csc_row_idx[subtask_idx * input_size + loc] = i2;
        all_csc_vals[cci_offset + loc] = val;
        val++;
      }
    }
  }
  return { all_csc_col_ptr, all_csc_row_idx, all_csc_vals };
};

// ../../vendor/td-kwj-webgpu-msm/src/submission/implementation/cuzk/smvp.ts
var cpu_smvp_signed = (subtask_idx, input_size, num_columns, chunk_size, all_csc_col_ptr, all_csc_val_idxs, points) => {
  const l2 = 2 ** chunk_size;
  const h2 = l2 / 2;
  const zero = ZERO;
  const buckets = [];
  for (let i2 = 0; i2 < num_columns / 2; i2++) {
    buckets.push(zero);
  }
  const rp_offset = subtask_idx * (num_columns + 1);
  for (let thread_id = 0; thread_id < num_columns / 2; thread_id++) {
    for (let j = 0; j < 2; j++) {
      let row_idx = thread_id + num_columns / 2;
      if (j === 1) {
        row_idx = num_columns / 2 - thread_id;
      }
      if (thread_id === 0 && j === 0) {
        row_idx = 0;
      }
      const row_begin = all_csc_col_ptr[rp_offset + row_idx];
      const row_end = all_csc_col_ptr[rp_offset + row_idx + 1];
      let sum = zero;
      for (let k = row_begin; k < row_end; k++) {
        sum = sum.add(points[all_csc_val_idxs[subtask_idx * input_size + k]]);
      }
      let bucket_idx;
      if (h2 > row_idx) {
        bucket_idx = h2 - row_idx;
        negate(sum);
      } else {
        bucket_idx = row_idx - h2;
      }
      if (bucket_idx > 0) {
        buckets[thread_id] = buckets[thread_id].add(sum);
      } else {
        buckets[thread_id] = buckets[thread_id].add(zero);
      }
    }
  }
  return buckets;
};

// ../../vendor/td-kwj-webgpu-msm/src/submission/implementation/cuzk/bpr.ts
var parallel_bucket_reduction_1 = (buckets, num_threads = 4) => {
  const buckets_per_thread = buckets.length / num_threads;
  const g_points = [];
  const m_points = [];
  for (let thread_id = 0; thread_id < num_threads; thread_id++) {
    const idx = thread_id === 0 ? 0 : (num_threads - thread_id) * buckets_per_thread;
    let m = buckets[idx];
    let g = m;
    for (let i2 = 0; i2 < buckets_per_thread - 1; i2++) {
      const idx2 = (num_threads - thread_id) * buckets_per_thread - 1 - i2;
      const b2 = buckets[idx2];
      m = m.add(b2);
      g = g.add(m);
    }
    g_points.push(g);
    m_points.push(m);
  }
  return { g_points, m_points };
};
var parallel_bucket_reduction_2 = (g_points, m_points, num_buckets, num_threads = 4) => {
  const buckets_per_thread = num_buckets / num_threads;
  const result = [];
  for (let thread_id = 0; thread_id < num_threads; thread_id++) {
    let g = g_points[thread_id];
    const m = m_points[thread_id];
    const s = buckets_per_thread * (num_threads - thread_id - 1);
    if (s > 0) {
      g = g.add(scalarMult(m, BigInt(s)));
    }
    result.push(g);
  }
  return result;
};

// ../../vendor/td-kwj-webgpu-msm/src/submission/submission.ts
var p = base_field_modulus[0 /* BLS12_377 */];
var word_size = 13;
var params = compute_misc_params(p, word_size);
var num_words = params.num_words;
var rinv = params.rinv;
var compute_msm = async (baseAffinePoints, scalars, log_result = true, force_recompile = false) => {
  const input_size = scalars.length / 32;
  if (input_size === 0) {
    return { x: BigInt(0), y: BigInt(1) };
  }
  const chunk_size = input_size >= 65536 ? 16 : 4;
  const shaderManager = new ShaderManager(
    word_size,
    chunk_size,
    input_size,
    force_recompile
  );
  const num_columns = 2 ** chunk_size;
  const num_rows = Math.ceil(input_size / num_columns);
  const num_chunks_per_scalar = Math.ceil(256 / chunk_size);
  const num_subtasks = num_chunks_per_scalar;
  const device = await get_device();
  const commandEncoder = device.createCommandEncoder();
  const workgroup = await calculate_workgoups(input_size);
  const c_shader = shaderManager.gen_convert_points_and_decomp_scalars_shader(
    workgroup.c_workgroup_size,
    workgroup.c_num_y_workgroups,
    num_subtasks,
    num_columns
  );
  const { point_x_sb, point_y_sb, scalar_chunks_sb } = await convert_point_coords_and_decompose_shaders(
    c_shader,
    workgroup.c_num_x_workgroups,
    workgroup.c_num_y_workgroups,
    device,
    commandEncoder,
    baseAffinePoints,
    num_words,
    word_size,
    scalars,
    num_subtasks,
    chunk_size
  );
  const bucket_sum_coord_bytelength = num_columns / 2 * num_words * 4 * num_subtasks;
  const bucket_sum_x_sb = create_sb(device, bucket_sum_coord_bytelength);
  const bucket_sum_y_sb = create_sb(device, bucket_sum_coord_bytelength);
  const bucket_sum_z_sb = create_sb(device, bucket_sum_coord_bytelength);
  const transpose_shader = shaderManager.gen_transpose_shader(num_subtasks);
  const { all_csc_col_ptr_sb, all_csc_val_idxs_sb } = await transpose_gpu(
    transpose_shader,
    device,
    commandEncoder,
    input_size,
    num_columns,
    num_rows,
    num_subtasks,
    scalar_chunks_sb
  );
  const half_num_columns = num_columns / 2;
  let s_workgroup_size = 256;
  let s_num_x_workgroups = 64;
  let s_num_y_workgroups = half_num_columns / s_workgroup_size / s_num_x_workgroups;
  let s_num_z_workgroups = num_subtasks;
  if (half_num_columns < 32768) {
    s_workgroup_size = 32;
    s_num_x_workgroups = 1;
    s_num_y_workgroups = Math.ceil(
      half_num_columns / s_workgroup_size / s_num_x_workgroups
    );
  }
  if (num_columns < 256) {
    s_workgroup_size = 1;
    s_num_x_workgroups = half_num_columns;
    s_num_y_workgroups = 1;
    s_num_z_workgroups = 1;
  }
  const num_subtask_chunk_size = 4;
  const smvp_shader = shaderManager.gen_smvp_shader(
    s_workgroup_size,
    num_columns
  );
  for (let offset = 0; offset < num_subtasks; offset += num_subtask_chunk_size) {
    await smvp_gpu(
      smvp_shader,
      s_num_x_workgroups / (num_subtasks / num_subtask_chunk_size),
      s_num_y_workgroups,
      s_num_z_workgroups,
      offset,
      device,
      commandEncoder,
      num_subtasks,
      num_columns,
      input_size,
      chunk_size,
      all_csc_col_ptr_sb,
      point_x_sb,
      point_y_sb,
      all_csc_val_idxs_sb,
      bucket_sum_x_sb,
      bucket_sum_y_sb,
      bucket_sum_z_sb
    );
  }
  const num_subtasks_per_bpr_1 = 16;
  const b_num_x_workgroups = num_subtasks_per_bpr_1;
  const b_workgroup_size = 256;
  const g_points_coord_bytelength = num_subtasks * b_workgroup_size * num_words * 4;
  const g_points_x_sb = create_sb(device, g_points_coord_bytelength);
  const g_points_y_sb = create_sb(device, g_points_coord_bytelength);
  const g_points_z_sb = create_sb(device, g_points_coord_bytelength);
  const bpr_shader = shaderManager.gen_bpr_shader(b_workgroup_size);
  for (let subtask_idx = 0; subtask_idx < num_subtasks; subtask_idx += num_subtasks_per_bpr_1) {
    await bpr_1(
      bpr_shader,
      subtask_idx,
      b_num_x_workgroups,
      b_workgroup_size,
      num_columns,
      device,
      commandEncoder,
      bucket_sum_x_sb,
      bucket_sum_y_sb,
      bucket_sum_z_sb,
      g_points_x_sb,
      g_points_y_sb,
      g_points_z_sb
    );
  }
  const num_subtasks_per_bpr_2 = 16;
  const b_2_num_x_workgroups = num_subtasks_per_bpr_2;
  for (let subtask_idx = 0; subtask_idx < num_subtasks; subtask_idx += num_subtasks_per_bpr_2) {
    await bpr_2(
      bpr_shader,
      subtask_idx,
      b_2_num_x_workgroups,
      b_workgroup_size,
      num_columns,
      device,
      commandEncoder,
      bucket_sum_x_sb,
      bucket_sum_y_sb,
      bucket_sum_z_sb,
      g_points_x_sb,
      g_points_y_sb,
      g_points_z_sb
    );
  }
  const data = await read_from_gpu(device, commandEncoder, [
    g_points_x_sb,
    g_points_y_sb,
    g_points_z_sb
  ]);
  device.destroy();
  const g_points_x_mont_coords = u8s_to_bigints_without_assertion(data[0], num_words, word_size);
  const g_points_y_mont_coords = u8s_to_bigints_without_assertion(data[1], num_words, word_size);
  const g_points_z_mont_coords = u8s_to_bigints_without_assertion(data[2], num_words, word_size);
  const points = [];
  for (let i2 = 0; i2 < num_subtasks; i2++) {
    let point = ZERO;
    for (let j = 0; j < b_workgroup_size; j++) {
      const reduced_point = createAffinePoint(
        g_points_x_mont_coords[i2 * b_workgroup_size + j] * rinv % p,
        g_points_y_mont_coords[i2 * b_workgroup_size + j] * rinv % p,
        g_points_z_mont_coords[i2 * b_workgroup_size + j] * rinv % p
      );
      point = point.add(reduced_point);
    }
    points.push(point);
  }
  const m = BigInt(2) ** BigInt(chunk_size);
  let result = points[points.length - 1];
  for (let i2 = points.length - 2; i2 >= 0; i2--) {
    result = scalarMult(result, m);
    result = result.add(points[i2]);
  }
  const r2 = get_bigint_x_y(result.toAffine());
  if (log_result) {
    console.log(r2);
  }
  return r2;
};
var calculate_workgoups = async (input_size) => {
  let c_workgroup_size = 256;
  let c_num_x_workgroups = 1;
  let c_num_y_workgroups = input_size / c_workgroup_size / c_num_x_workgroups;
  if (input_size <= 256) {
    c_workgroup_size = input_size;
    c_num_x_workgroups = 1;
    c_num_y_workgroups = 1;
  } else if (input_size > 256 && input_size <= 32768) {
    c_workgroup_size = 64;
    c_num_x_workgroups = 4;
    c_num_y_workgroups = input_size / c_workgroup_size / c_num_x_workgroups;
  } else if (input_size > 32768 && input_size <= 65536) {
    c_workgroup_size = 256;
    c_num_x_workgroups = 8;
    c_num_y_workgroups = input_size / c_workgroup_size / c_num_x_workgroups;
  } else if (input_size > 65536 && input_size <= 131072) {
    c_workgroup_size = 256;
    c_num_x_workgroups = 8;
    c_num_y_workgroups = input_size / c_workgroup_size / c_num_x_workgroups;
  } else if (input_size > 131072 && input_size <= 262144) {
    c_workgroup_size = 256;
    c_num_x_workgroups = 32;
    c_num_y_workgroups = input_size / c_workgroup_size / c_num_x_workgroups;
  } else if (input_size > 262144 && input_size <= 524288) {
    c_workgroup_size = 256;
    c_num_x_workgroups = 32;
    c_num_y_workgroups = input_size / c_workgroup_size / c_num_x_workgroups;
  } else if (input_size > 524288 && input_size <= 1048576) {
    c_workgroup_size = 256;
    c_num_x_workgroups = 32;
    c_num_y_workgroups = input_size / c_workgroup_size / c_num_x_workgroups;
  }
  return { c_workgroup_size, c_num_x_workgroups, c_num_y_workgroups };
};
var convert_point_coords_and_decompose_shaders = async (shaderCode, num_x_workgroups, num_y_workgroups, device, commandEncoder, points_buffer, num_words2, word_size2, scalars_buffer, num_subtasks, chunk_size, debug = false) => {
  const r2 = params.r;
  assert2(num_subtasks * chunk_size === 256);
  const input_size = scalars_buffer.length / 32;
  const half_length = points_buffer.length / 2;
  const first_half_bytes = points_buffer.slice(0, half_length);
  const second_half_bytes = points_buffer.slice(half_length, points_buffer.length);
  const first_half_coords_sb = create_and_write_sb(device, first_half_bytes);
  const second_half_coords_sb = create_and_write_sb(device, second_half_bytes);
  const scalars_sb = create_and_write_sb(device, scalars_buffer);
  const point_x_sb = create_sb(device, input_size * num_words2 * 4);
  const point_y_sb = create_sb(device, input_size * num_words2 * 4);
  const scalar_chunks_sb = create_sb(device, input_size * num_subtasks * 4);
  const params_bytes = numbers_to_u8s_for_gpu([input_size]);
  const params_ub = create_and_write_ub(device, params_bytes);
  const bindGroupLayout = create_bind_group_layout(device, [
    "read-only-storage",
    "read-only-storage",
    "read-only-storage",
    "storage",
    "storage",
    "storage",
    "uniform"
  ]);
  const bindGroup = create_bind_group(device, bindGroupLayout, [
    first_half_coords_sb,
    second_half_coords_sb,
    scalars_sb,
    point_x_sb,
    point_y_sb,
    scalar_chunks_sb,
    params_ub
  ]);
  const computePipeline = await create_compute_pipeline(
    device,
    [bindGroupLayout],
    shaderCode,
    "main"
  );
  execute_pipeline(
    commandEncoder,
    computePipeline,
    bindGroup,
    num_x_workgroups,
    num_y_workgroups,
    1
  );
  if (debug) {
    const data = await read_from_gpu(device, commandEncoder, [
      point_x_sb,
      point_y_sb,
      scalar_chunks_sb
    ]);
    const computed_x_coords = u8s_to_bigints(data[0], num_words2, word_size2);
    const computed_y_coords = u8s_to_bigints(data[1], num_words2, word_size2);
    const x_coords = [];
    const y_coords = [];
    const all_coords = readBigIntsFromBufferLE(points_buffer, 384);
    for (let i2 = 0; i2 < input_size; i2++) {
      x_coords.push(all_coords[i2 * 2]);
      y_coords.push(all_coords[i2 * 2 + 1]);
    }
    for (let i2 = 0; i2 < input_size; i2++) {
      const expected_x = x_coords[i2] * r2 % p;
      const expected_y = y_coords[i2] * r2 % p;
      if (!(expected_x === computed_x_coords[i2] && expected_y === computed_y_coords[i2])) {
        throw Error(`point coord mismatch at ${i2}`);
      }
    }
    const computed_chunks = u8s_to_numbers(data[2]);
    const scalars = readBigIntsFromBufferLE(scalars_buffer);
    const expected = decompose_scalars_signed(
      scalars,
      num_subtasks,
      chunk_size
    );
    for (let j = 0; j < expected.length; j++) {
      let z = 0;
      for (let i2 = j * input_size; i2 < (j + 1) * input_size; i2++) {
        if (computed_chunks[i2] !== expected[j][z]) {
          throw Error(`scalar decomp mismatch at ${i2}`);
        }
        z++;
      }
    }
  }
  return { point_x_sb, point_y_sb, scalar_chunks_sb };
};
var transpose_gpu = async (shaderCode, device, commandEncoder, input_size, num_columns, num_rows, num_subtasks, scalar_chunks_sb, debug = false) => {
  const all_csc_col_ptr_sb = create_sb(
    device,
    num_subtasks * (num_columns + 1) * 4
  );
  const all_csc_val_idxs_sb = create_sb(device, scalar_chunks_sb.size);
  const all_curr_sb = create_sb(device, num_subtasks * num_columns * 4);
  const params_bytes = numbers_to_u8s_for_gpu([
    num_rows,
    num_columns,
    input_size
  ]);
  const params_ub = create_and_write_ub(device, params_bytes);
  const bindGroupLayout = create_bind_group_layout(device, [
    "read-only-storage",
    "storage",
    "storage",
    "storage",
    "uniform"
  ]);
  const bindGroup = create_bind_group(device, bindGroupLayout, [
    scalar_chunks_sb,
    all_csc_col_ptr_sb,
    all_csc_val_idxs_sb,
    all_curr_sb,
    params_ub
  ]);
  const num_x_workgroups = 1;
  const num_y_workgroups = 1;
  const computePipeline = await create_compute_pipeline(
    device,
    [bindGroupLayout],
    shaderCode,
    "main"
  );
  execute_pipeline(
    commandEncoder,
    computePipeline,
    bindGroup,
    num_x_workgroups,
    num_y_workgroups,
    1
  );
  if (debug) {
    const data = await read_from_gpu(device, commandEncoder, [
      all_csc_col_ptr_sb,
      all_csc_val_idxs_sb,
      scalar_chunks_sb
    ]);
    const all_csc_col_ptr_result = u8s_to_numbers_32(data[0]);
    const all_csc_val_idxs_result = u8s_to_numbers_32(data[1]);
    const new_scalar_chunks = u8s_to_numbers_32(data[2]);
    const expected = cpu_transpose(
      new_scalar_chunks,
      num_columns,
      num_rows,
      num_subtasks,
      input_size
    );
    assert2(
      expected.all_csc_col_ptr.toString() === all_csc_col_ptr_result.toString(),
      "all_csc_col_ptr mismatch"
    );
    assert2(
      expected.all_csc_vals.toString() === all_csc_val_idxs_result.toString(),
      "all_csc_vals mismatch"
    );
  }
  return {
    all_csc_col_ptr_sb,
    all_csc_val_idxs_sb
  };
};
var smvp_gpu = async (shaderCode, num_x_workgroups, num_y_workgroups, num_z_workgroups, offset, device, commandEncoder, num_subtasks, num_csr_cols, input_size, chunk_size, all_csc_col_ptr_sb, point_x_sb, point_y_sb, all_csc_val_idxs_sb, bucket_sum_x_sb, bucket_sum_y_sb, bucket_sum_z_sb, debug = false) => {
  const num_words2 = params.num_words;
  const word_size2 = params.word_size;
  const rinv2 = params.rinv;
  const params_bytes = numbers_to_u8s_for_gpu([
    input_size,
    num_y_workgroups,
    num_z_workgroups,
    offset
  ]);
  const params_ub = create_and_write_ub(device, params_bytes);
  const bindGroupLayout = create_bind_group_layout(device, [
    "read-only-storage",
    "read-only-storage",
    "read-only-storage",
    "read-only-storage",
    "storage",
    "storage",
    "storage",
    "uniform"
  ]);
  const bindGroup = create_bind_group(device, bindGroupLayout, [
    all_csc_col_ptr_sb,
    all_csc_val_idxs_sb,
    point_x_sb,
    point_y_sb,
    bucket_sum_x_sb,
    bucket_sum_y_sb,
    bucket_sum_z_sb,
    params_ub
  ]);
  const computePipeline = await create_compute_pipeline(
    device,
    [bindGroupLayout],
    shaderCode,
    "main"
  );
  execute_pipeline(
    commandEncoder,
    computePipeline,
    bindGroup,
    num_x_workgroups,
    num_y_workgroups,
    num_z_workgroups
  );
  if (debug) {
    const data = await read_from_gpu(device, commandEncoder, [
      all_csc_col_ptr_sb,
      all_csc_val_idxs_sb,
      point_x_sb,
      point_y_sb,
      bucket_sum_x_sb,
      bucket_sum_y_sb,
      bucket_sum_z_sb
    ]);
    const all_csc_col_ptr_sb_result = u8s_to_numbers_32(data[0]);
    const all_csc_val_idxs_result = u8s_to_numbers_32(data[1]);
    const point_x_sb_result = u8s_to_bigints(data[2], num_words2, word_size2);
    const point_y_sb_result = u8s_to_bigints(data[3], num_words2, word_size2);
    const bucket_sum_x_sb_result = u8s_to_bigints(
      data[4],
      num_words2,
      word_size2
    );
    const bucket_sum_y_sb_result = u8s_to_bigints(
      data[5],
      num_words2,
      word_size2
    );
    const bucket_sum_z_sb_result = u8s_to_bigints(
      data[6],
      num_words2,
      word_size2
    );
    for (let subtask_idx = 0; subtask_idx < num_subtasks; subtask_idx++) {
      const output_points_gpu = [];
      for (let i2 = subtask_idx * (num_csr_cols / 2); i2 < subtask_idx * (num_csr_cols / 2) + num_csr_cols / 2; i2++) {
        const x = bucket_sum_x_sb_result[i2] * rinv2 % p;
        const y = bucket_sum_y_sb_result[i2] * rinv2 % p;
        const z = bucket_sum_z_sb_result[i2] * rinv2 % p;
        output_points_gpu.push(createAffinePoint(x, y, z));
      }
      const output_points_cpu_out_of_mont = [];
      for (let i2 = 0; i2 < input_size; i2++) {
        const x = point_x_sb_result[i2] * rinv2 % p;
        const y = point_y_sb_result[i2] * rinv2 % p;
        const pt = createAffinePoint(x, y, BigInt(1));
        output_points_cpu_out_of_mont.push(pt);
      }
      const output_points_cpu = cpu_smvp_signed(
        subtask_idx,
        input_size,
        num_csr_cols,
        chunk_size,
        all_csc_col_ptr_sb_result,
        all_csc_val_idxs_result,
        output_points_cpu_out_of_mont
      );
      for (let i2 = 0; i2 < output_points_gpu.length; i2++) {
        assert2(
          output_points_gpu[i2].equals(output_points_cpu[i2]),
          `failed at ${i2}`
        );
      }
    }
  }
  return {
    bucket_sum_x_sb,
    bucket_sum_y_sb,
    bucket_sum_z_sb
  };
};
var bpr_1 = async (shaderCode, subtask_idx, num_x_workgroups, workgroup_size, num_columns, device, commandEncoder, bucket_sum_x_sb, bucket_sum_y_sb, bucket_sum_z_sb, g_points_x_sb, g_points_y_sb, g_points_z_sb, debug = false) => {
  let original_bucket_sum_x_sb;
  let original_bucket_sum_y_sb;
  let original_bucket_sum_z_sb;
  if (debug) {
    original_bucket_sum_x_sb = create_sb(device, bucket_sum_x_sb.size);
    original_bucket_sum_y_sb = create_sb(device, bucket_sum_y_sb.size);
    original_bucket_sum_z_sb = create_sb(device, bucket_sum_z_sb.size);
    commandEncoder.copyBufferToBuffer(
      bucket_sum_x_sb,
      0,
      original_bucket_sum_x_sb,
      0,
      bucket_sum_x_sb.size
    );
    commandEncoder.copyBufferToBuffer(
      bucket_sum_y_sb,
      0,
      original_bucket_sum_y_sb,
      0,
      bucket_sum_y_sb.size
    );
    commandEncoder.copyBufferToBuffer(
      bucket_sum_z_sb,
      0,
      original_bucket_sum_z_sb,
      0,
      bucket_sum_z_sb.size
    );
  }
  const params_bytes = numbers_to_u8s_for_gpu([
    subtask_idx,
    num_columns,
    num_x_workgroups
  ]);
  const params_ub = create_and_write_ub(device, params_bytes);
  const bindGroupLayout = create_bind_group_layout(device, [
    "storage",
    "storage",
    "storage",
    "storage",
    "storage",
    "storage",
    "uniform"
  ]);
  const bindGroup = create_bind_group(device, bindGroupLayout, [
    bucket_sum_x_sb,
    bucket_sum_y_sb,
    bucket_sum_z_sb,
    g_points_x_sb,
    g_points_y_sb,
    g_points_z_sb,
    params_ub
  ]);
  const computePipeline = await create_compute_pipeline(
    device,
    [bindGroupLayout],
    shaderCode,
    "stage_1"
  );
  const num_threads = num_x_workgroups * workgroup_size;
  const num_y_workgroups = 1;
  const num_z_workgroups = 1;
  execute_pipeline(
    commandEncoder,
    computePipeline,
    bindGroup,
    num_x_workgroups,
    num_y_workgroups,
    num_z_workgroups
  );
  if (debug && original_bucket_sum_x_sb != void 0 && // prevent TS warnings
  original_bucket_sum_y_sb != void 0 && original_bucket_sum_z_sb != void 0) {
    const data = await read_from_gpu(device, commandEncoder, [
      bucket_sum_x_sb,
      bucket_sum_y_sb,
      bucket_sum_z_sb,
      g_points_x_sb,
      g_points_y_sb,
      g_points_z_sb,
      original_bucket_sum_x_sb,
      original_bucket_sum_y_sb,
      original_bucket_sum_z_sb
    ]);
    const n = num_columns / 2;
    const start = subtask_idx * n * num_words * 4;
    const end = (subtask_idx * n + n) * num_words * 4;
    const m_points_x_mont_coords = u8s_to_bigints(
      data[0].slice(start, end),
      num_words,
      word_size
    );
    const m_points_y_mont_coords = u8s_to_bigints(
      data[1].slice(start, end),
      num_words,
      word_size
    );
    const m_points_z_mont_coords = u8s_to_bigints(
      data[2].slice(start, end),
      num_words,
      word_size
    );
    const g_points_x_mont_coords = u8s_to_bigints(
      data[3],
      num_words,
      word_size
    );
    const g_points_y_mont_coords = u8s_to_bigints(
      data[4],
      num_words,
      word_size
    );
    const g_points_z_mont_coords = u8s_to_bigints(
      data[5],
      num_words,
      word_size
    );
    const original_bucket_sum_x_mont_coords = u8s_to_bigints(
      data[6].slice(start, end),
      num_words,
      word_size
    );
    const original_bucket_sum_y_mont_coords = u8s_to_bigints(
      data[7].slice(start, end),
      num_words,
      word_size
    );
    const original_bucket_sum_z_mont_coords = u8s_to_bigints(
      data[8].slice(start, end),
      num_words,
      word_size
    );
    const original_bucket_sums = [];
    for (let i2 = 0; i2 < n; i2++) {
      const pt = createAffinePoint(
        original_bucket_sum_x_mont_coords[i2] * rinv % p,
        original_bucket_sum_y_mont_coords[i2] * rinv % p,
        original_bucket_sum_z_mont_coords[i2] * rinv % p
      );
      original_bucket_sums.push(pt);
    }
    const m_points = [];
    for (let i2 = 0; i2 < n; i2++) {
      const pt = createAffinePoint(
        m_points_x_mont_coords[i2] * rinv % p,
        m_points_y_mont_coords[i2] * rinv % p,
        m_points_z_mont_coords[i2] * rinv % p
      );
      m_points.push(pt);
    }
    const g_points = [];
    for (let i2 = 0; i2 < num_threads; i2++) {
      const idx = subtask_idx * num_threads + i2;
      const pt = createAffinePoint(
        g_points_x_mont_coords[idx] * rinv % p,
        g_points_y_mont_coords[idx] * rinv % p,
        g_points_z_mont_coords[idx] * rinv % p
      );
      g_points.push(pt);
    }
    const expected = parallel_bucket_reduction_1(
      original_bucket_sums,
      num_threads
    );
    for (let i2 = 0; i2 < expected.g_points.length; i2++) {
      assert2(g_points[i2].equals(expected.g_points[i2]), `mismatch at ${i2}`);
    }
  }
};
var bpr_2 = async (shaderCode, subtask_idx, num_x_workgroups, workgroup_size, num_columns, device, commandEncoder, bucket_sum_x_sb, bucket_sum_y_sb, bucket_sum_z_sb, g_points_x_sb, g_points_y_sb, g_points_z_sb, debug = false) => {
  const params_bytes = numbers_to_u8s_for_gpu([
    subtask_idx,
    num_columns,
    num_x_workgroups
  ]);
  const params_ub = create_and_write_ub(device, params_bytes);
  const bindGroupLayout = create_bind_group_layout(device, [
    "storage",
    "storage",
    "storage",
    "storage",
    "storage",
    "storage",
    "uniform"
  ]);
  const bindGroup = create_bind_group(device, bindGroupLayout, [
    bucket_sum_x_sb,
    bucket_sum_y_sb,
    bucket_sum_z_sb,
    g_points_x_sb,
    g_points_y_sb,
    g_points_z_sb,
    params_ub
  ]);
  const computePipeline = await create_compute_pipeline(
    device,
    [bindGroupLayout],
    shaderCode,
    "stage_2"
  );
  const num_threads = num_x_workgroups * workgroup_size;
  const num_y_workgroups = 1;
  const num_z_workgroups = 1;
  execute_pipeline(
    commandEncoder,
    computePipeline,
    bindGroup,
    num_x_workgroups,
    num_y_workgroups,
    num_z_workgroups
  );
  if (debug) {
    const data = await read_from_gpu(device, commandEncoder, [
      bucket_sum_x_sb,
      bucket_sum_y_sb,
      bucket_sum_z_sb,
      g_points_x_sb,
      g_points_y_sb,
      g_points_z_sb
    ]);
    const n = num_columns / 2;
    const start = subtask_idx * n * num_words * 4;
    const end = (subtask_idx * n + n) * num_words * 4;
    const m_points_x_mont_coords = u8s_to_bigints(
      data[0].slice(start, end),
      num_words,
      word_size
    );
    const m_points_y_mont_coords = u8s_to_bigints(
      data[1].slice(start, end),
      num_words,
      word_size
    );
    const m_points_z_mont_coords = u8s_to_bigints(
      data[2].slice(start, end),
      num_words,
      word_size
    );
    const g_points_x_mont_coords = u8s_to_bigints(
      data[3],
      num_words,
      word_size
    );
    const g_points_y_mont_coords = u8s_to_bigints(
      data[4],
      num_words,
      word_size
    );
    const g_points_z_mont_coords = u8s_to_bigints(
      data[5],
      num_words,
      word_size
    );
    const m_points = [];
    for (let i2 = 0; i2 < n; i2++) {
      const pt = createAffinePoint(
        m_points_x_mont_coords[i2] * rinv % p,
        m_points_y_mont_coords[i2] * rinv % p,
        m_points_z_mont_coords[i2] * rinv % p
      );
      m_points.push(pt);
    }
    const g_points = [];
    for (let i2 = 0; i2 < num_threads; i2++) {
      const pt = createAffinePoint(
        g_points_x_mont_coords[i2] * rinv % p,
        g_points_y_mont_coords[i2] * rinv % p,
        g_points_z_mont_coords[i2] * rinv % p
      );
      g_points.push(pt);
    }
    const expected = parallel_bucket_reduction_2(
      g_points,
      m_points,
      n,
      num_threads
    );
    for (let i2 = 0; i2 < expected.length; i2++) {
      assert2(g_points[i2].equals(expected[i2]), `mismatch at ${i2}`);
    }
  }
};
export {
  compute_msm
};
/*! Bundled license information:

mustache/mustache.mjs:
  (*!
   * mustache.js - Logic-less {{mustache}} templates with JavaScript
   * http://github.com/janl/mustache.js
   *)
*/
