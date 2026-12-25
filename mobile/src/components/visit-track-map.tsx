import { useEffect, useMemo, useRef } from "react";
import { View } from "react-native";

import { OpenStreetMap, type OpenStreetMapHandle } from "@/components/open-street-map";
import { MAP } from "@/constants/map";
import { colors } from "@/theme/colors";
import type { MapPlace } from "@/utils/map-page";

/** Wide enough to hold the house and the Seva Sathi, with the house in the middle. */
function zoomFor(home: MapPlace, sathi: MapPlace | null) {
  const apart = sathi ? Math.max(Math.abs(home.lat - sathi.lat), Math.abs(home.lng - sathi.lng)) : 0;
  const degreesAcross = Math.max(0.02, apart * 2.6);
  return Math.max(MAP.minZoom, Math.log2(360 / degreesAcross) - 0.5);
}

export function VisitTrackMap({ home, sathi }: { home: MapPlace; sathi: MapPlace | null }) {
  const map = useRef<OpenStreetMapHandle>(null);
  const shown = useRef(!!sathi);
  const marks = useMemo(
    () => [
      { ...home, id: "home", color: colors.homePin },
      ...(sathi ? [{ lat: sathi.lat, lng: sathi.lng, id: "sathi", color: colors.sathiPin }] : []),
    ],
    [home, sathi]
  );

  // Once, when the first position arrives. After that the family's own zoom is kept.
  useEffect(() => {
    if (!sathi || shown.current) return;
    shown.current = true;
    map.current?.show(home, zoomFor(home, sathi));
  }, [home, sathi]);

  return (
    <View className="mb-4 h-64 overflow-hidden rounded-lg">
      <OpenStreetMap ref={map} start={home} zoom={zoomFor(home, sathi)} marks={marks} />
    </View>
  );
}
