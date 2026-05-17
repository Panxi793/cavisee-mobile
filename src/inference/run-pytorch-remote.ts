import * as FileSystem from "expo-file-system";

import { getConfThres, IOU_THRES } from "../constants/config";
import type { DetectionPipelineResult } from "./detection-result";
import { decodeRgbFromJpeg, jpegBytesFromBase64 } from "./decode-jpeg";
import type { RawDetectionRow } from "./icdas-mapping";
import { predictionsFromSpatialClusters } from "./spatial-cluster-predictions";

const PYTORCH_INFER_TIMEOUT_MS = 120_000;

interface RemoteDet {
  xyxy: number[];
  conf: number;
  cls: number;
}

interface RemoteInferOk {
  ok: true;
  detections: RemoteDet[];
}

interface RemoteInferErr {
  ok: false;
  error: string;
}

const toRows = (detections: RemoteDet[]): RawDetectionRow[] =>
  detections
    .filter((d) => d.xyxy?.length === 4 && Number.isFinite(d.conf) && Number.isFinite(d.cls))
    .map((d) => ({
      xyxy: [d.xyxy[0], d.xyxy[1], d.xyxy[2], d.xyxy[3]] as [number, number, number, number],
      confidence: d.conf,
      yoloClass: d.cls,
    }));

/** Base URL only, e.g. http://10.0.2.2:8765 (no trailing slash). */
export const getPytorchServerBaseUrl = (): string | null => {
  const v = process.env.EXPO_PUBLIC_PYTORCH_SERVER?.trim();
  if (!v) return null;
  return v.replace(/\/+$/, "");
};

export const runPytorchRemoteOnImageUri = async (uri: string): Promise<DetectionPipelineResult> => {
  const base = getPytorchServerBaseUrl();
  if (!base) {
    return {
      predictions: [],
      rawBoxes: [],
      modelError: "EXPO_PUBLIC_PYTORCH_SERVER is not set.",
    };
  }

  try {
    const image_base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), PYTORCH_INFER_TIMEOUT_MS);

    const res = await fetch(`${base}/infer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        image_base64,
        conf: getConfThres(),
        iou: IOU_THRES,
      }),
      signal: ctrl.signal,
    });
    clearTimeout(t);

    const json = (await res.json()) as RemoteInferOk | RemoteInferErr;
    if (!res.ok || !json || typeof json !== "object") {
      return {
        predictions: [],
        rawBoxes: [],
        modelError: `PyTorch server HTTP ${res.status}`,
      };
    }
    if (!("ok" in json) || json.ok === false) {
      const err = "error" in json ? String((json as RemoteInferErr).error) : "unknown error";
      return { predictions: [], rawBoxes: [], modelError: err };
    }

    const raw = toRows(json.detections ?? []);
    let sourceImageWidth: number | undefined;
    let sourceImageHeight: number | undefined;
    try {
      const decoded = decodeRgbFromJpeg(jpegBytesFromBase64(image_base64));
      sourceImageWidth = decoded.width;
      sourceImageHeight = decoded.height;
    } catch {
      /* same JPEG as request body — if decode fails, overlay uses Image onLoad dimensions */
    }
    return {
      rawBoxes: raw,
      predictions: predictionsFromSpatialClusters(raw),
      sourceImageWidth,
      sourceImageHeight,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const hint =
      msg.includes("abort") || msg.includes("Aborted")
        ? " (timeout — image very large or server slow?)"
        : "";
    return {
      predictions: [],
      rawBoxes: [],
      modelError: `PyTorch server: ${msg}${hint}. Start: python scripts/pytorch_infer_server.py --weights path/to/best.pt`,
    };
  }
};
