import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import React from "react";

import { CameraGuideScreen } from "../screens/camera-guide-screen";
import { CaptureScreen } from "../screens/capture-screen";
import { AnalyzingScreen } from "../screens/analyzing-screen";
import { PreviewScreen } from "../screens/preview-screen";
import { ResultsScreen } from "../screens/results-screen";
import { SplashScreen } from "../screens/splash-screen";

import type { RootStackParamList } from "./types";

const Stack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator = (): React.ReactElement => {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerStyle: { backgroundColor: "#0b1220" },
          headerTintColor: "#e2e8f0",

          contentStyle: { backgroundColor: "#0b1220" },

        }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Capture" component={CaptureScreen} options={{ title: "Capture" }} />
        <Stack.Screen name="CameraGuide" component={CameraGuideScreen} options={{ title: "Camera tips" }} />
        <Stack.Screen name="Preview" component={PreviewScreen} options={{ title: "Confirm image" }} />
        <Stack.Screen name="Analyzing" component={AnalyzingScreen} options={{ headerShown: false }} />

        <Stack.Screen name="Results" component={ResultsScreen} options={{ title: "Screening output" }} />

      </Stack.Navigator>

    </NavigationContainer>

  );

};
