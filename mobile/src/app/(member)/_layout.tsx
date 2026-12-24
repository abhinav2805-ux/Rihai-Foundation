import { Redirect, Stack } from "expo-router";

import { useSession } from "@/context/session";

export const unstable_settings = { anchor: "home" };

export default function MemberLayout() {
  const { session } = useSession();
  if (session?.approval !== "approved") return <Redirect href="/waiting" />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="home" />
      <Stack.Screen name="waiting" />
      <Stack.Screen name="case/[id]" />
    </Stack>
  );
}
