import { Stack } from "expo-router";

export const unstable_settings = { anchor: "waiting" };

export default function MemberLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="waiting" />
    </Stack>
  );
}
