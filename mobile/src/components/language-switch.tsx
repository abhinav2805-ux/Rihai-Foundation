import { Feather } from "@expo/vector-icons";
import { Pressable } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { useSession } from "@/context/session";
import { useT } from "@/i18n";
import { colors } from "@/theme/colors";

/** Shows the other language. One tap saves the choice and leaves the current screen as it is. */
export function LanguageSwitch() {
  const { language, setLanguage } = useSession();
  const t = useT();
  const next = language === "hi" ? "en" : "hi";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.common.switchLanguageLabel}
      onPress={() => {
        void setLanguage(next);
      }}
      className="min-h-[44px] min-w-[44px] flex-row items-center justify-center rounded-full border border-line px-4 active:opacity-60"
    >
      <Feather name="globe" size={16} color={colors.ink} />
      <AppText size="small" weight="semibold" tone="ink" className="ml-1.5">
        {t.common.switchLanguage}
      </AppText>
    </Pressable>
  );
}
