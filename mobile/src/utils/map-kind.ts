import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";

export const MAP_PAGE_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_PAGE_KEY ?? "";

/**
 * How this build shows a map.
 * - `native`: the phone's own map view. Expo Go brings its key. An Android build needs GOOGLE_MAPS_ANDROID_KEY,
 *   and closes with an error if the view opens without one.
 * - `page`: Google Maps on a page inside the app, for test builds with only a Maps Demo Key.
 * - `none`: no key at all. The screens say the place in words.
 */
function mapKind(): "native" | "page" | "none" {
  const inExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
  const hasAndroidKey = Constants.expoConfig?.extra?.androidMapKey === true;
  if (Platform.OS !== "android" || inExpoGo || hasAndroidKey) return "native";
  return MAP_PAGE_KEY ? "page" : "none";
}

export const MAP_KIND = mapKind();
