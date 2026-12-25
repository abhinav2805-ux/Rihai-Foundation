import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

import { VisitFamily } from "@/components/visit-family";
import { ListState } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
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

  useEffect(() => {
    if (!visit || visit.askAgain || visit.status === "Done") return;
    const timer = setInterval(() => {
      if (AppState.currentState === "active") void reload();
    }, visit.status === "On the way" || visit.status === "Arrived" ? everyMs : CHECK_EVERY_MS);
    return () => clearInterval(timer);
  }, [visit?.status, visit?.askAgain, everyMs, reload]);

  return (
    <Screen header={<BackHeader />}>
      <ListState isLoading={isLoading} error={error && !visit ? t.family.visitLoadFailed : null} onRetry={reload}>
        {visit ? <VisitFamily visit={visit} onChanged={reload} /> : null}
      </ListState>
    </Screen>
  );
}
