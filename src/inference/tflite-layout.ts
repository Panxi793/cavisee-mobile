import { INPUT_SIZE } from "../constants/config";

/** Keras / TFLite YOLOv5 uses NHWC `[1, H, W, 3]`; some builds use NCHW `[1, 3, H, W]`. */
export const nhwcLetterboxToNchwFlat = (nhwc: Float32Array, side: number): Float32Array => {
  const s = side * side;
  if (nhwc.length !== s * 3) return nhwc;
  const out = new Float32Array(nhwc.length);
  for (let c = 0; c < 3; c++) {
    for (let y = 0; y < side; y++) {
      for (let x = 0; x < side; x++) {
        out[c * s + y * side + x] = nhwc[(y * side + x) * 3 + c];
      }
    }
  }
  return out;
};

export const shouldConvertInputNchw = (shape: number[]): boolean => {
  const s = shape.map((x) => (x === -1 ? 0 : x));
  if (s.length !== 4) return false;
  const [b, a, h, w] = s;
  if (b !== 0 && b !== 1) return false;
  return a === 3 && h === INPUT_SIZE && w === INPUT_SIZE;
};

/**
 * If TFLite reports `[1, lastDim, anchors]`, flatten to `[anchors, lastDim]` row-major
 * so each anchor occupies one contiguous `lastDim`-vector.
 */
export const flattenOutputIfTransposed = (
  raw: Float32Array,
  shape: number[],
  lastDim: number,
): Float32Array => {
  if (shape.length !== 3) return raw;
  const d0 = shape[0] === -1 ? 1 : shape[0];
  const d1 = shape[1];
  const d2 = shape[2];
  if (d0 !== 1) return raw;
  if (d1 === lastDim && typeof d2 === "number" && d2 > 0 && raw.length === d1 * d2) {
    const anchors = d2;
    const out = new Float32Array(raw.length);
    for (let j = 0; j < lastDim; j++) {
      for (let i = 0; i < anchors; i++) {
        out[i * lastDim + j] = raw[j * anchors + i];
      }
    }
    return out;
  }
  return raw;
};
