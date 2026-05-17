import type { RawDetectionRow } from "../src/inference/icdas-mapping";
import {
  clusterWinningRawBoxes,
  predictionsFromSpatialClusters,
} from "../src/inference/spatial-cluster-predictions";

describe("spatial cluster predictions", () => {
  test("merged cluster keeps highest-confidence class only", () => {
    const rows: RawDetectionRow[] = [
      { xyxy: [300, 200, 420, 360], confidence: 0.71, yoloClass: 2 },
      { xyxy: [200, 400, 380, 520], confidence: 0.469, yoloClass: 4 },
      { xyxy: [205, 405, 375, 515], confidence: 0.226, yoloClass: 5 },
    ];
    const chips = predictionsFromSpatialClusters(rows);
    expect(chips).toHaveLength(2);
    const severe = chips.find((c) => c.icdasCode === 5);
    expect(severe).toBeDefined();
    expect(severe!.yoloClass).toBe(4);
    expect(severe!.confidence).toBeCloseTo(0.469);

    const winners = clusterWinningRawBoxes(rows);
    expect(winners).toHaveLength(2);
    expect(winners.some((r) => r.yoloClass === 5)).toBe(false);
    expect(winners.find((r) => r.yoloClass === 4)?.confidence).toBeCloseTo(0.469);
  });

  test("separate spatial groups stay separate chips", () => {
    const rows: RawDetectionRow[] = [
      { xyxy: [0, 0, 10, 10], confidence: 0.9, yoloClass: 0 },
      { xyxy: [100, 100, 110, 110], confidence: 0.8, yoloClass: 1 },
    ];
    const chips = predictionsFromSpatialClusters(rows);
    expect(chips).toHaveLength(2);
    expect(clusterWinningRawBoxes(rows)).toHaveLength(2);
  });
});
