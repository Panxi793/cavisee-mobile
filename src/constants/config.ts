/** Match thesis methodology: letterboxed 640×640 inputs; reporting conf 0.20 (ordinal / collapsed summaries). */

export const INPUT_SIZE = 640 as const;

export const CONF_THRES = 0.2;

/** Optional override for field tuning, e.g. `EXPO_PUBLIC_CONF_THRES=0.15` (restart Metro). */
export const getConfThres = (): number => {
  const v = process.env.EXPO_PUBLIC_CONF_THRES;
  if (v === undefined || v === "") return CONF_THRES;
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0 || n >= 1) return CONF_THRES;
  return n;
};

export const IOU_THRES = 0.45;

/** Merge raw NMS boxes into one chip when IoU ≥ this (same approximate lesion / region). */
export const SPATIAL_CLUSTER_IOU = 0.35;

export const MAX_DET = 300;

/** YOLO class indices map to ICDAS codes 1–6. */
export const NUM_CLASSES = 6;

export const DISCLAIMER_STORAGE_KEY = "disclaimerAccepted_v1";

/** Dev safety: native TFLite can hang on corrupt/placeholder weights instead of rejecting. */
export const TFLITE_LOAD_TIMEOUT_MS = 25_000;

export const TFLITE_INFER_TIMEOUT_MS = 60_000;

/**
 * When `EXPO_PUBLIC_SKIP_ML` is `1` or `true` in `.env`, inference returns fixed demo labels (no TFLite).
 * Restart Metro after changing `.env`. Do not ship production builds with this enabled.
 */

/**
 * When `EXPO_PUBLIC_PYTORCH_SERVER` is set (e.g. `http://10.0.2.2:8765`), inference uses the PC-side
 * `scripts/pytorch_infer_server.py` (PyTorch `best.pt`) instead of on-device TFLite.
 */

export const shouldSkipNativeMl = (): boolean => {
  const v = process.env.EXPO_PUBLIC_SKIP_ML;
  return v === "1" || v === "true";
};
