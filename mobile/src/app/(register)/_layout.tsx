import { Stack } from "expo-router";

/** The screen this group opens on. */
export const unstable_settings = { anchor: "terms" };

export default function RegisterLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="terms" />
    </Stack>
  );
}
