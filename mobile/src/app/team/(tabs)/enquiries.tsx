import { useLocalSearchParams } from "expo-router";
import { useCallback } from "react";

import { TeamPagedScreen } from "@/components/team/paged-screen";
import { ListRow } from "@/components/ui/display";
import { useT } from "@/i18n";
import { listTeamLeads } from "@/services/team";

export default function TeamEnquiries() {
  const t = useT();
  const params = useLocalSearchParams<{ due?: string }>();
  const load = useCallback(
    (page: number, limit: number, q: string) => listTeamLeads({ page, limit, q, due: params.due === "true" }),
    [params.due]
  );
  return (
    <TeamPagedScreen
      title={t.team.tabEnquiries}
      load={load}
      renderItem={(item) => <ListRow icon="inbox" title={item.name || item.phone || item.id} subtitle={item.status} />}
    />
  );
}
