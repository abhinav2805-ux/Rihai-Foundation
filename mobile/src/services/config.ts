import Constants from "expo-constants";

/**
 * On a phone "localhost" is the phone itself, so in development fall back to
 * the machine that is serving the app through Expo.
 */
function resolveApiUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  return `http://${host ?? "localhost"}:5000/api`;
}

export const API_URL = resolveApiUrl();

/**
 * Lets you click through the app before the backend exists: sign-in and saving
 * succeed locally and lists come back empty. Never active in release builds.
 */
export const PREVIEW_MODE = __DEV__ && process.env.EXPO_PUBLIC_PREVIEW_MODE === "true";
