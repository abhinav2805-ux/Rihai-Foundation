import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect } from "react";
import { AppState } from "react-native";

import { VisitHelp } from "@/components/sathi/visit-help";
import { VisitJourney } from "@/components/sathi/visit-journey";
import { VisitPlace } from "@/components/sathi/visit-place";
import { ListState, PageIntro } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useRemoteList } from "@/hooks/use-remote-list";
import { useT } from "@/i18n";
import { ApiError } from "@/services/api";
import { getMyVisit } from "@/services/sathi-visits";
import { sathiVisitStatus } from "@/utils/sathi-visit";

const CHECK_EVERY_MS = 15_000;
const RUNNING = ["Accepted", "On the way", "Arrived"];

export default function SathiVisitScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(async () => {
    try {
      return [await getMyVisit(id)];
    } catch (cause) {
      // The team gave it to someone else, or it was released.
      if (cause instanceof ApiError && cause.status === 404) return [];
      throw cause;
    }
  }, [id]);
  const { items, isLoading, error, reload } = useRemoteList(load);
  const visit = items[0];

  // The family or the team may change the visit while this is open.
  useEffect(() => {
    const timer = setInterval(() => {
      if (AppState.currentState === "active") void reload();
    }, CHECK_EVERY_MS);
    return () => clearInterval(timer);
  }, [reload]);

  return (
    <Screen header={<BackHeader />}>
      <ListState isLoading={isLoading} error={error && !visit ? t.family.visitLoadFailed : null} onRetry={reload}>
        {visit ? (
          <>
            <PageIntro title={sathiVisitStatus(t, visit)} subtitle={visit.caseId ?? t.sathiVisit.noMatterYet} />
            <VisitPlace visit={visit} />
            <VisitJourney visit={visit} onChanged={reload} onReleased={() => router.dismissTo("/home")} />
            {RUNNING.includes(visit.status) ? <VisitHelp visitId={visit.id} /> : null}
          </>
        ) : (
          <PageIntro title={t.sathiVisit.mineTitle} subtitle={t.sathiVisit.gone} />
        )}
      </ListState>
    </Screen>
  );
}
