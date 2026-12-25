import { Stack } from "expo-router";

import { CaseDraftProvider } from "@/context/case-draft";
import { VisitAskProvider } from "@/context/visit-ask";

/** The screen this group opens on. */
export const unstable_settings = { anchor: "(tabs)" };

export default function AppLayout() {
  return (
    <CaseDraftProvider>
      <VisitAskProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
        </Stack>
      </VisitAskProvider>
    </CaseDraftProvider>
  );
}
