import { useEffect, useRef } from "react";
import { View } from "react-native";

import { MapMarker } from "@/components/map-marker";
import { OpenStreetMap, type OpenStreetMapHandle } from "@/components/open-street-map";
import { AppText } from "@/components/ui/app-text";
import { MAP } from "@/constants/map";
import { useT } from "@/i18n";

export type MapPin = { lat: number; lng: number };

/** About five metres. A smaller difference is the map settling, not the user moving it. */
const SAME_PLACE = 0.00005;
const samePlace = (a: MapPin, b: MapPin) => Math.abs(a.lat - b.lat) < SAME_PLACE && Math.abs(a.lng - b.lng) < SAME_PLACE;

/** Close enough to see the house, or wide enough to find the area first. */
const zoomOf = (placed: boolean) => (placed ? MAP.houseZoom : MAP.areaZoom);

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
  const map = useRef<OpenStreetMapHandle>(null);
  const centre = useRef(pin);

  useEffect(() => {
    const next = { lat: pin.lat, lng: pin.lng };
    // The user moved the map here, so it is already in place. Keep their zoom.
    if (samePlace(centre.current, next)) return;
    centre.current = next;
    map.current?.show(next, zoomOf(placed));
  }, [pin.lat, pin.lng, placed]);

  return (
    <View className="mb-4 h-64 overflow-hidden rounded-lg">
      <OpenStreetMap
        ref={map}
        start={pin}
        zoom={zoomOf(placed)}
        onMoved={(next) => {
          if (samePlace(centre.current, next)) return;
          centre.current = next;
          onMoved(next);
        }}
      >
        <MapMarker />
        <AppText size="caption" tone="muted" className="absolute left-2 right-2 top-2 text-center">
          {t.family.visitPinHint}
        </AppText>
      </OpenStreetMap>
    </View>
  );
}
