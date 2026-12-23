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
