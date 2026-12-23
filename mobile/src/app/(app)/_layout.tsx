import { Stack } from "expo-router";

import { CaseDraftProvider } from "@/context/case-draft";

/** The screen this group opens on. */
export const unstable_settings = { anchor: "(tabs)" };

export default function AppLayout() {
  return (
    <CaseDraftProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
      </Stack>
    </CaseDraftProvider>
  );
}
