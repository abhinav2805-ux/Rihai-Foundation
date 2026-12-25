import { useState } from "react";
import { View } from "react-native";

import { ReasonBox } from "@/components/sathi/reason-box";
import { confirmAction } from "@/components/team/confirm";
import { Button } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/display";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { finishVisit } from "@/services/sathi-visits";

export function FinishVisit({ visitId, hasPapers, onDone }: { visitId: string; hasPapers: boolean; onDone: () => void }) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [error, setError] = useState<string | null>(null);

  function finish(reason?: string) {
    run(async () => {
      if (!(await confirmAction(t.sathiVisit.finish, t.sathiVisit.finishAsk, t.sathiVisit.finish, t.common.cancel))) return;
      setError(null);
      try {
        await finishVisit(visitId, reason);
        onDone();
      } catch (cause) {
        setError(errorText(t, cause));
      }
    });
  }

  return (
    <View className="mt-8 border-t border-line pt-5">
      <ErrorText message={error} />
      {hasPapers ? (
        <Button label={t.sathiVisit.finish} icon="check" loading={busy} onPress={() => finish()} />
      ) : (
        <ReasonBox label={t.sathiVisit.finishNoPapers} action={t.sathiVisit.finish} busy={busy} onSend={finish} />
      )}
    </View>
  );
}
