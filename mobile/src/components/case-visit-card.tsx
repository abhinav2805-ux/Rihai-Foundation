import { router } from "expo-router";
import { useCallback } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { ErrorText, ListRow } from "@/components/ui/display";
import { useVisitAsk } from "@/context/visit-ask";
import { useRemoteList } from "@/hooks/use-remote-list";
import { useT } from "@/i18n";
import { ApiError } from "@/services/api";
import { getCaseVisit } from "@/services/visits";
import type { CaseDetail } from "@/types";
import { visitNow } from "@/utils/visit-steps";

/** The home visit of a matter: its current step, or a button to ask for one. */
export function CaseVisitCard({ caseInfo }: { caseInfo: CaseDetail["caseInfo"] }) {
  const t = useT();
  const { start } = useVisitAsk();
  const load = useCallback(async () => {
    try {
      return [await getCaseVisit(caseInfo.id)];
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) return [];
      throw cause;
    }
  }, [caseInfo.id]);
  const { items, isLoading, error } = useRemoteList(load);
  const visit = items[0];

  if (isLoading) return null;
  if (error && !visit) return <ErrorText message={t.family.visitLoadFailed} />;
  const canAsk = caseInfo.appStatus !== "closed" && (!visit || visit.askAgain);

  return (
    <View className="mb-4 gap-3">
      {visit ? (
        <View className="rounded-xl border border-line">
          <ListRow
            icon="home"
            caption={t.family.visitCard}
            title={visitNow(t, visit)}
            onPress={() => router.push({ pathname: "/case/visit", params: { id: caseInfo.id } })}
          />
        </View>
      ) : null}
      {canAsk ? (
        <Button
          label={t.family.visitAskAgain}
          icon="home"
          onPress={() => {
            start(caseInfo.id, caseInfo.state, caseInfo.district);
            router.push({ pathname: "/case/ask-visit", params: { id: caseInfo.id } });
          }}
        />
      ) : null}
    </View>
  );
}
