import { SPATIAL_CLUSTER_IOU } from "../constants/config";
import { boxIou } from "../utils/box-iou";
import type { ICDASPrediction, RawDetectionRow } from "./icdas-mapping";
import { yoloBucket, yoloToIcdasCode } from "./icdas-mapping";

const buildSpatialClusters = (rows: RawDetectionRow[]): RawDetectionRow[][] => {
  const valid = rows.filter((r) => {
    const c = Math.round(r.yoloClass);
    return c >= 0 && c <= 5;
  });
  const sorted = [...valid].sort((a, b) => b.confidence - a.confidence);
  const clusters: RawDetectionRow[][] = [];
  for (const r of sorted) {
    let placed = false;
    for (const cl of clusters) {
      if (cl.some((m) => boxIou(r.xyxy, m.xyxy) >= SPATIAL_CLUSTER_IOU)) {
        cl.push(r);
        placed = true;
        break;
      }
    }
    if (!placed) clusters.push([r]);
  }
  return clusters;
};

const winnerPerCluster = (clusters: RawDetectionRow[][]): RawDetectionRow[] =>
  clusters.map((cl) => cl.reduce((best, cur) => (cur.confidence > best.confidence ? cur : best), cl[0]!));

/**
 * One box per spatial cluster — highest-confidence detection only (losing overlaps dropped).
 */
export const clusterWinningRawBoxes = (rows: RawDetectionRow[]): RawDetectionRow[] =>
  winnerPerCluster(buildSpatialClusters(rows));

/**
 * One chip per spatial cluster — label uses the same winning detection as {@link clusterWinningRawBoxes}.
 */
export const predictionsFromSpatialClusters = (rows: RawDetectionRow[]): ICDASPrediction[] => {
  const chips: ICDASPrediction[] = clusterWinningRawBoxes(rows).map((primary) => {
    const c = Math.round(primary.yoloClass);
    return {
      yoloClass: c,
      icdasCode: yoloToIcdasCode(c),
      bucket: yoloBucket(c),
      confidence: primary.confidence,
    };
  });
  return chips.sort((a, b) => a.icdasCode - b.icdasCode);
};
