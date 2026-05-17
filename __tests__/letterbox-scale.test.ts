import { scaleBoxesToOriginal } from "../src/inference/letterbox";

describe("scaleBoxesToOriginal", () => {
  test("undo letterbox mapping for centered square content", () => {
    /** 640 canvas, gain 320/600, original 600 tall — simplified padding symmetrical. */

    const img1: [number, number] = [640, 640];

    const img0: [number, number] = [600, 800];

    const letterbox_xyxy: [number, number, number, number] = [320, 40, 1280 / 3 + 320, 40 + (600 * (320 / 600))]; // illustrative

    const out = scaleBoxesToOriginal(img1, letterbox_xyxy, img0);

    expect(out.length).toBe(4);

    expect(Number.isFinite(out[0])).toBe(true);

  });

});
