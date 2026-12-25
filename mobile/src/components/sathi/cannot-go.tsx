import { useState } from "react";
import { View } from "react-native";

import { ReasonBox } from "@/components/sathi/reason-box";
import { TextButton } from "@/components/ui/button";
import { AppText } from "@/components/ui/app-text";
import { ErrorText } from "@/components/ui/display";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { cannotGoToVisit } from "@/services/sathi-visits";

export function CannotGo({ visitId, onReleased }: { visitId: string; onReleased: () => void }) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function send(reason: string) {
    run(async () => {
      setError(null);
      try {
        await cannotGoToVisit(visitId, reason);
        onReleased();
      } catch (cause) {
        setError(errorText(t, cause));
      }
    });
  }

  if (!open) return <TextButton label={t.sathiVisit.cannotGo} tone="muted" onPress={() => setOpen(true)} className="mt-2" />;
  return (
    <View className="mt-4">
      <AppText size="small" tone="secondary" className="mb-3">
        {t.sathiVisit.cannotAsk}
      </AppText>
      <ErrorText message={error} />
      <ReasonBox label={t.sathiVisit.cannotWhy} action={t.sathiVisit.cannotGo} busy={busy} onSend={send} />
    </View>
  );
}
