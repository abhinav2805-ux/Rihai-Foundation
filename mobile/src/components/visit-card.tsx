import { router } from "expo-router";
import { View } from "react-native";

import { ListRow } from "@/components/ui/display";
import { useT } from "@/i18n";
import type { HomeVisit } from "@/services/visits";
import { visitNow } from "@/utils/visit-steps";

/** A home visit in one row: what is happening now. */
export function VisitCard({ visit }: { visit: HomeVisit }) {
  const t = useT();
  return (
    <View className="rounded-xl border border-line">
      <ListRow
        icon="home"
        caption={t.family.visitCard}
        title={visitNow(t, visit)}
        onPress={() => router.push({ pathname: "/visit/[id]", params: { id: visit.id } })}
      />
    </View>
  );
}
