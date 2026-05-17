import type { ICDASPrediction, RawDetectionRow } from "./icdas-mapping";

export interface DetectionPipelineResult {
  predictions: ICDASPrediction[];
  rawBoxes: RawDetectionRow[];
  modelError?: string;
  /** Decoded JPEG size used for inference — same pixel space as {@link RawDetectionRow.xyxy}. */
  sourceImageWidth?: number;
  sourceImageHeight?: number;
}
