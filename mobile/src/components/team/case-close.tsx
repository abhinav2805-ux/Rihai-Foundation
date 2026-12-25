import { useState } from "react";
import { View } from "react-native";

import { confirmAction } from "@/components/team/confirm";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/fields";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { patchTeamCase } from "@/services/team";
import type { TeamCaseDetail } from "@/types/team";

function ActionError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <AppText size="small" tone="danger" className="mb-2">
      {message}
    </AppText>
  );
}

export function CaseClose({ data, onSaved }: { data: TeamCaseDetail; onSaved: () => void }) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const info = data.caseInfo;

  function patch(body: Record<string, unknown>) {
    run(async () => {
      setError(null);
      try {
        await patchTeamCase(info.id, body);
        onSaved();
      } catch (cause) {
        setError(errorText(t, cause));
      }
    });
  }

  return (
    <View>
      <Button
        label={info.isTest ? t.team.unmarkTest : t.team.markTest}
        variant="inverse"
        className="mt-2"
        onPress={() => patch({ isTest: !info.isTest })}
      />
      <TextField label={t.team.closeReason} value={reason} onChangeText={setReason} />
      <ActionError message={error} />
      <View className="mt-2 gap-2">
        <Button
          label={t.team.closeCase}
          disabled={!reason.trim()}
          loading={busy}
          onPress={() =>
            run(async () => {
              if (!(await confirmAction(t.team.closeCase, t.team.confirmClose, t.team.confirm, t.common.cancel))) return;
              setError(null);
              try {
                await patchTeamCase(info.id, { status: "Closed", closeReason: reason.trim() });
                onSaved();
              } catch (cause) {
                setError(errorText(t, cause));
              }
            })
          }
        />
        <Button
          label={t.team.declineCase}
          variant="inverse"
          disabled={!reason.trim()}
          onPress={() =>
            run(async () => {
              if (!(await confirmAction(t.team.declineCase, t.team.confirmDecline, t.team.confirm, t.common.cancel))) return;
              setError(null);
              try {
                await patchTeamCase(info.id, { status: "Declined", closeReason: reason.trim() });
                onSaved();
              } catch (cause) {
                setError(errorText(t, cause));
              }
            })
          }
        />
      </View>
    </View>
  );
}
