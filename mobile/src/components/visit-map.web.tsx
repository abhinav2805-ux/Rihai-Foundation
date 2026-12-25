import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { useT } from "@/i18n";

export type MapPin = { lat: number; lng: number };

/** The browser build has no map. The address fields and the browser location still work. */
export function VisitMap({ pin }: { pin: MapPin; onMoved: (next: MapPin) => void }) {
  const t = useT();
  return (
    <View className="mb-4 rounded-lg bg-subtle p-4">
      <AppText size="small">{t.family.visitPinHint}</AppText>
      <AppText size="caption" tone="muted" className="mt-2">
        {pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}
      </AppText>
    </View>
  );
}
