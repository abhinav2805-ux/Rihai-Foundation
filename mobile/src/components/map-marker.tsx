import { MaterialCommunityIcons } from "@expo/vector-icons";
import { View } from "react-native";

import { colors } from "@/theme/colors";

const SIZE = 48;
/** The tip of the icon is at 22 of its 24 units. */
const TIP = (SIZE * 22) / 24;

/** A map pin whose tip is exactly on the centre of its parent. */
export function MapMarker() {
  return (
    <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
      <View style={{ width: SIZE, height: SIZE, transform: [{ translateY: SIZE / 2 - TIP }] }}>
        <MaterialCommunityIcons name="map-marker" size={SIZE} color={colors.homePin} />
      </View>
    </View>
  );
}
