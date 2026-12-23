import { ActivityIndicator, View } from "react-native";

import { Logo } from "@/components/logo";
import { colors } from "@/theme/colors";

/** COM-01 */
export function SplashView() {
  return (
    <View className="flex-1 items-center justify-center bg-white">
      <Logo size={220} />
      <View className="absolute bottom-16">
        <ActivityIndicator color={colors.ink} />
      </View>
    </View>
  );
}
