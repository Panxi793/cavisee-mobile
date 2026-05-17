import type { RawDetectionRow } from "../src/inference/icdas-mapping";
import { predictionsFromSpatialClusters } from "../src/inference/spatial-cluster-predictions";

describe("predictionsFromSpatialClusters", () => {
  test("merges high-IoU boxes of different classes into one chip", () => {
    const rows: RawDetectionRow[] = [
      { xyxy: [300, 200, 420, 360], confidence: 0.71, yoloClass: 2 },
      { xyxy: [200, 400, 380, 520], confidence: 0.469, yoloClass: 4 },
      { xyxy: [205, 405, 375, 515], confidence: 0.226, yoloClass: 5 },
    ];
    const chips = predictionsFromSpatialClusters(rows);
    expect(chips).toHaveLength(2);
    const merged = chips.find((c) => c.spatialClusterClasses?.length === 2);
    expect(merged).toBeDefined();
    expect(merged!.spatialClusterClasses).toEqual([4, 5]);
    expect(merged!.yoloClass).toBe(4);
    expect(merged!.confidence).toBeCloseTo(0.469);
  });

  test("separate spatial groups stay separate chips", () => {
    const rows: RawDetectionRow[] = [
      { xyxy: [0, 0, 10, 10], confidence: 0.9, yoloClass: 0 },
      { xyxy: [100, 100, 110, 110], confidence: 0.8, yoloClass: 1 },
    ];
    const chips = predictionsFromSpatialClusters(rows);
    expect(chips).toHaveLength(2);
    expect(chips.every((c) => !c.spatialClusterClasses)).toBe(true);
  });
});
