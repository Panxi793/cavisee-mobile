import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React from "react";

import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import type { RootStackParamList } from "../navigation/types";

export type PreviewScreenProps = NativeStackScreenProps<RootStackParamList, "Preview">;

export const PreviewScreen = ({ navigation, route }: PreviewScreenProps): React.ReactElement => {
  const { uri } = route.params;

  return (
    <View style={styles.root} accessibilityLabel="Preview photo">
      <Text style={styles.h1}>Preview</Text>
      <Text style={styles.lead}>Retake or pick another image if framing or focus is poor.</Text>

      <Image source={{ uri }} style={styles.image} resizeMode="contain" accessibilityIgnoresInvertColors />

      <View style={styles.row}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={[styles.rowBtn, styles.outline]}
          accessibilityRole="button"
        >
          <Text style={styles.outlineText}>Choose another</Text>

        </Pressable>

        <Pressable
          onPress={() => navigation.replace("Capture")}
          style={[styles.rowBtn, styles.outline]}
          accessibilityRole="button"
        >
          <Text style={styles.outlineText}>Start over</Text>

        </Pressable>

      </View>

      <Pressable
        onPress={() => navigation.navigate("Analyzing", { uri })}
        style={[styles.analyzeBtn, styles.primary]}
        accessibilityRole="button"
      >
        <Text style={styles.primaryText}>Analyze</Text>

      </Pressable>

    </View>

  );

};

const styles = StyleSheet.create({
  root: {

    flex: 1,

    backgroundColor: "#0b1220",

    padding: 20,

    paddingTop: 40,

  },

  h1: {

    fontSize: 22,

    fontWeight: "700",

    color: "#f8fafc",

    marginBottom: 8,

  },

  lead: {

    color: "#94a3b8",

    marginBottom: 16,

    fontSize: 14,

    lineHeight: 20,

  },

  image: {

    flex: 1,

    width: "100%",

    borderRadius: 12,

    backgroundColor: "#111827",

    marginBottom: 16,

  },

  row: {

    flexDirection: "row",

    gap: 10,

    marginBottom: 12,

  },

  rowBtn: {

    flex: 1,

    paddingVertical: 14,

    borderRadius: 10,

    alignItems: "center",

  },

  analyzeBtn: {

    alignSelf: "stretch",

    paddingVertical: 11,

    borderRadius: 10,

    alignItems: "center",

  },

  outline: {

    borderWidth: 1,

    borderColor: "#475569",

  },

  outlineText: {

    color: "#e2e8f0",

    fontWeight: "500",

  },

  primary: {

    backgroundColor: "#16a34a",

  },

  primaryText: {

    color: "#fff",

    fontWeight: "700",

    fontSize: 16,

  },

});
