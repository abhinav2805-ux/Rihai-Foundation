import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";

import { VisitActions } from "@/components/team/visit-actions";
import { VisitAlert } from "@/components/team/visit-alert";
import { VisitFacts } from "@/components/team/visit-facts";
import { VisitOffers } from "@/components/team/visit-offers";
import { ListState } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useRemoteList } from "@/hooks/use-remote-list";
import { useT } from "@/i18n";
import { getTeamVisit } from "@/services/team-visits";
import type { TeamVisitDetail } from "@/types/team-visit";

const FINISHED = ["Done", "Cancelled"];
const CAN_CHOOSE = ["Open", "Accepted", "On the way"];

export default function TeamVisitScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(async () => [await getTeamVisit(id)], [id]);
  const { items, isLoading, error, reload } = useRemoteList(load);
  // What an action returned is newer than the list until the next load.
  const [saved, setSaved] = useState<TeamVisitDetail | null>(null);
  useEffect(() => setSaved(null), [items]);
  const visit = saved ?? items[0];

  return (
    <Screen header={<BackHeader />} wide>
      <ListState isLoading={isLoading} error={error && !visit ? t.team.loadFailed : null} onRetry={reload}>
        {visit ? (
          <>
            <VisitAlert visit={visit} onSaved={setSaved} />
            <VisitFacts visit={visit} />
            {CAN_CHOOSE.includes(visit.status) && !visit.missed ? <VisitOffers visit={visit} onSaved={setSaved} /> : null}
            {FINISHED.includes(visit.status) ? null : <VisitActions visit={visit} onSaved={setSaved} />}
          </>
        ) : null}
      </ListState>
    </Screen>
  );
}
