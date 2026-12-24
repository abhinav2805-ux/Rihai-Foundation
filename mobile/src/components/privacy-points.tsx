import { Feather } from "@expo/vector-icons";
import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { useSession } from "@/context/session";
import { PRIVACY_POINTS, PRIVACY_POINTS_HI } from "@/constants/legal";
import { colors } from "@/theme/colors";

export function PrivacyPoints() {
  const points = useSession().language === "hi" ? PRIVACY_POINTS_HI : PRIVACY_POINTS;
  return (
    <View className="gap-5">
      {points.map((point) => (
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
