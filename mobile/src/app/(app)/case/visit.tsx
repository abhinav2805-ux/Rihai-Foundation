import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

import { VisitFamily } from "@/components/visit-family";
import { ListState } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useRemoteList } from "@/hooks/use-remote-list";
import { useT } from "@/i18n";
import { getCaseVisit, listVisitSlots } from "@/services/visits";

const CHECK_EVERY_MS = 30_000;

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
    if (!visit || visit.askAgain || visit.status === "Done") return;
    const timer = setInterval(() => {
      if (AppState.currentState === "active") void reload();
    }, visit.status === "On the way" ? everyMs : CHECK_EVERY_MS);
    return () => clearInterval(timer);
  }, [visit?.status, visit?.askAgain, everyMs, reload]);

  return (
    <Screen header={<BackHeader />}>
      <ListState isLoading={isLoading} error={visit ? null : error ? t.family.visitLoadFailed : error} onRetry={reload}>
        {visit ? <VisitFamily visit={visit} caseRef={id} onChanged={reload} /> : null}
      </ListState>
    </Screen>
  );
}
