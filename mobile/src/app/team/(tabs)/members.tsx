import { useLocalSearchParams } from "expo-router";
import { useCallback } from "react";

import { TeamPagedScreen } from "@/components/team/paged-screen";
import { ListRow } from "@/components/ui/display";
import { useT } from "@/i18n";
import { listTeamMembers } from "@/services/team";

export default function TeamMembers() {
  const t = useT();
  const params = useLocalSearchParams<{ approval?: string }>();
  const load = useCallback(
    (page: number, limit: number, q: string) =>
      listTeamMembers({ page, limit, q, approval: params.approval ?? "pending" }),
    [params.approval]
  );
  return (
    <TeamPagedScreen
      title={t.team.tabMembers}
      load={load}
      renderItem={(item) => <ListRow icon="user" title={item.name} subtitle={item.district ?? ""} caption={item.approval} />}
    />
  );
}
