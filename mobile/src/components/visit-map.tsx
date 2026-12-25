import { useEffect, useRef } from "react";
import { View } from "react-native";
import MapView, { type Region } from "react-native-maps";

import { AppText } from "@/components/ui/app-text";
import { useT } from "@/i18n";

export type MapPin = { lat: number; lng: number };

/** About five metres. A smaller difference is the map settling, not the user moving it. */
const SAME_PLACE = 0.00005;
const samePlace = (a: MapPin, b: MapPin) => Math.abs(a.lat - b.lat) < SAME_PLACE && Math.abs(a.lng - b.lng) < SAME_PLACE;

/** Close enough to see the house, or wide enough to find the area first. */
const regionOf = (pin: MapPin, placed: boolean): Region => {
  const delta = placed ? 0.005 : 0.2;
  return { latitude: pin.lat, longitude: pin.lng, latitudeDelta: delta, longitudeDelta: delta };
};

export function VisitMap({
  pin,
  placed,
  onMoved,
}: {
  pin: MapPin;
  placed: boolean;
  onMoved: (next: MapPin) => void;
}) {
  const t = useT();
  const map = useRef<MapView>(null);
  const centre = useRef(pin);

  useEffect(() => {
    const next = { lat: pin.lat, lng: pin.lng };
    // The user moved the map here, so it is already in place. Keep their zoom.
    if (samePlace(centre.current, next)) return;
    centre.current = next;
    map.current?.animateToRegion(regionOf(next, placed), 250);
  }, [pin.lat, pin.lng, placed]);

  return (
    <View className="mb-4 h-64 overflow-hidden rounded-lg">
      <MapView
        ref={map}
        style={{ flex: 1 }}
        initialRegion={regionOf(pin, placed)}
        onRegionChangeComplete={(region) => {
          const next = { lat: region.latitude, lng: region.longitude };
          if (samePlace(centre.current, next)) return;
          centre.current = next;
          onMoved(next);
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
