import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { useT } from "@/i18n";

export type MapPin = { lat: number; lng: number };

/** The browser build has no map. The address fields and the browser location still work. */
export function VisitMap({ placed }: { pin: MapPin; placed: boolean; onMoved: (next: MapPin) => void }) {
  const t = useT();
  return (
    <View className="mb-4 rounded-lg bg-subtle p-4">
      <AppText size="small">{placed ? t.family.visitPlaceFound : t.family.visitPlaceMissing}</AppText>
    </View>
  );
}
