import type { RawDetectionRow } from "../src/inference/icdas-mapping";
import {
  bucketRangeLabel,
  dedupeByClassMaxConfidence,
  icdasCodeConfLabel,
  yoloBucket,
  yoloToIcdasCode,
} from "../src/inference/icdas-mapping";

describe("icdas-mapping", () => {
  test("yoloToIcdasCode", () => {

    expect(yoloToIcdasCode(0)).toBe(1);

    expect(yoloToIcdasCode(5)).toBe(6);

  });

  test("bucketRangeLabel and icdasCodeConfLabel", () => {
    expect(bucketRangeLabel("mild")).toBe("ICDAS 1–2");
    expect(bucketRangeLabel("moderate")).toBe("ICDAS 3–4");
    expect(bucketRangeLabel("severe")).toBe("ICDAS 5–6");
    expect(icdasCodeConfLabel(6, 0.5)).toBe("ICDAS 6 conf 50.0%");
  });

  test("yoloBucket", () => {
    expect(yoloBucket(0)).toBe("mild");
    expect(yoloBucket(1)).toBe("mild");

    expect(yoloBucket(2)).toBe("moderate");

    expect(yoloBucket(5)).toBe("severe");

  });

  test("dedupeByClassMaxConfidence keeps strongest per class", () => {

    const rows: RawDetectionRow[] = [

      { xyxy: [0, 0, 1, 1], confidence: 0.9, yoloClass: 2 },

      { xyxy: [2, 2, 3, 3], confidence: 0.5, yoloClass: 2 },

      { xyxy: [4, 4, 5, 5], confidence: 0.8, yoloClass: 5 },

    ];

    const dedup = dedupeByClassMaxConfidence(rows);

    expect(dedup).toHaveLength(2);

    expect(dedup.find((p) => p.yoloClass === 2)?.confidence).toBe(0.9);

    expect(dedup.find((p) => p.yoloClass === 5)?.confidence).toBe(0.8);

  });

});
