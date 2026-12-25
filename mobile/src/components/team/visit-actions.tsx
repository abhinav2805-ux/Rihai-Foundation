import { useState } from "react";
import { View } from "react-native";

import { confirmAction } from "@/components/team/confirm";
import { Button } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/display";
import { TextField } from "@/components/ui/fields";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { changeTeamVisit } from "@/services/team-visits";
import type { TeamVisitDetail } from "@/types/team-visit";

/** Hold, start again or cancel. Hold and cancel need a reason. */
export function VisitActions({ visit, onSaved }: { visit: TeamVisitDetail; onSaved: (next: TeamVisitDetail) => void }) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const held = visit.status === "On hold";

  function change(action: "hold" | "resume" | "cancel", title: string, question: string | null) {
    run(async () => {
      if (question && !(await confirmAction(title, question, t.team.confirm, t.common.cancel))) return;
      setError(null);
      try {
        onSaved(await changeTeamVisit(visit.id, action, action === "resume" ? undefined : reason.trim()));
        setReason("");
      } catch (cause) {
        setError(errorText(t, cause));
      }
    });
  }

  return (
    <View className="mt-6 gap-2">
      {held ? <Button label={t.teamVisit.resume} loading={busy} onPress={() => change("resume", t.teamVisit.resume, null)} /> : null}
      <TextField label={t.teamVisit.reason} value={reason} onChangeText={setReason} maxLength={500} />
      <ErrorText message={error} />
      {held ? null : (
        <Button
          label={t.teamVisit.holdVisit}
          loading={busy}
          disabled={!reason.trim()}
          onPress={() => change("hold", t.teamVisit.holdVisit, t.teamVisit.holdAsk)}
        />
      )}
      <Button
        label={t.teamVisit.cancelVisit}
        variant="inverse"
        className="border border-line"
        disabled={!reason.trim() || busy}
        onPress={() => change("cancel", t.teamVisit.cancelVisit, t.teamVisit.cancelAsk)}
      />
    </View>
  );
}
