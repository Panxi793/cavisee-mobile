import { Buffer } from "buffer";

import React from "react";

import { StatusBar } from "expo-status-bar";

import { SafeAreaProvider } from "react-native-safe-area-context";

import { RootNavigator } from "./src/navigation/root-navigator";

(globalThis as Record<string, unknown>).Buffer ??= Buffer;

export default function App(): React.ReactElement {

  return (

    <SafeAreaProvider>

      <RootNavigator />

      <StatusBar style="light" />

    </SafeAreaProvider>

  );

}
