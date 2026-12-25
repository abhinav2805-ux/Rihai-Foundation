import { Stack } from "expo-router";

import { CaseDraftProvider } from "@/context/case-draft";
import { NewCaseStartProvider } from "@/context/new-case-start";
import { VisitAskProvider } from "@/context/visit-ask";

/** The screen this group opens on. */
export const unstable_settings = { anchor: "(tabs)" };

export default function AppLayout() {
  return (
    <CaseDraftProvider>
      <VisitAskProvider>
        <NewCaseStartProvider>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
          </Stack>
        </NewCaseStartProvider>
      </VisitAskProvider>
    </CaseDraftProvider>
  );
}
