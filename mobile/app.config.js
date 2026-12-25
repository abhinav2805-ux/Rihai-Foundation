const MAPS = "react-native-maps";

/** app.json with the Google Maps key added. The key comes from the environment and is never committed. */
module.exports = ({ config }) => {
  const key = process.env.GOOGLE_MAPS_ANDROID_KEY;

  // Without a key the installed Android app has no map. Expo Go brings its own, so testing there needs none.
  if (!key && process.env.EAS_BUILD_PLATFORM === "android") {
    throw new Error("GOOGLE_MAPS_ANDROID_KEY is not set for this build.");
  }
  if (!key) return config;

  return {
    ...config,
    plugins: config.plugins.map((plugin) => (plugin === MAPS ? [MAPS, { androidGoogleMapsApiKey: key }] : plugin)),
  };
};
