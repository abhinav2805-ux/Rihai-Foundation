import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { Logo } from "@/components/logo";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { FEATURES } from "@/constants/options";
import { colors } from "@/theme/colors";

/** COM-02 */
export default function Welcome() {
  return (
    <Screen>
      <View className="items-center pt-6">
        <Logo size={120} />
        <AppText size="title" className="mt-8 text-center" accessibilityRole="header">
          Justice begins with access.
        </AppText>
        <AppText size="heading" weight="regular" className="mt-2 text-center">
          न्याय की ओर पहला कदम।
        </AppText>
        <AppText size="small" tone="muted" className="mt-3 text-center">
          Connecting people with legal assistance and verified advocates.
        </AppText>
      </View>

      <View className="mt-8 gap-5">
        {FEATURES.map((feature) => (
          <View key={feature.title} className="flex-row">
            <Feather name={feature.icon} size={24} color={colors.ink} />
            <View className="ml-4 flex-1">
              <AppText weight="semibold">{feature.title}</AppText>
              <AppText size="small" tone="muted">
                {feature.description}
              </AppText>
            </View>
          </View>
        ))}
      </View>

      <View className="mt-auto pt-10">
        <Button
          label="Get Started"
          trailingIcon="arrow-right"
          onPress={() => router.push("/language")}
        />
        <View className="mt-3 flex-row items-center justify-center">
          <AppText size="small" tone="muted">
            Already registered?
          </AppText>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/phone")}
            className="min-h-[44px] justify-center pl-2 active:opacity-60"
          >
            <AppText size="small" weight="semibold" tone="ink">
              Sign in
            </AppText>
          </Pressable>
        </View>
      </View>
    </Screen>
  );
}
