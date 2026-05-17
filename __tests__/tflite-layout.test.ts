import { INPUT_SIZE } from "../src/constants/config";
import {
  flattenOutputIfTransposed,
  nhwcLetterboxToNchwFlat,
  shouldConvertInputNchw,
} from "../src/inference/tflite-layout";

describe("tflite-layout", () => {
  test("shouldConvertInputNchw detects [1,3,640,640]", () => {
    expect(shouldConvertInputNchw([1, 3, INPUT_SIZE, INPUT_SIZE])).toBe(true);
    expect(shouldConvertInputNchw([1, INPUT_SIZE, INPUT_SIZE, 3])).toBe(false);
  });

  test("nhwcLetterboxToNchwFlat permutes channels", () => {
    const side = 2;
    const nhwc = new Float32Array([
      1, 2, 3,
      4, 5, 6,
      7, 8, 9,
      10, 11, 12,
    ]);
    const nchw = nhwcLetterboxToNchwFlat(nhwc, side);
    expect(nchw[0]).toBe(1);
    expect(nchw[1]).toBe(4);
    expect(nchw[4]).toBe(2);
  });

  test("flattenOutputIfTransposed handles [1, lastDim, anchors]", () => {
    const lastDim = 3;
    const anchors = 2;
    const raw = new Float32Array([1, 4, 2, 5, 3, 6]);
    const out = flattenOutputIfTransposed(raw, [1, lastDim, anchors], lastDim);
    expect(Array.from(out)).toEqual([1, 2, 3, 4, 5, 6]);
  });
});
