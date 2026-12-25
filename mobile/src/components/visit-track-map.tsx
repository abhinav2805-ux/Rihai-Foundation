import { View } from "react-native";
import MapView, { Marker } from "react-native-maps";

import { colors } from "@/theme/colors";

export function VisitTrackMap({
  home,
  sathi,
}: {
  home: { lat: number; lng: number };
  sathi: { lat: number; lng: number } | null;
}) {
  return (
    <View className="mb-4 h-64 overflow-hidden rounded-lg">
      <MapView
        style={{ flex: 1 }}
        initialRegion={{
          latitude: home.lat,
          longitude: home.lng,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
      >
        <Marker coordinate={{ latitude: home.lat, longitude: home.lng }} pinColor={colors.homePin} />
        {sathi ? <Marker coordinate={{ latitude: sathi.lat, longitude: sathi.lng }} pinColor={colors.sathiPin} /> : null}
      </MapView>
    </View>
  );
}
