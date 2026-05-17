import { SPATIAL_CLUSTER_IOU } from "../constants/config";
import { boxIou } from "../utils/box-iou";
import type { ICDASPrediction, RawDetectionRow } from "./icdas-mapping";
import { yoloBucket, yoloToIcdasCode } from "./icdas-mapping";

/**
 * One results chip per spatial cluster: raw NMS rows that pairwise overlap (IoU) with any
 * member of the cluster are grouped. Primary label = highest-confidence row in the cluster.
 */
export const predictionsFromSpatialClusters = (rows: RawDetectionRow[]): ICDASPrediction[] => {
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

  const chips: ICDASPrediction[] = clusters.map((cl) => {
    const primary = cl.reduce((best, cur) => (cur.confidence > best.confidence ? cur : best), cl[0]!);
    const c = Math.round(primary.yoloClass);
    const classesSet = new Set<number>();
    for (const x of cl) classesSet.add(Math.round(x.yoloClass));
    const spatialClusterClasses = [...classesSet].sort((a, b) => yoloToIcdasCode(a) - yoloToIcdasCode(b));
    const chip: ICDASPrediction = {
      yoloClass: c,
      icdasCode: yoloToIcdasCode(c),
      bucket: yoloBucket(c),
      confidence: primary.confidence,
    };
    if (spatialClusterClasses.length > 1) {
      chip.spatialClusterClasses = spatialClusterClasses;
    }
    return chip;
  });

  return chips.sort((a, b) => a.icdasCode - b.icdasCode);
};
