import { useEffect, useRef } from "react";
import { View } from "react-native";
import MapView, { type Region } from "react-native-maps";

import { AppText } from "@/components/ui/app-text";
import { useT } from "@/i18n";

export type MapPin = { lat: number; lng: number };

export function VisitMap({
  pin,
  onMoved,
}: {
  pin: MapPin;
  onMoved: (next: MapPin) => void;
}) {
  const t = useT();
  const map = useRef<MapView>(null);
  const skipMove = useRef(true);
  const region: Region = { latitude: pin.lat, longitude: pin.lng, latitudeDelta: 0.01, longitudeDelta: 0.01 };

  useEffect(() => {
    skipMove.current = true;
    map.current?.animateToRegion(region, 250);
  }, [pin.lat, pin.lng]);

  return (
    <View className="mb-4 h-64 overflow-hidden rounded-lg">
      <MapView
        ref={map}
        style={{ flex: 1 }}
        initialRegion={region}
        onRegionChangeComplete={(next) => {
          if (skipMove.current) {
            skipMove.current = false;
            return;
          }
          onMoved({ lat: next.latitude, lng: next.longitude });
        }}
      />
      <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
        <View className="h-4 w-4 rounded-full bg-ink" />
      </View>
      <AppText size="caption" tone="muted" className="absolute bottom-2 left-2 right-2 text-center">
        {t.family.visitPinHint}
      </AppText>
    </View>
  );
}
