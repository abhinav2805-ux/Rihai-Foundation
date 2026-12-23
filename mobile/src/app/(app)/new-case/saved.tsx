import { router } from "expo-router";
import { View } from "react-native";

import { Button, TextButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useCaseDraft } from "@/context/case-draft";

/** Steps after the beneficiary details have not been designed yet. */
export default function DraftSaved() {
  const { clear } = useCaseDraft();

  async function discard() {
    await clear();
    router.dismissTo("/home");
  }

  return (
    <Screen header={<BackHeader />}>
      <View className="flex-1 justify-center">
        <EmptyState
          icon="save"
          title="Draft saved on this phone"
          message="Your case has not been submitted. Incident details and the remaining steps are not available yet."
        />
      </View>
      <Button label="Back to Home" onPress={() => router.dismissTo("/home")} />
      <TextButton label="Discard draft" tone="muted" onPress={discard} className="mt-2" />
    </Screen>
  );
}
