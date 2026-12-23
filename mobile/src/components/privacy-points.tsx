import { Feather } from "@expo/vector-icons";
import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { PRIVACY_POINTS } from "@/constants/legal";
import { colors } from "@/theme/colors";

export function PrivacyPoints() {
  return (
    <View className="gap-5">
      {PRIVACY_POINTS.map((point) => (
        <View key={point.title} className="flex-row">
          <Feather name={point.icon} size={22} color={colors.ink} />
          <View className="ml-4 flex-1">
            <AppText size="small" weight="semibold">
              {point.title}
            </AppText>
            <AppText size="small" tone="secondary">
              {point.body}
            </AppText>
          </View>
        </View>
      ))}
    </View>
  );
}
