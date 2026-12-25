import { useCallback } from "react";
import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { ListRow, ListState, SectionLabel } from "@/components/ui/display";
import { useSession } from "@/context/session";
import { useRemoteList } from "@/hooks/use-remote-list";
import { useT } from "@/i18n";
import { listNearestSathis } from "@/services/team-visits";
import type { NearestSathi } from "@/types/team-visit";
import { visitClock, visitDayLabel } from "@/utils/visit-time";

/** Approved Seva Sathis, nearest to the family's home first, by where their phone last was. */
export function NearestSathis({ visitId, onPick }: { visitId: string; onPick: (sathi: NearestSathi) => void }) {
  const t = useT();
  const { language } = useSession();
  const load = useCallback(() => listNearestSathis(visitId), [visitId]);
  const { items, isLoading, error, reload } = useRemoteList(load);

  function about(sathi: NearestSathi) {
    const cases = t.teamVisit.openCases(sathi.openCases);
    if (sathi.km === null || !sathi.locatedAt) return `${t.teamVisit.noPlaceYet} · ${cases}`;
    const when = `${visitDayLabel(sathi.locatedAt, language)}, ${visitClock(sathi.locatedAt, language)}`;
    return `${t.teamVisit.km(sathi.km)} · ${t.teamVisit.placeAt(when)} · ${cases}`;
  }

  return (
    <View>
      <SectionLabel>{t.teamVisit.nearest}</SectionLabel>
      <ListState isLoading={isLoading} error={error && !items.length ? t.team.loadFailed : null} onRetry={reload}>
        {items.length ? (
          items.map((sathi) => <ListRow key={sathi.id} icon="user" title={sathi.name} subtitle={about(sathi)} onPress={() => onPick(sathi)} />)
        ) : (
          <AppText size="small" tone="muted">
            {t.team.noMembers}
          </AppText>
        )}
      </ListState>
    </View>
  );
}
