import { Stack } from "expo-router";

export const unstable_settings = { anchor: "home" };

/** Waiting lives in this group, so the layout must still render when approval is pending. */
export default function MemberLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="home" />
      <Stack.Screen name="waiting" />
      <Stack.Screen name="case/[id]" />
      <Stack.Screen name="training/index" />
      <Stack.Screen name="training/day/[day]" />
      <Stack.Screen name="training/test/[no]" />
      <Stack.Screen name="sathi-visits/nearby" />
      <Stack.Screen name="sathi-visits/[id]" />
    </Stack>
  );
}
