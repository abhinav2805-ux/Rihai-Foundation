import { useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { ErrorText, Notice } from "@/components/ui/display";
import { TextField } from "@/components/ui/fields";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, type Messages, useT } from "@/i18n";
import { checkVisitCode, type CodeCheck } from "@/services/sathi-visits";

const CODE_LENGTH = 6;

function problemText(t: Messages, result: CodeCheck) {
  if (result.state === "locked") return t.sathiVisit.codeLocked;
  if (result.state === "expired") return t.sathiVisit.codeExpired;
  return t.sathiVisit.codeWrong(result.triesLeft ?? 0);
}

/** The Seva Sathi types the code that the family reads out at the door. */
export function CodeEntry({ visitId, onVerified }: { visitId: string; onVerified: () => void }) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  function check() {
    run(async () => {
      setError(null);
      try {
        const result = await checkVisitCode(visitId, code);
        if (result.verified) onVerified();
        else setError(problemText(t, result));
      } catch (cause) {
        setError(errorText(t, cause));
      }
      setCode("");
    });
  }

  return (
    <View className="gap-3">
      <Notice icon="key" text={t.sathiVisit.atDoor} boxed />
      <TextField
        label={t.sathiVisit.codeLabel}
        value={code}
        onChangeText={(text) => setCode(text.replace(/\D/g, ""))}
        keyboardType="number-pad"
        maxLength={CODE_LENGTH}
      />
      <ErrorText message={error} />
      <Button label={t.sathiVisit.codeCheck} loading={busy} disabled={code.length !== CODE_LENGTH} onPress={check} />
    </View>
  );
}
