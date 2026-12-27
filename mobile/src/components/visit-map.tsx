import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import MapView, { type Region } from "react-native-maps";

import { GoogleMap } from "@/components/google-map";
import { MapMarker } from "@/components/map-marker";
import { AppText } from "@/components/ui/app-text";
import { MAP } from "@/constants/map";
import { useT } from "@/i18n";
import { MAP_KIND } from "@/utils/map-kind";

export type MapPin = { lat: number; lng: number };

/** About five metres. A smaller difference is the map settling, not the user moving it. */
const SAME_PLACE = 0.00005;
const samePlace = (a: MapPin, b: MapPin) => Math.abs(a.lat - b.lat) < SAME_PLACE && Math.abs(a.lng - b.lng) < SAME_PLACE;

/** Close enough to see the house, or wide enough to find the area first. */
const regionOf = (pin: MapPin, placed: boolean): Region => {
  const delta = placed ? 0.005 : 0.2;
  return { latitude: pin.lat, longitude: pin.lng, latitudeDelta: delta, longitudeDelta: delta };
};

type VisitMapProps = {
  pin: MapPin;
  placed: boolean;
  onMoved: (next: MapPin) => void;
};

export function VisitMap(props: VisitMapProps) {
  if (MAP_KIND === "native") return <NativeVisitMap {...props} />;
  if (MAP_KIND === "page") return <PageVisitMap {...props} />;
  return <NoVisitMap placed={props.placed} />;
}

/** The address fields and the location button still work. */
function NoVisitMap({ placed }: { placed: boolean }) {
  const t = useT();
  return (
    <View className="mb-4 rounded-lg bg-subtle p-4">
      <AppText size="small">{placed ? t.family.visitPlaceFound : t.family.visitPlaceMissing}</AppText>
    </View>
  );
}

function PageVisitMap({ pin, placed, onMoved }: VisitMapProps) {
  const t = useT();
  const centre = useRef(pin);
  const zoom = placed ? MAP.houseZoom : MAP.areaZoom;
  const [view, setView] = useState({ ...pin, zoom, move: 0 });

  useEffect(() => {
    const next = { lat: pin.lat, lng: pin.lng };
    // The user moved the map here, so it is already in place. Keep their zoom.
    if (samePlace(centre.current, next)) return;
    centre.current = next;
    setView((old) => ({ ...next, zoom, move: old.move + 1 }));
  }, [pin.lat, pin.lng, zoom]);

  return (
    <View className="mb-4 h-64 overflow-hidden rounded-lg">
      <GoogleMap
        view={view}
        failedText={t.family.mapFailedPick}
        onAgain={() => setView((old) => ({ ...centre.current, zoom, move: old.move + 1 }))}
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
      </GoogleMap>
    </View>
  );
}

function NativeVisitMap({ pin, placed, onMoved }: VisitMapProps) {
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
      <MapMarker />
      <AppText size="caption" tone="muted" className="absolute bottom-2 left-2 right-2 text-center">
        {t.family.visitPinHint}
      </AppText>
    </View>
  );
}
