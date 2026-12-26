// Adds the Google Maps key from the environment to app.json, so the key is never committed.
// Set GOOGLE_MAPS_ANDROID_KEY in mobile/.env, or as an EAS environment variable for cloud builds.
// Expo Go brings its own key, so this is only needed for the APK and the Play Store build.
module.exports = ({ config }) => {
  const androidKey = process.env.GOOGLE_MAPS_ANDROID_KEY;
  if (!androidKey) return config;
  return {
    ...config,
    plugins: config.plugins.map((plugin) =>
      plugin === "react-native-maps" ? ["react-native-maps", { androidGoogleMapsApiKey: androidKey }] : plugin
    ),
  };
};
