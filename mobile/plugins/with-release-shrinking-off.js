const { withGradleProperties } = require("expo/config-plugins");

/**
 * Turns off code shrinking (R8) in Android release builds.
 * Expo SDK 58 turns it on. It then removes a constructor that WorkManager, which comes with react-native-maps 1.29,
 * needs at launch, and the APK closes before any screen shows. Expo Go and debug builds are not affected.
 * Remove this when react-native-maps ships a fix: https://github.com/react-native-maps/react-native-maps/issues/6044
 */
const OFF = ["android.enableMinifyInReleaseBuilds", "android.enableShrinkResourcesInReleaseBuilds"];

module.exports = (config) =>
  withGradleProperties(config, (mod) => {
    mod.modResults = [
      ...mod.modResults.filter((item) => item.type !== "property" || !OFF.includes(item.key)),
      ...OFF.map((key) => ({ type: "property", key, value: "false" })),
    ];
    return mod;
  });
