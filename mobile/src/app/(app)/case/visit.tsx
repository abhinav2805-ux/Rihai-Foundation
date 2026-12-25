import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

import { VisitFamily } from "@/components/visit-family";
import { ListState } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useRemoteList } from "@/hooks/use-remote-list";
import { useT } from "@/i18n";
import { getCaseVisit, listVisitSlots } from "@/services/visits";

export default function CaseVisitScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(async () => [await getCaseVisit(id)], [id]);
  const { items, isLoading, error, reload } = useRemoteList(load);
  const visit = items[0];
  const [everyMs, setEveryMs] = useState(10_000);

  useEffect(() => {
    void listVisitSlots()
      .then((data) => setEveryMs(data.rules.positionEveryMs ?? 10_000))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (visit?.status !== "On the way") return;
    const timer = setInterval(() => {
      if (AppState.currentState === "active") void reload();
    }, everyMs);
    return () => clearInterval(timer);
  }, [visit?.status, everyMs, reload]);

  return (
    <Screen header={<BackHeader />}>
      <ListState isLoading={isLoading} error={visit ? null : error ? t.family.visitLoadFailed : error} onRetry={reload}>
        {visit ? <VisitFamily visit={visit} caseRef={id} onChanged={reload} /> : null}
      </ListState>
    </Screen>
  );
}
