import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { BackHeader, Screen } from "@/components/ui/screen";
import { OptionCard } from "@/components/ui/selection";
import { useOnboarding } from "@/context/onboarding";
import { colors } from "@/theme/colors";

/** COM-04 */
export default function RoleSelection() {
  const { role, update } = useOnboarding();

  return (
    <Screen header={<BackHeader />}>
      <AppText size="display" tone="ink" className="mt-2" accessibilityRole="header">
        How would you like to continue?
      </AppText>
      <AppText tone="secondary" className="mb-7 mt-3">
        Choose how you want to use Rihai Foundation.
      </AppText>

      <OptionCard
        selected={role === "client"}
        onPress={() => update({ role: "client" })}
        icon={<MaterialCommunityIcons name="hand-heart-outline" size={34} color={colors.ink} />}
        title="I need legal assistance"
        description="Request legal support for yourself or a family member."
      />
      <OptionCard
        selected={role === "advocate"}
        onPress={() => update({ role: "advocate" })}
        icon={<MaterialCommunityIcons name="scale-balance" size={34} color={colors.ink} />}
        title="I am an advocate"
        description="Join the foundation and help people access legal assistance."
      />

      <View className="mt-auto pt-6">
        <Button
          label="Continue"
          trailingIcon="arrow-right"
          onPress={() => router.push(role === "client" ? "/phone" : "/info/advocate")}
        />
        <TextButton
          label="Need help choosing?"
          icon="help-circle"
          onPress={() => router.push("/info/choosing")}
          className="mt-2"
        />
      </View>
    </Screen>
  );
}
