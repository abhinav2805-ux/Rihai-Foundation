import { router } from "expo-router";
import { useCallback } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/display";
import { VisitCard } from "@/components/visit-card";
import { useVisitAsk } from "@/context/visit-ask";
import { useRemoteList } from "@/hooks/use-remote-list";
import { useT } from "@/i18n";
import { ApiError } from "@/services/api";
import { getCaseVisit } from "@/services/visits";
import type { CaseDetail } from "@/types";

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
  const canAsk = caseInfo.appStatus !== "closed" && (!visit || visit.askAgain || visit.status === "Done");

  return (
    <View className="mb-4 gap-3">
      {visit ? <VisitCard visit={visit} /> : null}
      {canAsk ? (
        <Button
          label={t.family.visitAskAgain}
          icon="home"
          onPress={() => {
            start(caseInfo.id, caseInfo.state, caseInfo.district);
            router.push("/visit/address");
          }}
        />
      ) : null}
    </View>
  );
}
