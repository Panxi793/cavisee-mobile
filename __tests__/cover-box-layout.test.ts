import { xyxyToCoverLayoutRect } from "../src/utils/cover-box-layout";

describe("xyxyToCoverLayoutRect", () => {
  test("returns null when dimensions invalid", () => {
    expect(xyxyToCoverLayoutRect([0, 0, 10, 10], 0, 100, 200, 200)).toBeNull();
    expect(xyxyToCoverLayoutRect([0, 0, 10, 10], 100, 100, 0, 200)).toBeNull();
  });

  test("square natural in wider display — vertical crop, horizontal centered", () => {
    const nat = 100;
    const dispW = 200;
    const dispH = 100;
    const r = xyxyToCoverLayoutRect([10, 10, 30, 40], nat, nat, dispW, dispH);
    expect(r).not.toBeNull();
    const scale = Math.max(dispW / nat, dispH / nat);
    expect(scale).toBe(2);
    expect(r!.left).toBeCloseTo(10 * scale + (dispW - nat * scale) / 2);
    expect(r!.top).toBeCloseTo(10 * scale + (dispH - nat * scale) / 2);
    expect(r!.width).toBeCloseTo(20 * scale);
    expect(r!.height).toBeCloseTo(30 * scale);
  });

  test("tall natural in square display — horizontal crop", () => {
    const r = xyxyToCoverLayoutRect([0, 50, 100, 150], 100, 200, 100, 100);
    expect(r).not.toBeNull();
    expect(r!.width).toBeCloseTo(100);
    expect(r!.height).toBeCloseTo(100);
  });
});
