import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useMemo, useState } from "react";

import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { CONF_THRES } from "../constants/config";
import { ICDAS_CLASS_INDEX } from "../constants/icdas";
import {
  bucketRangeLabel,
  icdasCodeConfLabel,
  yoloBucket,
  type ICDASPrediction,
} from "../inference/icdas-mapping";
import { clusterWinningRawBoxes } from "../inference/spatial-cluster-predictions";
import type { RootStackParamList } from "../navigation/types";
import { xyxyToCoverLayoutRect } from "../utils/cover-box-layout";

export type ResultsScreenProps = NativeStackScreenProps<RootStackParamList, "Results">;

/** Distinguishes duplicate ICDAS classes on different regions (same code, different confidence). */
interface ResultLabelSelection {
  yoloClass: number;
  confidence: number;
}

export const ResultsScreen = ({ navigation, route }: ResultsScreenProps): React.ReactElement => {
  const { uri, predictions, modelError, rawBoxes, sourceImageWidth, sourceImageHeight } = route.params;
  const [modalSelection, setModalSelection] = useState<ResultLabelSelection | null>(null);
  const [thumbLayout, setThumbLayout] = useState({ w: 0, h: 0 });
  const [naturalSize, setNaturalSize] = useState({ w: 0, h: 0 });

  const overlayNaturalW = sourceImageWidth ?? naturalSize.w;
  const overlayNaturalH = sourceImageHeight ?? naturalSize.h;

  const displayBoxes = useMemo(() => clusterWinningRawBoxes(rawBoxes), [rawBoxes]);
  const displayBoxesSortedForZ = useMemo(
    () => [...displayBoxes].sort((a, b) => a.confidence - b.confidence),
    [displayBoxes],
  );

  const info =
    modalSelection !== null ? ICDAS_CLASS_INDEX[modalSelection.yoloClass] : null;
  const hasThumbMetrics =
    thumbLayout.w > 0 && thumbLayout.h > 0 && overlayNaturalW > 0 && overlayNaturalH > 0;

  return (
    <ScrollView contentContainerStyle={styles.root} accessibilityLabel="Results">
      <Text style={styles.h1}>Results</Text>
      <Text style={styles.lead}>
        One label per lesion region: overlapping boxes keep only the highest-confidence class. Main group is ICDAS 1–2,
        3–4, or 5–6; the specific code and score are shown below. Tap a box or chip for short clinical context.
      </Text>

      {modelError ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorTitle}>Model or image issue</Text>
          <Text style={styles.errorBody}>{modelError}</Text>

        </View>
      ) : null}

      <View
        style={styles.thumbWrap}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setThumbLayout({ w: width, h: height });
        }}
      >
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFillObject}
          resizeMode="cover"
          onLoad={(e) => {
            const s = e.nativeEvent.source;
            if (s && typeof s === "object" && "width" in s && "height" in s) {
              setNaturalSize({ w: Number(s.width), h: Number(s.height) });
            }
          }}
          accessibilityIgnoresInvertColors
        />

        {hasThumbMetrics
          ? displayBoxesSortedForZ.map((row, index) => {
              const meta = ICDAS_CLASS_INDEX[row.yoloClass];
              const borderColor = meta?.colorHex ?? "#94a3b8";
              const bucket = yoloBucket(row.yoloClass);
              const rect = xyxyToCoverLayoutRect(
                row.xyxy,
                overlayNaturalW,
                overlayNaturalH,
                thumbLayout.w,
                thumbLayout.h,
              );
              if (!rect || rect.width < 2 || rect.height < 2) return null;
              return (
                <Pressable
                  key={`raw-box-${index}-${row.yoloClass}-${row.confidence}`}
                  onPress={() =>
                    setModalSelection({ yoloClass: row.yoloClass, confidence: row.confidence })
                  }
                  style={[
                    styles.boxOverlay,
                    {
                      left: rect.left,
                      top: rect.top,
                      width: rect.width,
                      height: rect.height,
                      borderColor,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={
                    meta
                      ? `${icdasCodeConfLabel(meta.icdasCode, row.confidence)} on image, ${bucketRangeLabel(bucket)}`
                      : `YOLO class ${row.yoloClass} on image`
                  }
                />
              );
            })
          : null}

      </View>

      {predictions.length === 0 && !modelError ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No lesion classes above threshold</Text>
          <Text style={styles.emptyBody}>
            At confidence {CONF_THRES} (thesis reporting threshold), no boxes survived NMS. Try a closer, well-lit
            photo or confirm your exported TFLite matches `best.pt`.
          </Text>

        </View>
      ) : null}

      <View style={styles.chips}>
        {predictions.map((p, chipIndex) => {
          const meta = ICDAS_CLASS_INDEX[p.yoloClass];
          if (!meta) return null;
          const detailLine = icdasCodeConfLabel(p.icdasCode, p.confidence);
          return (
            <Pressable
              key={`chip-${chipIndex}-${p.yoloClass}-${p.confidence}`}
              onPress={() => setModalSelection({ yoloClass: p.yoloClass, confidence: p.confidence })}
              style={[styles.chip, { borderColor: meta.colorHex }]}
              accessibilityRole="button"
              accessibilityLabel={`${bucketRangeLabel(p.bucket)}, ${detailLine}`}
            >
              <Text style={[styles.chipTitle, { color: meta.colorHex }]}>{bucketRangeLabel(p.bucket)}</Text>
              <Text style={styles.chipSub}>ICDAS {p.icdasCode}</Text>
              <Text style={[styles.chipConf, { color: meta.colorHex }]}>
                {(p.confidence * 100).toFixed(1)}% conf.
              </Text>

            </Pressable>

          );

        })}

      </View>

      <Pressable
        onPress={() => navigation.navigate("Capture")}
        style={styles.newBtn}
        accessibilityRole="button"
      >
        <Text style={styles.newBtnText}>Analyze another image</Text>

      </Pressable>

      <Modal
        visible={info !== null && modalSelection !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setModalSelection(null)}
      >

        <Pressable style={styles.modalBackdrop} onPress={() => setModalSelection(null)}>
          <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
            {info && modalSelection ? (
              <>
                <Text style={[styles.modalTitle, { color: info.colorHex }]}>{info.detailTitle}</Text>
                <Text style={styles.modalBucket}>{bucketRangeLabel(info.severityBucket)}</Text>
                <Text style={[styles.modalConf, { color: info.colorHex }]}>
                  {icdasCodeConfLabel(info.icdasCode, modalSelection.confidence)}
                </Text>
                {info.detailLines.map((line, i) => (
                  <Text key={i} style={styles.modalP}>
                    {line}
                  </Text>

                ))}

                <Text style={styles.modalWarn}>
                  Educational summary only — not definitive diagnosis. Confirm with a dentist.
                </Text>
                <Pressable onPress={() => setModalSelection(null)} style={styles.modalClose} accessibilityRole="button">

                  <Text style={styles.modalCloseText}>Close</Text>

                </Pressable>

              </>
            ) : null}

          </Pressable>

        </Pressable>

      </Modal>

    </ScrollView>

  );

};

const styles = StyleSheet.create({
  root: {

    padding: 20,

    paddingTop: 44,

    paddingBottom: 40,

    backgroundColor: "#0b1220",

  },

  h1: {

    fontSize: 24,

    fontWeight: "700",

    color: "#f8fafc",

  },

  lead: {

    marginTop: 8,

    color: "#94a3b8",

    lineHeight: 20,

    marginBottom: 16,

    fontSize: 14,

  },

  thumbWrap: {

    width: "100%",

    height: 220,

    borderRadius: 12,

    marginBottom: 16,

    backgroundColor: "#111827",

    overflow: "hidden",

  },

  boxOverlay: {

    position: "absolute",

    borderWidth: 2,

    borderRadius: 4,

    backgroundColor: "rgba(15, 23, 42, 0.12)",

  },

  errorBox: {

    backgroundColor: "#450a0a",

    borderColor: "#7f1d1d",

    borderWidth: 1,

    borderRadius: 10,

    padding: 14,

    marginBottom: 16,

  },

  errorTitle: { color: "#fecaca", fontWeight: "700", marginBottom: 6 },

  errorBody: { color: "#fee2e2", lineHeight: 20 },

  empty: {

    padding: 16,

    borderRadius: 10,

    backgroundColor: "#1e293b",

    marginBottom: 16,

  },

  emptyTitle: {

    color: "#e2e8f0",

    fontWeight: "600",

    marginBottom: 8,

    fontSize: 16,

  },

  emptyBody: { color: "#94a3b8", lineHeight: 20, fontSize: 14 },

  chips: {

    flexDirection: "row",

    flexWrap: "wrap",

    gap: 12,

    marginBottom: 20,

  },

  chip: {

    width: "47%",

    borderWidth: 2,

    borderRadius: 12,

    padding: 12,

    backgroundColor: "#111827",

  },

  chipTitle: { fontSize: 17, fontWeight: "700" },

  chipSub: { color: "#cbd5e1", marginTop: 6, fontSize: 14, fontWeight: "500" },

  chipConf: { marginTop: 6, fontSize: 15, fontWeight: "700" },

  newBtn: {

    backgroundColor: "#2563eb",

    paddingVertical: 15,

    borderRadius: 12,

    alignItems: "center",

  },

  newBtnText: { color: "#fff", fontWeight: "600", fontSize: 16 },

  modalBackdrop: {

    flex: 1,

    backgroundColor: "rgba(0,0,0,0.65)",

    justifyContent: "center",

    padding: 20,

  },

  modalCard: {

    backgroundColor: "#1e293b",

    borderRadius: 14,

    padding: 20,

  },

  modalTitle: { fontSize: 20, fontWeight: "700", marginBottom: 6 },

  modalBucket: { color: "#cbd5e1", marginBottom: 8, fontWeight: "500" },

  modalConf: { fontSize: 17, fontWeight: "700", marginBottom: 14 },

  modalP: { color: "#e2e8f0", lineHeight: 22, marginBottom: 10, fontSize: 15 },

  modalWarn: {

    color: "#fbbf24",

    marginTop: 8,

    fontSize: 13,

    lineHeight: 19,

  },

  modalClose: {

    marginTop: 16,

    alignSelf: "flex-end",

    paddingVertical: 10,

    paddingHorizontal: 16,

  },

  modalCloseText: { color: "#93c5fd", fontWeight: "600", fontSize: 16 },

});
