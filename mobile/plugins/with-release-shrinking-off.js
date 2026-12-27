const { withGradleProperties } = require("expo/config-plugins");

/**
 * Turns off code shrinking (R8) in Android release builds.
 * Expo SDK 58 turns it on, and it once removed code that a native library needed at launch: the APK closed before any
 * screen showed. Expo Go and debug builds never shrink, so they cannot show that. Try a release APK before removing this.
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
