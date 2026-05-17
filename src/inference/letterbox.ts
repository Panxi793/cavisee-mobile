/**
 * Letterbox RGB image (flat row-major length w*h*3) to INPUT_SIZE square.
 * Mirrors YOLOv5 `letterbox` with auto=False, stride 32: pad with 114 and round padding.
 */

import { INPUT_SIZE } from "../constants/config";

export interface LetterboxResult {
  data: Float32Array;
  /** Letterbox canvas [height, width] — always INPUT_SIZE. */
  img1Shape: [number, number];
  /** Original image [height, width]. */
  img0Shape: [number, number];
  /** Scale gain from original to letterbox (single number; equal r for w/h). */
  gain: number;
  /** Total horizontal / vertical padding (each side sum = pad/2 pattern from YOLO). */
  padW: number;
  padH: number;
}

const PAD_COLOR = 114 / 255;

/** YOLOv5 `letterbox(..., auto=False)` as used at inference — no stride padding trim. */

export const letterboxFloatNhwc = (
  srcW: number,
  srcH: number,
  srcRgb: Uint8Array,
): LetterboxResult => {
  const newShape = INPUT_SIZE;
  const r = Math.min(newShape / srcH, newShape / srcW);
  const newUnpadW = Math.round(srcW * r);
  const newUnpadH = Math.round(srcH * r);
  const fullDw = newShape - newUnpadW;
  const fullDh = newShape - newUnpadH;
  const dw = fullDw / 2;
  const dh = fullDh / 2;
  const top = Math.round(dh - 0.1);
  const bottom = Math.round(dh + 0.1);
  const left = Math.round(dw - 0.1);
  const right = Math.round(dw + 0.1);

  const resized = resizeBilinearRgb(srcW, srcH, srcRgb, newUnpadW, newUnpadH);
  const out = new Float32Array(INPUT_SIZE * INPUT_SIZE * 3);
  for (let y = 0; y < INPUT_SIZE; y++) {
    for (let x = 0; x < INPUT_SIZE; x++) {
      const i = (y * INPUT_SIZE + x) * 3;
      out[i] = PAD_COLOR;
      out[i + 1] = PAD_COLOR;
      out[i + 2] = PAD_COLOR;
    }
  }
  for (let y = 0; y < newUnpadH; y++) {
    for (let x = 0; x < newUnpadW; x++) {
      const di = ((top + y) * INPUT_SIZE + (left + x)) * 3;
      const si = (y * newUnpadW + x) * 3;
      out[di] = resized[si] / 255;
      out[di + 1] = resized[si + 1] / 255;
      out[di + 2] = resized[si + 2] / 255;
    }
  }

  return {
    data: out,
    img1Shape: [INPUT_SIZE, INPUT_SIZE],
    img0Shape: [srcH, srcW],
    gain: r,
    padW: left + right,
    padH: top + bottom,
  };
};

const resizeBilinearRgb = (
  sw: number,
  sh: number,
  src: Uint8Array,
  tw: number,
  th: number,
): Uint8Array => {
  const out = new Uint8Array(tw * th * 3);
  const xRatio = sw / tw;
  const yRatio = sh / th;
  for (let y = 0; y < th; y++) {
    const sy = (y + 0.5) * yRatio - 0.5;
    const y0 = Math.max(0, Math.floor(sy));
    const y1 = Math.min(sh - 1, y0 + 1);
    const wy = sy - y0;
    for (let x = 0; x < tw; x++) {
      const sx = (x + 0.5) * xRatio - 0.5;
      const x0 = Math.max(0, Math.floor(sx));
      const x1 = Math.min(sw - 1, x0 + 1);
      const wx = sx - x0;
      for (let c = 0; c < 3; c++) {
        const v00 = src[(y0 * sw + x0) * 3 + c];
        const v01 = src[(y0 * sw + x1) * 3 + c];
        const v10 = src[(y1 * sw + x0) * 3 + c];
        const v11 = src[(y1 * sw + x1) * 3 + c];
        const v0 = v00 * (1 - wx) + v01 * wx;
        const v1 = v10 * (1 - wx) + v11 * wx;
        out[(y * tw + x) * 3 + c] = Math.round(v0 * (1 - wy) + v1 * wy);
      }
    }
  }
  return out;
};

/** Map letterbox-space xyxy boxes back to original image pixels (YOLOv5 `scale_boxes`). */
export const scaleBoxesToOriginal = (
  img1Shape: [number, number],
  xyxy: [number, number, number, number],
  img0Shape: [number, number],
): [number, number, number, number] => {
  const gain = Math.min(img1Shape[0] / img0Shape[0], img1Shape[1] / img0Shape[1]);
  const padX = (img1Shape[1] - img0Shape[1] * gain) / 2;
  const padY = (img1Shape[0] - img0Shape[0] * gain) / 2;
  let x1 = xyxy[0],
    y1 = xyxy[1],
    x2 = xyxy[2],
    y2 = xyxy[3];
  x1 = (x1 - padX) / gain;
  x2 = (x2 - padX) / gain;
  y1 = (y1 - padY) / gain;
  y2 = (y2 - padY) / gain;
  const w0 = img0Shape[1];
  const h0 = img0Shape[0];
  x1 = Math.max(0, Math.min(w0, x1));
  x2 = Math.max(0, Math.min(w0, x2));
  y1 = Math.max(0, Math.min(h0, y1));
  y2 = Math.max(0, Math.min(h0, y2));
  return [x1, y1, x2, y2];
};
