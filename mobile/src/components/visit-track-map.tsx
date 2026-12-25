import { useEffect, useRef } from "react";
import { View } from "react-native";
import MapView, { Marker, type Region } from "react-native-maps";

import { colors } from "@/theme/colors";

type Place = { lat: number; lng: number };

/** Wide enough to hold the house and the Seva Sathi, with the house in the middle. */
function regionFor(home: Place, sathi: Place | null): Region {
  const span = (a: number, b: number | undefined) => Math.max(0.02, b === undefined ? 0 : Math.abs(a - b) * 2.6);
  return {
    latitude: home.lat,
    longitude: home.lng,
    latitudeDelta: span(home.lat, sathi?.lat),
    longitudeDelta: span(home.lng, sathi?.lng),
  };
}

export function VisitTrackMap({ home, sathi }: { home: Place; sathi: Place | null }) {
  const map = useRef<MapView>(null);
  const shown = useRef(!!sathi);

  // Once, when the first position arrives. After that the family's own zoom is kept.
  useEffect(() => {
    if (!sathi || shown.current) return;
    shown.current = true;
    map.current?.animateToRegion(regionFor(home, sathi), 250);
  }, [home, sathi]);

  return (
    <View className="mb-4 h-64 overflow-hidden rounded-lg">
      <MapView ref={map} style={{ flex: 1 }} initialRegion={regionFor(home, sathi)}>
        <Marker coordinate={{ latitude: home.lat, longitude: home.lng }} pinColor={colors.homePin} />
        {sathi ? <Marker coordinate={{ latitude: sathi.lat, longitude: sathi.lng }} pinColor={colors.sathiPin} /> : null}
      </MapView>
    </View>
  );
}
