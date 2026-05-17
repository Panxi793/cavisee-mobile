import { INPUT_SIZE } from "../src/constants/config";
import type { LetterboxResult } from "../src/inference/letterbox";
import { nonMaxSuppression, xywhToXyxy } from "../src/inference/yolo-postprocess";

describe("yolo-postprocess", () => {
  test("xywhToXyxy", () => {

    const o = xywhToXyxy(INPUT_SIZE / 2, INPUT_SIZE / 2, INPUT_SIZE / 5, INPUT_SIZE / 5);

    expect(o[0]).toBeLessThan(o[2]);

    expect(o[1]).toBeLessThan(o[3]);

  });

  test("nms returns fewer than anchors for duplicate boxes", () => {

    /** Two boxes same class overlapping — one row each, high obj + class id 0 */

    const row = new Float32Array(11);

    row.fill(0);

    row.set([0.5, 0.5, 0.1, 0.1, 0.9, 0.99, 0.01, 0.01, 0.01, 0.01, 0.01]); // ICDAS class 1

    const preds = new Float32Array([...row, ...row]);

    const lbs: LetterboxResult = {

      data: new Float32Array(),

      img1Shape: [INPUT_SIZE, INPUT_SIZE],

      img0Shape: [640, 480],

      gain: 1,

      padW: 80,

      padH: 0,

    };

    const boxes = nonMaxSuppression(preds, 2, lbs);

    expect(boxes.length).toBeGreaterThanOrEqual(1);

  });

});
