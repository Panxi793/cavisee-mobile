export type SeverityBucket = "mild" | "moderate" | "severe";

export interface RawDetectionRow {
  /** xyxy in original image pixels. */
  xyxy: [number, number, number, number];
  confidence: number;
  yoloClass: number;
}

export interface ICDASPrediction {
  yoloClass: number;
  icdasCode: number;
  bucket: SeverityBucket;
  confidence: number;
}

export const yoloToIcdasCode = (cls: number): number => cls + 1;

export const yoloBucket = (cls: number): SeverityBucket => {
  if (cls <= 1) return "mild";
  if (cls <= 3) return "moderate";
  return "severe";
};

/** Collapsed triage group shown as the main chip title. */
export const bucketRangeLabel = (bucket: SeverityBucket): string => {
  if (bucket === "mild") return "ICDAS 1–2";
  if (bucket === "moderate") return "ICDAS 3–4";
  return "ICDAS 5–6";
};

export const icdasCodeConfLabel = (icdasCode: number, confidence: number): string =>
  `ICDAS ${icdasCode} conf ${(confidence * 100).toFixed(1)}%`;

/** Strongest box per YOLO class (used in tests); UI chips use spatial-cluster-predictions instead. */
export const dedupeByClassMaxConfidence = (rows: RawDetectionRow[]): ICDASPrediction[] => {
  const best = new Map<number, ICDASPrediction>();
  for (const r of rows) {
    const c = Math.round(r.yoloClass);
    if (c < 0 || c > 5) continue;
    const existing = best.get(c);
    if (!existing || r.confidence > existing.confidence) {
      best.set(c, {
        yoloClass: c,
        icdasCode: yoloToIcdasCode(c),
        bucket: yoloBucket(c),
        confidence: r.confidence,
      });
    }
  }
  return [...best.values()].sort((a, b) => a.icdasCode - b.icdasCode);
};
