import * as FileSystem from "expo-file-system";
import { loadTensorflowModel } from "react-native-fast-tflite";

import {
  getConfThres,
  INPUT_SIZE,
  NUM_CLASSES,
  shouldSkipNativeMl,
  TFLITE_INFER_TIMEOUT_MS,
  TFLITE_LOAD_TIMEOUT_MS,
} from "../constants/config";
import type { DetectionPipelineResult } from "./detection-result";
import type { RawDetectionRow } from "./icdas-mapping";
import { predictionsFromSpatialClusters } from "./spatial-cluster-predictions";
import { decodeRgbFromJpeg, jpegBytesFromBase64 } from "./decode-jpeg";
import { letterboxFloatNhwc } from "./letterbox";
import { flattenOutputIfTransposed, nhwcLetterboxToNchwFlat, shouldConvertInputNchw } from "./tflite-layout";
import { nonMaxSuppression, parseModelOutput } from "./yolo-postprocess";
import { getPytorchServerBaseUrl, runPytorchRemoteOnImageUri } from "./run-pytorch-remote";
import { withInferenceMutex } from "../utils/inference-mutex";
import { withTimeout } from "../utils/with-timeout";

export type { DetectionPipelineResult } from "./detection-result";

const mockDetectionResult = (): DetectionPipelineResult => {
  const rawBoxes: RawDetectionRow[] = [
    { xyxy: [300, 200, 420, 360], confidence: 0.71, yoloClass: 2 },
    { xyxy: [200, 400, 380, 520], confidence: 0.469, yoloClass: 4 },
    { xyxy: [205, 405, 375, 515], confidence: 0.226, yoloClass: 5 },
  ];
  return {
    sourceImageWidth: 640,
    sourceImageHeight: 640,
    rawBoxes,
    predictions: predictionsFromSpatialClusters(rawBoxes),
  };
};

let cachedRun: null | ((inputNhwc: Float32Array) => Promise<Float32Array>) = null;

export const warmupModelLoader = async (): Promise<void> => {
  const modelSource = require("../../assets/model/best-fp16.tflite") as number;
  const model = await withTimeout(
    loadTensorflowModel(modelSource, "default"),
    TFLITE_LOAD_TIMEOUT_MS,
    "TFLite load",
  );

  const outSpec = model.outputs[0];
  const inSpec = model.inputs[0];
  const outputShape = Array.isArray(outSpec?.shape) ? [...outSpec.shape] : [];
  const lastDim = 5 + NUM_CLASSES;
  const useNchw = Array.isArray(inSpec?.shape) && shouldConvertInputNchw(inSpec.shape);
  if (typeof __DEV__ !== "undefined" && __DEV__) {
    // eslint-disable-next-line no-console
    console.log(
      "[TFLite]",
      "input",
      inSpec?.shape,
      "output",
      outputShape,
      "letterbox→",
      useNchw ? "NCHW" : "NHWC",
    );
  }

  cachedRun = async (inputNhwc: Float32Array) => {
    const tensorIn = useNchw ? nhwcLetterboxToNchwFlat(inputNhwc, INPUT_SIZE) : inputNhwc;
    const outputs = await model.run([tensorIn]);
    const first = outputs[0];
    let raw: Float32Array;
    if (first instanceof Float32Array) raw = first;
    else if (typeof first === "object" && first !== null && "buffer" in first) {
      const buf = Reflect.get(first, "buffer") as ArrayBuffer;
      raw = new Float32Array(buf);
    } else raw = Float32Array.from(first as Iterable<number>);

    return outputShape.length ? flattenOutputIfTransposed(raw, outputShape, lastDim) : raw;
  };
};

/** JPEG file URI (e.g. from image picker / cache) → unique ICDAS class predictions (max-confidence per class). */

const runDetectionOnImageUriCore = async (uri: string): Promise<DetectionPipelineResult> => {
  try {
    if (!cachedRun) {
      await warmupModelLoader();
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const timedOut = /timed out after/i.test(msg);
    return {
      predictions: [],
      rawBoxes: [],
      modelError: msg.includes("allocation")
        ? "Invalid or missing TFLite file — replace assets/model/best-fp16.tflite."
        : timedOut
          ? `${msg} If weights are a placeholder, use EXPO_PUBLIC_SKIP_ML=1 (see README) or install a valid export at assets/model/best-fp16.tflite.`
          : msg,
    };
  }

  try {
    const b64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    const bytes = jpegBytesFromBase64(b64);
    const decoded = decodeRgbFromJpeg(bytes);
    const lb = letterboxFloatNhwc(decoded.width, decoded.height, decoded.data);
    let output: Float32Array;
    try {
      output = await withTimeout(cachedRun!(lb.data), TFLITE_INFER_TIMEOUT_MS, "TFLite inference");
    } catch (inferErr) {
      let inferMsg = inferErr instanceof Error ? inferErr.message : String(inferErr);
      if (/allocate|Interpreter|invoke|zero|invalid model|corrupt/i.test(inferMsg)) {
        inferMsg =
          "On-device weights missing or invalid. Export best.pt to TFLite and copy to assets/model/best-fp16.tflite.";
      }
      if (/timed out after/i.test(inferMsg)) {
        inferMsg = `${inferMsg} Try EXPO_PUBLIC_SKIP_ML=1 for UI-only, or a lighter TFLite / smaller input.`;
      }
      return {
        predictions: [],
        rawBoxes: [],
        modelError: inferMsg,
        sourceImageWidth: decoded.width,
        sourceImageHeight: decoded.height,
      };
    }
    const { data: predData, anchors } = parseModelOutput(output);
    const raw = nonMaxSuppression(predData, anchors, lb, getConfThres());
    return {
      rawBoxes: raw,
      predictions: predictionsFromSpatialClusters(raw),
      sourceImageWidth: decoded.width,
      sourceImageHeight: decoded.height,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { predictions: [], rawBoxes: [], modelError: msg };
  }
};

export const runDetectionOnImageUri = async (uri: string): Promise<DetectionPipelineResult> => {
  if (shouldSkipNativeMl()) {
    return mockDetectionResult();
  }
  if (getPytorchServerBaseUrl()) {
    return withInferenceMutex(() => runPytorchRemoteOnImageUri(uri));
  }
  return withInferenceMutex(() => runDetectionOnImageUriCore(uri));
};
