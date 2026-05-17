import { CONF_THRES, INPUT_SIZE, IOU_THRES, MAX_DET, NUM_CLASSES } from "../constants/config";
import { boxIou } from "../utils/box-iou";
import type { RawDetectionRow } from "./icdas-mapping";
import type { LetterboxResult } from "./letterbox";
import { scaleBoxesToOriginal } from "./letterbox";

const LAST_DIM = 5 + NUM_CLASSES;
const MAX_WH = 7680;

const sigmoid = (x: number): number => 1 / (1 + Math.exp(-x));

/** If tensor looks like logits, sigmoid-applies columns 4..end */
const normalizeScores = (row: Float32Array | number[]): Float32Array => {
  let needsSigmoid = false;
  for (let i = 4; i < row.length; i++) {
    if (row[i] < 0 || row[i] > 1.02) {
      needsSigmoid = true;
      break;
    }
  }
  if (!needsSigmoid) return row instanceof Float32Array ? row : Float32Array.from(row);
  const o = new Float32Array(row.length);
  for (let i = 0; i < 4; i++) o[i] = row[i];
  for (let i = 4; i < row.length; i++) o[i] = sigmoid(row[i]);
  return o;
};

export const xywhToXyxy = (cx: number, cy: number, w: number, h: number): [number, number, number, number] => [
  cx - w / 2,
  cy - h / 2,
  cx + w / 2,
  cy + h / 2,
];

/** Mirrors YOLOv5 `non_max_suppression` (single-class-offset batched style). */

export function nonMaxSuppression(
  predictions: Float32Array,
  numAnchors: number,
  letterboxMeta: LetterboxResult,
  confThres: number = CONF_THRES,
): RawDetectionRow[] {
  interface Cand {
    box: [number, number, number, number];
    conf: number;
    cls: number;
  }

  const cands: Cand[] = [];
  const strideRow = LAST_DIM;

  for (let i = 0; i < numAnchors; i++) {
    const row = predictions.subarray(i * strideRow, i * strideRow + strideRow);
    if (row.length < LAST_DIM) break;
    const norm = normalizeScores(row);

    let bestCi = 0;
    let bestScore = norm[5] * norm[4];
    for (let c = 1; c < NUM_CLASSES; c++) {
      const s = norm[5 + c] * norm[4];
      if (s > bestScore) {
        bestScore = s;
        bestCi = c;
      }
    }
    if (bestScore <= confThres) continue;

    const maxB = Math.max(norm[0], norm[1], norm[2], norm[3]);
    const isNorm = maxB <= 2.5;
    const cx = isNorm ? norm[0] * INPUT_SIZE : norm[0];
    const cy = isNorm ? norm[1] * INPUT_SIZE : norm[1];
    const bw = isNorm ? norm[2] * INPUT_SIZE : norm[2];
    const bh = isNorm ? norm[3] * INPUT_SIZE : norm[3];

    const [x1, y1, x2, y2] = xywhToXyxy(cx, cy, bw, bh);

    const clsOff = MAX_WH * bestCi;
    cands.push({
      box: [x1 + clsOff, y1 + clsOff, x2 + clsOff, y2 + clsOff],
      conf: bestScore,
      cls: bestCi,
    });
  }

  cands.sort((a, b) => b.conf - a.conf);
  const keep: Cand[] = [];
  while (cands.length && keep.length < MAX_DET) {
    const cur = cands.shift()!;
    keep.push(cur);
    for (let j = cands.length - 1; j >= 0; j--) {
      if (boxIou(cur.box, cands[j].box) > IOU_THRES) {
        cands.splice(j, 1);
      }
    }
  }

  const out: RawDetectionRow[] = [];
  const { img1Shape, img0Shape } = letterboxMeta;
  for (const k of keep) {
    const bx: [number, number, number, number] = [
      k.box[0] - MAX_WH * k.cls,
      k.box[1] - MAX_WH * k.cls,
      k.box[2] - MAX_WH * k.cls,
      k.box[3] - MAX_WH * k.cls,
    ];
    const scaled = scaleBoxesToOriginal(img1Shape, bx, img0Shape);
    out.push({ xyxy: scaled, confidence: k.conf, yoloClass: k.cls });
  }
  return out;
}

/** Flat buffer shaped `(anchors, 5+nc)` once batch dimension flattened (YOLOv5 TFLite). */

export function parseModelOutput(raw: Float32Array): { data: Float32Array; anchors: number } {
  const total = raw.length;
  if (total % LAST_DIM !== 0) {
    throw new Error(
      `Unexpected model output length ${total}; expected multiple of ${LAST_DIM} for nc=${NUM_CLASSES}.`,
    );
  }

  const anchors = total / LAST_DIM;

  return { data: raw, anchors };

}
