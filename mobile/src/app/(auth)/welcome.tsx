import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, useWindowDimensions, View } from "react-native";

import { Logo } from "@/components/logo";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { FEATURES } from "@/constants/options";
import { useT } from "@/i18n";
import { colors } from "@/theme/colors";

/** COM-02 */
export default function Welcome() {
  const t = useT();
  const { height } = useWindowDimensions();
  const compact = height < 700;

  return (
    <Screen>
      <View className={`items-center ${compact ? "pt-1" : "pt-6"}`}>
        <Logo size={compact ? 72 : 120} />
        <AppText size="small" weight="semibold" tone="ink" className="mt-2 text-center">
          {t.welcome.brand}
        </AppText>
        <AppText size="title" className={`${compact ? "mt-3" : "mt-8"} text-center`} accessibilityRole="header">
          {t.welcome.title}
        </AppText>
        <AppText size="small" tone="muted" className="mt-2 text-center">
          {t.welcome.intro}
        </AppText>
      </View>

      <View className={`${compact ? "mt-4 gap-3" : "mt-8 gap-5"}`}>
        {FEATURES.map((feature, index) => (
          <View key={feature.icon} className="flex-row">
            <Feather name={feature.icon} size={24} color={colors.ink} />
            <View className="ml-4 flex-1">
              <AppText weight="semibold">{t.welcome.features[index]?.title}</AppText>
              <AppText size="small" tone="muted">
                {t.welcome.features[index]?.description}
              </AppText>
            </View>
          </View>
        ))}
      </View>

      <View className={`mt-auto ${compact ? "pt-4" : "pt-10"}`}>
        <Button
          label={t.common.getStarted}
          trailingIcon="arrow-right"
          onPress={() => router.push("/language")}
        />
        <View className="mt-3 flex-row items-center justify-center">
          <AppText size="small" tone="muted">
            {t.welcome.alreadyRegistered}
          </AppText>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/sign-in")}
            className="min-h-[44px] justify-center pl-2 active:opacity-60"
          >
            <AppText size="small" weight="semibold" tone="ink">
              {t.welcome.signIn}
            </AppText>
          </Pressable>
        </View>
      </View>
    </Screen>
  );
}
