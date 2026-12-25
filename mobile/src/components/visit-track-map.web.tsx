import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";

export function VisitTrackMap({
  home,
  sathi,
}: {
  home: { lat: number; lng: number };
  sathi: { lat: number; lng: number } | null;
}) {
  return (
    <View className="mb-4 rounded-lg bg-subtle p-4">
      <AppText size="small">
        {home.lat.toFixed(5)}, {home.lng.toFixed(5)}
      </AppText>
      {sathi ? (
        <AppText size="caption" tone="muted" className="mt-2">
          {sathi.lat.toFixed(5)}, {sathi.lng.toFixed(5)}
        </AppText>
      ) : null}
    </View>
  );
}
