import React from "react";
import { ActivityIndicator, Image, StyleSheet, Text, View } from "react-native";

import { SPLASH_BRAND_BG, splashLogoSource } from "../constants/brand";

export interface BrandedLoadingViewProps {
  message?: string;
  submessage?: string;
  showSpinner?: boolean;
}

export const BrandedLoadingView = ({
  message,
  submessage,
  showSpinner = true,
}: BrandedLoadingViewProps): React.ReactElement => (
  <View style={styles.root} accessibilityRole="progressbar">
    <Image
      source={splashLogoSource}
      style={styles.logo}
      resizeMode="contain"
      accessibilityIgnoresInvertColors
      accessibilityLabel="CaviSee"
    />
    {showSpinner ? <ActivityIndicator size="large" color="#ffffff" style={styles.spinner} /> : null}
    {message ? <Text style={styles.message}>{message}</Text> : null}
    {submessage ? <Text style={styles.sub}>{submessage}</Text> : null}
  </View>
);

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: SPLASH_BRAND_BG,
    padding: 28,
  },
  logo: {
    width: "72%",
    maxWidth: 300,
    height: 220,
  },
  spinner: {
    marginTop: 28,
  },
  message: {
    marginTop: 20,
    fontSize: 18,
    fontWeight: "600",
    color: "#ffffff",
    textAlign: "center",
  },
  sub: {
    marginTop: 10,
    color: "rgba(255,255,255,0.92)",
    textAlign: "center",
    lineHeight: 20,
    fontSize: 14,
    maxWidth: 320,
  },
});
