import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { ListRow } from "@/components/ui/display";
import { useSession } from "@/context/session";
import { useT } from "@/i18n";
import type { MyVisit } from "@/services/sathi-visits";
import { openInMaps } from "@/utils/open-map";
import { visitDayLabel, visitHours, visitSlotLabel } from "@/utils/visit-time";

/** Where and when. The family's number is never shown. */
export function VisitPlace({ visit }: { visit: MyVisit }) {
  const t = useT();
  const { language } = useSession();
  const { lat, lng } = visit;
  return (
    <View className="mb-4">
      <View className="mb-3 rounded-xl border border-line">
        <ListRow
          icon="clock"
          caption={t.family.visitTime}
          title={visitDayLabel(visit.slotStart, language)}
          subtitle={visitSlotLabel(visit.slotStart, visitHours(visit), language)}
        />
        {visit.address ? (
          <View className="border-t border-line">
            <ListRow icon="map-pin" caption={t.family.visitAddress} title={visit.address} />
          </View>
        ) : null}
        {visit.familyName ? (
          <View className="border-t border-line">
            <ListRow icon="user" caption={t.sathiVisit.family} title={visit.familyName} />
          </View>
        ) : null}
      </View>
      {lat !== null && lng !== null ? (
        <Button
          label={t.sathiVisit.openMaps}
          icon="map"
          variant="inverse"
          className="border border-ink"
          onPress={() => void openInMaps(lat, lng)}
        />
      ) : null}
    </View>
  );
}
