import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import * as ImagePicker from "expo-image-picker";
import React from "react";

import { Pressable, StyleSheet, Text, View } from "react-native";

import type { RootStackParamList } from "../navigation/types";

export type CaptureScreenProps = NativeStackScreenProps<RootStackParamList, "Capture">;

export const CaptureScreen = ({ navigation }: CaptureScreenProps): React.ReactElement => {
  const pickGallery = async (): Promise<void> => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 1,
    });
    if (!res.canceled && res.assets[0]) {

      const a = res.assets[0];

      navigation.navigate("Preview", {

        uri: a.uri,

        width: a.width,

        height: a.height,

      });

    }

  };

  const openCameraPath = (): void => {
    navigation.navigate("CameraGuide");

  };

  return (
    <View style={styles.root} accessibilityLabel="Choose image source">
      <Text style={styles.h1}>Analyze a photo</Text>
      <Text style={styles.lead}>
        Pick an existing intraoral image or take a new one. The model runs entirely on this device after you confirm the
        crop.
      </Text>

      <Pressable onPress={pickGallery} style={[styles.btn, styles.btnSecondary]} accessibilityRole="button">

        <Text style={styles.btnSecondaryText}>Upload from gallery</Text>

      </Pressable>

      <Pressable onPress={openCameraPath} style={[styles.btn, styles.btnPrimary]} accessibilityRole="button">

        <Text style={styles.btnPrimaryText}>Take photo with camera</Text>

      </Pressable>
    </View>

  );

};

const styles = StyleSheet.create({
  root: {

    flex: 1,

    padding: 24,

    paddingTop: 48,

    backgroundColor: "#0b1220",

  },

  h1: {

    fontSize: 24,

    fontWeight: "700",

    color: "#f1f5f9",

    marginBottom: 12,

  },

  lead: {

    color: "#cbd5e1",

    lineHeight: 21,

    marginBottom: 28,

    fontSize: 15,

  },

  btn: {

    paddingVertical: 16,

    borderRadius: 12,

    alignItems: "center",

    marginBottom: 14,

  },

  btnPrimary: {

    backgroundColor: "#2563eb",

  },

  btnPrimaryText: {

    color: "#fff",

    fontWeight: "600",

    fontSize: 16,

  },

  btnSecondary: {

    borderWidth: 2,

    borderColor: "#475569",

    backgroundColor: "#1e293b",

  },

  btnSecondaryText: {

    color: "#e2e8f0",

    fontWeight: "600",

    fontSize: 16,

  },

});
