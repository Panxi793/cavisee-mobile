import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import * as ImagePicker from "expo-image-picker";
import React from "react";

import { Pressable, ScrollView, StyleSheet, Text } from "react-native";

import type { RootStackParamList } from "../navigation/types";

export type CameraGuideScreenProps = NativeStackScreenProps<RootStackParamList, "CameraGuide">;

export const CameraGuideScreen = ({ navigation }: CameraGuideScreenProps): React.ReactElement => {
  const launchCamera = async (): Promise<void> => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return;

    const res = await ImagePicker.launchCameraAsync({

      mediaTypes: ImagePicker.MediaTypeOptions.Images,

      quality: 1,

    });

    if (!res.canceled && res.assets[0]) {

      const a = res.assets[0];

      navigation.replace("Preview", { uri: a.uri, width: a.width, height: a.height });

    }

  };

  return (
    <ScrollView contentContainerStyle={styles.root} accessibilityLabel="Camera instructions">
      <Text style={styles.h1}>Tips for a usable photo</Text>
      <Bullet text="Use flash or bright, even lighting — the model was trained on smartphone intraoral images with consistent illumination." />
      <Bullet text="Hold steady; avoid motion blur. Brace the phone or elbows if needed." />
      <Bullet text="Fill the frame with the tooth surface of interest; avoid heavy shadows from the lip or finger." />
      <Bullet text="If possible, dry the surface gently before capture (early enamel changes are easier to see dry in clinical scoring)." />
      <Bullet text="Inspect the preview: retake if the image is out of focus." />

      <Pressable onPress={launchCamera} style={styles.primary} accessibilityRole="button">

        <Text style={styles.primaryText}>Open camera</Text>

      </Pressable>

      <Pressable onPress={() => navigation.goBack()} style={styles.secondary} accessibilityRole="button">

        <Text style={styles.secondaryText}>Back</Text>

      </Pressable>

    </ScrollView>

  );

};

const Bullet = ({ text }: { text: string }): React.ReactElement => (
  <Text style={styles.bullet}>
    • {text}
  </Text>

);

const styles = StyleSheet.create({
  root: {

    padding: 24,

    paddingTop: 44,

    paddingBottom: 48,

    backgroundColor: "#0b1220",

  },

  h1: {

    fontSize: 22,

    fontWeight: "700",

    color: "#f8fafc",

    marginBottom: 16,

  },

  bullet: {

    color: "#cbd5e1",

    fontSize: 15,

    lineHeight: 23,

    marginBottom: 12,

  },

  primary: {

    marginTop: 24,

    backgroundColor: "#2563eb",

    paddingVertical: 15,

    borderRadius: 12,

    alignItems: "center",

  },

  primaryText: {

    color: "#fff",

    fontWeight: "600",

    fontSize: 16,

  },

  secondary: {

    marginTop: 12,

    alignItems: "center",

    padding: 12,

  },

  secondaryText: {

    color: "#93c5fd",

    fontSize: 15,

  },

});
