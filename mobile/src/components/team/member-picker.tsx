import { useEffect, useState } from "react";
import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ListRow } from "@/components/ui/display";
import { useT } from "@/i18n";
import { listTeamMembers } from "@/services/team";
import type { TeamMemberRow } from "@/types/team";

/** Approved members with the fewest matters first: this district, then this state, then everyone. */
export function MemberPicker({
  role,
  state,
  district,
  onPick,
  onError,
}: {
  role: "volunteer" | "trainee" | "advocate";
  state: string | null;
  district: string | null;
  onPick: (member: TeamMemberRow) => void;
  onError: (cause: unknown) => void;
}) {
  const t = useT();
  const [scope, setScope] = useState<"district" | "state" | "all">("district");
  const [members, setMembers] = useState<TeamMemberRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    listTeamMembers({
      role,
      approval: "approved",
      sort: "fewest_cases",
      limit: 50,
      state: scope === "all" ? undefined : (state ?? undefined),
      district: scope === "district" ? (district ?? undefined) : undefined,
    })
      .then(setMembers)
      .catch(onError)
      .finally(() => setLoading(false));
  }, [district, onError, role, scope, state]);

  return (
    <View>
      {loading ? <AppText size="caption">{t.common.loading}</AppText> : null}
      {!loading && !members.length ? (
        <AppText size="small" tone="muted">
          {t.team.noMembers}
        </AppText>
      ) : null}
      {members.map((member) => (
        <ListRow
          key={member.id}
          icon="user"
          title={member.name}
          subtitle={`${member.district ?? ""} · ${t.team.openCount(Number(member.activeCases))}`}
          onPress={() => onPick(member)}
        />
      ))}
      {scope === "district" ? <Button label={t.team.widenState} variant="inverse" onPress={() => setScope("state")} /> : null}
      {scope === "state" ? <Button label={t.team.widenAll} variant="inverse" className="mt-2" onPress={() => setScope("all")} /> : null}
    </View>
  );
}
