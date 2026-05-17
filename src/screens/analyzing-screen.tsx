import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useEffect, useRef } from "react";

import { BrandedLoadingView } from "../components/branded-loading-view";
import { runDetectionOnImageUri } from "../inference/run-detection";

import type { RootStackParamList } from "../navigation/types";

export type AnalyzingScreenProps = NativeStackScreenProps<RootStackParamList, "Analyzing">;

export const AnalyzingScreen = ({ navigation, route }: AnalyzingScreenProps): React.ReactElement => {

  const { uri } = route.params;
  const runEpoch = useRef(0);

  useEffect(() => {
    const epoch = ++runEpoch.current;
    (async () => {
      const res = await runDetectionOnImageUri(uri);
      if (epoch !== runEpoch.current) return;
      navigation.replace("Results", {
        uri,
        predictions: res.predictions,
        rawBoxes: res.rawBoxes,
        sourceImageWidth: res.sourceImageWidth,
        sourceImageHeight: res.sourceImageHeight,
        modelError: res.modelError,
      });
    })();
  }, [navigation, uri]);

  return (
    <BrandedLoadingView
      key={uri}
      message="Running model…"
      submessage="On-device inference (TensorFlow Lite). This may take a few seconds."
    />
  );

};
