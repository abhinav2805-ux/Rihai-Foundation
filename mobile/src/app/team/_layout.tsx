import { Stack } from "expo-router";

export const unstable_settings = { anchor: "(tabs)" };

export default function TeamLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="language" />
      <Stack.Screen name="donations" />
      <Stack.Screen name="messages" />
      <Stack.Screen name="member/[id]" />
      <Stack.Screen name="case/[id]" />
      <Stack.Screen name="case/new" />
      <Stack.Screen name="training" />
      <Stack.Screen name="visits" />
      <Stack.Screen name="visit/[id]" />
      <Stack.Screen name="enquiry/[id]" />
      <Stack.Screen name="enquiry/new" />
    </Stack>
  );
}
