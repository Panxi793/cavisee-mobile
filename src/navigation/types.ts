import type { ParamListBase } from "@react-navigation/native";

import type { ICDASPrediction, RawDetectionRow } from "../inference/icdas-mapping";

export type RootStackParamList = ParamListBase & {

  Splash: undefined;

  Capture: undefined;

  CameraGuide: undefined;

  Preview: { uri: string; width?: number; height?: number };

  Analyzing: { uri: string };

  Results: {

    uri: string;

    predictions: ICDASPrediction[];

    rawBoxes: RawDetectionRow[];

    /** Prefer over Image onLoad for overlay — matches decoded JPEG used at inference. */
    sourceImageWidth?: number;

    sourceImageHeight?: number;

    modelError?: string;

  };

};
