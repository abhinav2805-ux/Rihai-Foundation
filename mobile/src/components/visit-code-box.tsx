import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { TextButton } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/display";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { type HomeVisit, newVisitCode } from "@/services/visits";
import { colors } from "@/theme/colors";

/** A lock until the Seva Sathi arrives, then the code. After it is used the box is gone. */
export function VisitCodeBox({ visit, onChanged }: { visit: HomeVisit; onChanged: () => void }) {
  const t = useT();
  const { run } = useSubmit();
  const [error, setError] = useState<string | null>(null);
  const old = visit.codeState === "expired" || visit.codeState === "locked";
  const text = visit.code ? t.family.visitCodeGive : old ? t.family.visitCodeOld : t.family.visitCodeWait;

  function renew() {
    run(async () => {
      setError(null);
      try {
        await newVisitCode(visit.id);
      } catch (cause) {
        setError(errorText(t, cause));
      }
      onChanged();
    });
  }

  return (
    <View className="mt-4 rounded-lg bg-subtle p-4">
      {visit.code ? (
        <AppText size="display" tone="ink" className="tracking-widest">
          {visit.code}
        </AppText>
      ) : (
        <Feather name="lock" size={18} color={colors.ink} />
      )}
      <AppText size="small" className="mt-2">
        {text}
      </AppText>
      {visit.codeState ? <TextButton label={t.family.visitCodeNew} icon="refresh-cw" underline onPress={renew} className="mt-2" /> : null}
      <ErrorText message={error} />
    </View>
  );
}
