import { useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import MapView, { Marker, type Region } from "react-native-maps";

import { GoogleMap } from "@/components/google-map";
import { MAP } from "@/constants/map";
import { useT } from "@/i18n";
import { colors } from "@/theme/colors";
import { MAP_KIND } from "@/utils/map-kind";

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

type VisitTrackMapProps = { home: Place; sathi: Place | null };

/** With no map the screen still says how far the Seva Sathi is. */
export function VisitTrackMap(props: VisitTrackMapProps) {
  if (MAP_KIND === "native") return <NativeTrackMap {...props} />;
  if (MAP_KIND === "page") return <PageTrackMap {...props} />;
  return null;
}

/** The same width as `regionFor`, as a Google zoom level. */
function zoomFor(home: Place, sathi: Place | null) {
  const zoom = Math.log2(360 / regionFor(home, sathi).longitudeDelta) - 0.5;
  const tall = Math.log2(360 / regionFor(home, sathi).latitudeDelta) - 0.5;
  return Math.max(MAP.minZoom, Math.floor(Math.min(zoom, tall)));
}

function PageTrackMap({ home, sathi }: VisitTrackMapProps) {
  const t = useT();
  // Zoomed once, when the first position arrives. After that the family's own zoom is kept.
  const [view, setView] = useState({ ...home, zoom: zoomFor(home, sathi), move: 0 });
  const shown = useRef(!!sathi);
  useEffect(() => {
    if (!sathi || shown.current) return;
    shown.current = true;
    setView((old) => ({ ...home, zoom: zoomFor(home, sathi), move: old.move + 1 }));
  }, [home, sathi]);
  const marks = useMemo(
    () => [
      { lat: home.lat, lng: home.lng, id: "home", color: colors.homePin },
      ...(sathi ? [{ lat: sathi.lat, lng: sathi.lng, id: "sathi", color: colors.sathiPin }] : []),
    ],
    [home, sathi]
  );
  return (
    <View className="mb-4 h-64 overflow-hidden rounded-lg">
      <GoogleMap view={view} marks={marks} failedText={t.family.mapFailed} />
    </View>
  );
}

function NativeTrackMap({ home, sathi }: VisitTrackMapProps) {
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
