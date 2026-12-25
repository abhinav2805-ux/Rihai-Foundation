import { router } from "expo-router";
import { View } from "react-native";

import { ListRow } from "@/components/ui/display";
import { useT } from "@/i18n";

/** Home visits on the Seva Sathi's own home screen. */
export function SathiVisits() {
  const t = useT();
  return (
    <View className="rounded-xl border border-line">
      <ListRow
        icon="map-pin"
        title={t.sathiVisit.nearbyTitle}
        subtitle={t.sathiVisit.nearbyRow}
        onPress={() => router.push("/sathi-visits/nearby")}
      />
    </View>
  );
}
