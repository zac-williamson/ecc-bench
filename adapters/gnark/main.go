//go:build js && wasm

// BN254 G1 MSM wrapper around gnark-crypto, compiled to WebAssembly via the
// standard Go toolchain (GOOS=js GOARCH=wasm), loaded in the browser through
// wasm_exec.js.
//
// JS bridge:
//   After wasm_exec instantiates the module, we register a global function:
//     globalThis.gnarkMsm(points Uint8Array, scalars Uint8Array, size number) -> Uint8Array(64)
//
// Byte encoding at the boundary:
//   - Input points:  N * 64 bytes, [x_le || y_le] (canonical little-endian, non-Mont).
//   - Input scalars: N * 32 bytes, little-endian.
//   - Output:        64 bytes, [x_le || y_le].
// gnark-crypto's Element.SetBytes / Bytes use big-endian canonical form, so we
// reverse byte order at the boundary.
package main

import (
	"syscall/js"

	"github.com/consensys/gnark-crypto/ecc"
	"github.com/consensys/gnark-crypto/ecc/bn254"
	"github.com/consensys/gnark-crypto/ecc/bn254/fp"
	"github.com/consensys/gnark-crypto/ecc/bn254/fr"
)

func reverse32(dst, src []byte) {
	for i := 0; i < 32; i++ {
		dst[i] = src[31-i]
	}
}

// msmJS(jsPoints, jsScalars, size) -> Uint8Array(64).
// jsPoints, jsScalars are JS Uint8Arrays (or ArrayBufferViews) passed from TS.
func msmJS(_ js.Value, args []js.Value) any {
	if len(args) < 3 {
		return js.Global().Get("Uint8Array").New(64)
	}
	jsPts := args[0]
	jsScs := args[1]
	size := args[2].Int()

	pts := make([]byte, size*64)
	scs := make([]byte, size*32)
	js.CopyBytesToGo(pts, jsPts)
	js.CopyBytesToGo(scs, jsScs)

	points := make([]bn254.G1Affine, size)
	scalars := make([]fr.Element, size)

	var beBuf [32]byte
	for i := 0; i < size; i++ {
		reverse32(beBuf[:], pts[i*64:i*64+32])
		var xfe fp.Element
		xfe.SetBytes(beBuf[:])

		reverse32(beBuf[:], pts[i*64+32:i*64+64])
		var yfe fp.Element
		yfe.SetBytes(beBuf[:])

		points[i].X = xfe
		points[i].Y = yfe

		reverse32(beBuf[:], scs[i*32:(i+1)*32])
		scalars[i].SetBytes(beBuf[:])
	}

	out := make([]byte, 64)
	var res bn254.G1Affine
	cfg := ecc.MultiExpConfig{}
	if _, err := res.MultiExp(points, scalars, cfg); err != nil {
		// Zero output on error — matches identity-point encoding.
	} else if !res.IsInfinity() {
		xb := res.X.Bytes() // big-endian, 32 bytes
		yb := res.Y.Bytes()
		for i := 0; i < 32; i++ {
			out[i] = xb[31-i]
			out[32+i] = yb[31-i]
		}
	}

	// Allocate a JS Uint8Array and copy the result into it.
	jsOut := js.Global().Get("Uint8Array").New(64)
	js.CopyBytesToJS(jsOut, out)
	return jsOut
}

func main() {
	js.Global().Set("gnarkMsm", js.FuncOf(msmJS))
	// Signal that the module is ready.
	if ready := js.Global().Get("gnarkMsmReady"); ready.Type() == js.TypeFunction {
		ready.Invoke()
	} else {
		js.Global().Set("gnarkMsmLoaded", true)
	}
	// Block forever so the Go runtime stays alive for subsequent calls.
	select {}
}
