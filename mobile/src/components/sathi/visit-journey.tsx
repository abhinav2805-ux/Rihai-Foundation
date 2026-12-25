import { useState } from "react";
import { View } from "react-native";

import { Arrive } from "@/components/sathi/arrive";
import { CannotGo } from "@/components/sathi/cannot-go";
import { CodeEntry } from "@/components/sathi/code-entry";
import { OnTheWay } from "@/components/sathi/on-the-way";
import { VisitWork } from "@/components/sathi/visit-work";
import { Button } from "@/components/ui/button";
import { ErrorText, Notice } from "@/components/ui/display";
import { useSession } from "@/context/session";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { leaveForVisit, type MyVisit } from "@/services/sathi-visits";
import { visitClock, visitDayLabel } from "@/utils/visit-time";

/** The one thing to do now, for each step of the journey. */
export function VisitJourney({ visit, onChanged, onReleased }: { visit: MyVisit; onChanged: () => void; onReleased: () => void }) {
  const t = useT();
  const { language } = useSession();
  const { run, busy } = useSubmit();
  const [error, setError] = useState<string | null>(null);

  function leave() {
    run(async () => {
      setError(null);
      try {
        await leaveForVisit(visit.id);
      } catch (cause) {
        setError(errorText(t, cause));
      }
      onChanged();
    });
  }

  if (visit.status === "On hold") return <Notice icon="pause" text={t.sathiVisit.onHold} boxed />;
  if (visit.status === "Arrived") {
    if (visit.codeVerified) return <VisitWork visit={visit} onDone={onChanged} />;
    return <CodeEntry visitId={visit.id} onVerified={onChanged} />;
  }
  if (visit.status === "On the way") {
    return (
      <View>
        <OnTheWay visit={visit} />
        <Arrive visitId={visit.id} onArrived={onChanged} />
        <CannotGo visitId={visit.id} onReleased={onReleased} />
      </View>
    );
  }
  if (visit.status === "Done") return <Notice icon="check-circle" text={t.sathiVisit.thanks} boxed />;
  if (visit.status !== "Accepted") return <Notice icon="info" text={t.sathiVisit.gone} boxed />;

  const early = new Date(visit.leaveFrom).getTime() > Date.now();
  const from = `${visitDayLabel(visit.leaveFrom, language)}, ${visitClock(visit.leaveFrom, language)}`;
  return (
    <View className="gap-3">
      {early ? <Notice icon="clock" text={t.sathiVisit.leaveFrom(from)} boxed /> : null}
      <ErrorText message={error} />
      <Button label={t.sathiVisit.leave} icon="navigation" loading={busy} disabled={early} onPress={leave} />
      <CannotGo visitId={visit.id} onReleased={onReleased} />
    </View>
  );
}
