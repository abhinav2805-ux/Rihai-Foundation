import { router } from "expo-router";
import { useCallback } from "react";
import { View } from "react-native";

import { ListRow } from "@/components/ui/display";
import { useRemoteList } from "@/hooks/use-remote-list";
import { useT } from "@/i18n";
import { ApiError } from "@/services/api";
import { getCaseVisit } from "@/services/visits";

/** Opens the latest home visit of a matter. Shows nothing when there is none. */
export function CaseVisitLink({ caseId }: { caseId: string }) {
  const t = useT();
  const load = useCallback(async () => {
    try {
      return [await getCaseVisit(caseId)];
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) return [];
      throw cause;
    }
  }, [caseId]);
  const { items, error } = useRemoteList(load);
  const visit = items[0];
  if (!visit) return error ? <ListRow icon="home" title={t.family.visitLoadFailed} /> : null;
  const names = t.teamVisit.statusNames as Record<string, string>;
  return (
    <View className="mt-4 rounded-xl border border-line">
      <ListRow
        icon="home"
        caption={t.family.visitCard}
        title={names[visit.status] ?? visit.status}
        onPress={() => router.push({ pathname: "/team/visit/[id]", params: { id: visit.id } })}
      />
    </View>
  );
}
