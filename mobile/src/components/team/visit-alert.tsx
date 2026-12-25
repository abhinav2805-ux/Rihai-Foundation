import { useState } from "react";
import { Linking, View } from "react-native";

import { confirmAction } from "@/components/team/confirm";
import { Button } from "@/components/ui/button";
import { ErrorText, Notice } from "@/components/ui/display";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { changeTeamVisit } from "@/services/team-visits";
import type { TeamVisitDetail } from "@/types/team-visit";
import { openInMaps } from "@/utils/open-map";

/** A Seva Sathi pressed the help button and nobody has dealt with it yet. */
export function VisitAlert({ visit, onSaved }: { visit: TeamVisitDetail; onSaved: (next: TeamVisitDetail) => void }) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [error, setError] = useState<string | null>(null);
  const alert = visit.alert;
  if (!alert) return null;
  const { lat, lng } = alert;

  function handled() {
    run(async () => {
      if (!(await confirmAction(t.teamVisit.handled, t.teamVisit.handledAsk, t.team.confirm, t.common.cancel))) return;
      setError(null);
      try {
        onSaved(await changeTeamVisit(visit.id, "help-handled"));
      } catch (cause) {
        setError(errorText(t, cause));
      }
    });
  }

  return (
    <View className="mb-5 gap-3 rounded-xl border-2 border-danger p-4">
      <Notice icon="alert-triangle" text={t.teamVisit.helpNote} />
      {visit.sathiPhone ? (
        <Button label={t.teamVisit.callSathi} icon="phone-call" onPress={() => void Linking.openURL(`tel:+91${visit.sathiPhone}`)} />
      ) : null}
      {lat !== null && lng !== null ? (
        <Button label={t.teamVisit.seePlace} icon="map" variant="inverse" className="border border-ink" onPress={() => void openInMaps(lat, lng)} />
      ) : null}
      <Button label={t.teamVisit.handled} variant="inverse" className="border border-line" loading={busy} onPress={handled} />
      <ErrorText message={error} />
    </View>
  );
}
