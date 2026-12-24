import { Stack } from "expo-router";

/** The screen this group opens on. */
export const unstable_settings = { anchor: "set-pin" };

export default function PinLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="set-pin" />
    </Stack>
  );
}
