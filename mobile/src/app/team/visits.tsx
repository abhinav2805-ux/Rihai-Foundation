import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView } from "react-native";

import { TeamPagedScreen } from "@/components/team/paged-screen";
import { TeamVisitCard } from "@/components/team/visit-row";
import { BackHeader } from "@/components/ui/screen";
import { UnderlineTabs } from "@/components/ui/selection";
import { useHomeStamp } from "@/hooks/use-home-stamp";
import { usePagedList } from "@/hooks/use-paged-list";
import { useT } from "@/i18n";
import { listTeamVisits } from "@/services/team-visits";
import type { TeamVisitView } from "@/types/team-visit";

const VIEWS: TeamVisitView[] = ["waiting", "confirmed", "missed", "hold", "help", "done"];

export default function TeamVisits() {
  const t = useT();
  const params = useLocalSearchParams<{ view?: string; stamp?: string }>();
  const asked = VIEWS.find((item) => item === params.view) ?? "waiting";
  const [view, setView] = useState<TeamVisitView>(asked);
  useHomeStamp(params.stamp, () => setView(asked));
  const load = useCallback((page: number, limit: number) => listTeamVisits(view, page, limit), [view]);
  const list = usePagedList(load, view);

  return (
    <TeamPagedScreen
      title={t.teamVisit.title}
      emptyIcon="home"
      header={<BackHeader />}
      top={
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <UnderlineTabs tabs={VIEWS.map((key) => ({ key, label: t.teamVisit[key] }))} active={view} onChange={setView} />
        </ScrollView>
      }
      list={list}
      renderItem={(item) => (
        <TeamVisitCard item={item} onPress={() => router.push({ pathname: "/team/visit/[id]", params: { id: item.id } })} />
      )}
    />
  );
}
