import { Feather } from "@expo/vector-icons";
import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { TERMS_EFFECTIVE_DATE, TERMS_SECTIONS, TERMS_VERSION } from "@/constants/legal";
import { useT } from "@/i18n";
import { colors } from "@/theme/colors";

export function TermsBody({ subtitle }: { subtitle: string }) {
  const t = useT();
  return (
    <>
      <Feather name="file-text" size={32} color={colors.ink} />
      <AppText size="title" className="mt-3" accessibilityRole="header">
        {t.family.termsTitle}
      </AppText>
      <AppText size="small" tone="secondary" className="mt-2">
        {subtitle}
      </AppText>

      <View className="mt-5 flex-row justify-between border-y border-line py-3">
        <AppText size="caption" tone="muted">
          {t.family.versionLabel(TERMS_VERSION)}
        </AppText>
        <AppText size="caption" tone="muted">
          {t.family.effective(TERMS_EFFECTIVE_DATE)}
        </AppText>
      </View>

      {TERMS_SECTIONS.map((section, index) => (
        <View key={section.title} className="mt-6">
          <View className="flex-row items-center">
            <AppText size="caption" tone="muted" className="mr-2">
              {String(index + 1).padStart(2, "0")}
            </AppText>
            <AppText weight="semibold" className="flex-1" accessibilityRole="header">
              {section.title}
            </AppText>
          </View>
          <AppText size="small" tone="secondary" className="mt-2">
            {section.body}
          </AppText>
        </View>
      ))}
    </>
  );
}
