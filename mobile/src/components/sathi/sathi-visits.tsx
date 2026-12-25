import { router } from "expo-router";
import { View } from "react-native";

import { ErrorText, ListRow } from "@/components/ui/display";
import { useSession } from "@/context/session";
import { useRemoteList } from "@/hooks/use-remote-list";
import { useT } from "@/i18n";
import { listMyVisits } from "@/services/sathi-visits";
import { sathiVisitStatus } from "@/utils/sathi-visit";
import { visitDayLabel, visitHours, visitSlotLabel } from "@/utils/visit-time";

/** The Seva Sathi's confirmed visits, then the way to find more. */
export function SathiVisits() {
  const t = useT();
  const { language } = useSession();
  const { items, error } = useRemoteList(listMyVisits);
  return (
    <View className="gap-2">
      {error && !items.length ? <ErrorText message={t.family.visitLoadFailed} /> : null}
      <View className="rounded-xl border border-line">
        {items.map((visit) => (
          <View key={visit.id} className="border-b border-line">
            <ListRow
              icon="home"
              caption={`${t.sathiVisit.mineTitle} · ${sathiVisitStatus(t, visit)}`}
              title={`${visitDayLabel(visit.slotStart, language)}, ${visitSlotLabel(visit.slotStart, visitHours(visit), language)}`}
              subtitle={visit.address ?? undefined}
              onPress={() => router.push({ pathname: "/sathi-visits/[id]", params: { id: visit.id } })}
            />
          </View>
        ))}
        <ListRow
          icon="map-pin"
          title={t.sathiVisit.nearbyTitle}
          subtitle={t.sathiVisit.nearbyRow}
          onPress={() => router.push("/sathi-visits/nearby")}
        />
      </View>
    </View>
  );
}
