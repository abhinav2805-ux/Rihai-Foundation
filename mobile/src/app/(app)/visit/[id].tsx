import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";

import { VisitFamily } from "@/components/visit-family";
import { ErrorText, ListState } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useAutoRefresh } from "@/hooks/use-auto-refresh";
import { useRemoteList } from "@/hooks/use-remote-list";
import { useT } from "@/i18n";
import { getVisit, listVisitSlots } from "@/services/visits";

const CHECK_EVERY_MS = 30_000;
const POSITION_EVERY_MS = 10_000;

export default function VisitScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(async () => [await getVisit(id)], [id]);
  const { items, isLoading, error, reload } = useRemoteList(load);
  const visit = items[0];
  const [everyMs, setEveryMs] = useState(POSITION_EVERY_MS);

  useEffect(() => {
    void listVisitSlots()
      .then((data) => setEveryMs(data.rules.positionEveryMs ?? POSITION_EVERY_MS))
      .catch(() => undefined);
  }, []);

  const moving = visit?.status === "On the way" || visit?.status === "Arrived";
  useAutoRefresh(reload, moving ? everyMs : CHECK_EVERY_MS, !visit?.askAgain && visit?.status !== "Done");

  return (
    <Screen header={<BackHeader />}>
      <ListState isLoading={isLoading} error={error && !visit ? t.family.visitLoadFailed : null} onRetry={reload}>
        <ErrorText message={error && visit ? t.family.visitStale : null} />
        {visit ? <VisitFamily visit={visit} onChanged={reload} /> : null}
      </ListState>
    </Screen>
  );
}
