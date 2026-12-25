import { useState } from "react";
import { View } from "react-native";

import { HelpContacts } from "@/components/help-contacts";
import { confirmAction } from "@/components/team/confirm";
import { Button } from "@/components/ui/button";
import { ErrorText, Notice } from "@/components/ui/display";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { askForVisitHelp } from "@/services/sathi-visits";
import { currentVisitPin } from "@/services/visit-location";

/** Tells the team. It never waits for a position, and never promises that someone will come. */
export function VisitHelp({ visitId }: { visitId: string }) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function ask() {
    run(async () => {
      if (!(await confirmAction(t.sathiVisit.help, t.sathiVisit.helpAsk, t.sathiVisit.help, t.common.cancel))) return;
      setError(null);
      try {
        await askForVisitHelp(visitId, {});
        setSent(true);
      } catch (cause) {
        setError(errorText(t, cause));
        return;
      }
      // The place follows when the phone finds it.
      currentVisitPin()
        .then(({ lat, lng }) => askForVisitHelp(visitId, { lat, lng }))
        .catch(() => undefined);
    });
  }

  return (
    <View className="mt-8 gap-3 border-t border-line pt-5">
      <Button label={t.sathiVisit.help} icon="alert-triangle" variant="inverse" className="border border-danger" loading={busy} onPress={ask} />
      {sent ? <Notice icon="check-circle" text={t.sathiVisit.helpSent} boxed /> : null}
      <ErrorText message={error} />
      <HelpContacts />
    </View>
  );
}
