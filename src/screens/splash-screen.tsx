import AsyncStorage from "@react-native-async-storage/async-storage";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { BrandedLoadingView } from "../components/branded-loading-view";
import { DISCLAIMER_STORAGE_KEY } from "../constants/config";
import type { RootStackParamList } from "../navigation/types";

export type SplashScreenProps = NativeStackScreenProps<RootStackParamList, "Splash">;

export const SplashScreen = ({ navigation }: SplashScreenProps): React.ReactElement => {
  const [loading, setLoading] = useState(true);
  const [showFullDisclaimer, setShowFullDisclaimer] = useState(false);

  useEffect(() => {
    let alive = true;

    (async () => {
      const v = await AsyncStorage.getItem(DISCLAIMER_STORAGE_KEY);
      if (!alive) return;
      if (v === "yes") {
        navigation.replace("Capture");
        return;
      }
      setLoading(false);
    })();

    return () => {

      alive = false;

    };

  }, [navigation]);

  const accept = useCallback(async () => {

    await AsyncStorage.setItem(DISCLAIMER_STORAGE_KEY, "yes");

    navigation.replace("Capture");

  }, [navigation]);

  if (loading) {
    return <BrandedLoadingView />;
  }

  return (
    <ScrollView contentContainerStyle={styles.scroll} accessibilityLabel="Disclaimer screen">
      <Text style={styles.title}>CaviSee</Text>
      <Text style={styles.subtitle}>On-device screening helper (thesis prototype)</Text>

      <View style={styles.banner}>
        <Text style={styles.bannerText}>
          Not a medical device.{"\n\n"}
          This application does not diagnose disease and does not replace examination by a dentist or other qualified
          clinician. AI outputs can be wrong — including missed lesions and severity mistakes. Always consult a dentist
          for diagnosis and treatment decisions.
        </Text>
      </View>

      {!showFullDisclaimer ? (
        <Pressable onPress={() => setShowFullDisclaimer(true)} style={styles.secondaryBtn}>
          <Text style={styles.secondaryBtnText}>Show full privacy & limitations</Text>

        </Pressable>
      ) : (
        <Text style={styles.small}>
          Photos are processed on your device only for this demo build. Do not use this app as your only source of oral
          health guidance. If you have pain, swelling, or fever, seek urgent care.
        </Text>
      )}

      <Pressable onPress={accept} style={styles.primaryBtn} accessibilityRole="button">

        <Text style={styles.primaryBtnText}>I understand — continue</Text>

      </Pressable>
    </ScrollView>
  );

};

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    padding: 24,

    paddingTop: 48,

    backgroundColor: "#0b1220",
  },

  title: {

    fontSize: 26,

    fontWeight: "700",

    color: "#eef3fb",

    marginBottom: 8,

  },

  subtitle: {

    fontSize: 15,

    color: "#94a3b8",

    marginBottom: 24,

  },

  banner: {

    backgroundColor: "#1e293b",

    borderRadius: 12,

    padding: 16,

    borderWidth: 1,

    borderColor: "#334155",

    marginBottom: 16,

  },

  bannerText: {

    color: "#e2e8f0",

    lineHeight: 22,

    fontSize: 15,

  },

  small: {

    color: "#94a3b8",

    fontSize: 13,

    lineHeight: 19,

    marginBottom: 24,

  },

  primaryBtn: {

    backgroundColor: "#2563eb",

    paddingVertical: 16,

    borderRadius: 12,

    alignItems: "center",

    marginTop: 8,

  },

  primaryBtnText: {

    color: "#fff",

    fontSize: 16,

    fontWeight: "600",

  },

  secondaryBtn: {

    paddingVertical: 12,

    marginBottom: 8,

  },

  secondaryBtnText: {

    color: "#93c5fd",

    fontSize: 14,

    textDecorationLine: "underline",

  },

});
