import { useLocalSearchParams } from "expo-router";
import { useCallback } from "react";

import { TeamPagedScreen } from "@/components/team/paged-screen";
import { ListRow } from "@/components/ui/display";
import { useT } from "@/i18n";
import { listTeamCases } from "@/services/team";

export default function TeamCases() {
  const t = useT();
  const params = useLocalSearchParams<{ status?: string; missing?: string }>();
  const load = useCallback(
    (page: number, limit: number, q: string) =>
      listTeamCases({ page, limit, q, status: params.status, missing: params.missing }),
    [params.missing, params.status]
  );
  return (
    <TeamPagedScreen
      title={t.team.tabCases}
      load={load}
      renderItem={(item) => (
        <ListRow icon="folder" title={item.caseId} subtitle={`${item.district}, ${item.state}`} caption={item.status} />
      )}
    />
  );
}
