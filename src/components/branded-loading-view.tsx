import React from "react";
import { ActivityIndicator, Image, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { brandLogoSource, SPLASH_BRAND_BG } from "../constants/brand";

export interface BrandedLoadingViewProps {
  message?: string;
  submessage?: string;
  showSpinner?: boolean;
}

export const BrandedLoadingView = ({
  message,
  submessage,
  showSpinner = true,
}: BrandedLoadingViewProps): React.ReactElement => {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const logoSize = Math.min(screenW * 0.82, screenH * 0.32, 480);

  return (
  <View style={styles.root} accessibilityRole="progressbar">
    <Image
      source={brandLogoSource}
      style={{ width: logoSize, height: logoSize }}
      resizeMode="contain"
      accessibilityIgnoresInvertColors
      accessibilityLabel="CaviSee"
    />
    {showSpinner ? <ActivityIndicator size="large" color="#ffffff" style={styles.spinner} /> : null}
    {message ? <Text style={styles.message}>{message}</Text> : null}
    {submessage ? <Text style={styles.sub}>{submessage}</Text> : null}
  </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: SPLASH_BRAND_BG,
    padding: 28,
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
