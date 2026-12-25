import { RefObject, useState } from "react";
import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { ErrorText, Notice } from "@/components/ui/display";
import { useSession } from "@/context/session";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { type NearbyVisit, offerVisit, type Point, withdrawVisit } from "@/services/sathi-visits";
import { visitDayLabel, visitHours, visitSlotLabel } from "@/utils/visit-time";

export function NearbyVisitCard({ visit, here, onChanged }: { visit: NearbyVisit; here: RefObject<Point | null>; onChanged: () => void }) {
  const t = useT();
  const { language } = useSession();
  const { run, busy } = useSubmit();
  const [offered, setOffered] = useState(visit.offered);
  const [error, setError] = useState<string | null>(null);

  function change(action: () => Promise<{ offered: boolean }>) {
    run(async () => {
      setError(null);
      try {
        setOffered((await action()).offered);
      } catch (cause) {
        setError(errorText(t, cause));
        onChanged();
      }
    });
  }

  return (
    <View className="rounded-xl border border-line p-4">
      <AppText size="caption" tone="muted">
        {visit.caseId ?? t.sathiVisit.noMatterYet}
      </AppText>
      <AppText weight="semibold" className="mt-1">
        {t.sathiVisit.km(visit.km)}
      </AppText>
      <AppText size="small" tone="secondary" className="mb-3 mt-1">
        {visitDayLabel(visit.slotStart, language)}, {visitSlotLabel(visit.slotStart, visitHours(visit), language)}
      </AppText>
      <ErrorText message={error} />
      {offered ? (
        <>
          <Notice icon="clock" text={t.sathiVisit.waitingTeam} boxed />
          <TextButton label={t.sathiVisit.takeBack} tone="muted" onPress={() => change(() => withdrawVisit(visit.id))} />
        </>
      ) : (
        <Button
          label={t.sathiVisit.canGo}
          loading={busy}
          onPress={() => {
            const from = here.current;
            if (from) change(() => offerVisit(visit.id, from));
          }}
        />
      )}
    </View>
  );
}
