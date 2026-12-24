import { Pressable } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { useSession } from "@/context/session";
import { useT } from "@/i18n";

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
      className="min-h-[44px] min-w-[44px] items-center justify-center px-2 active:opacity-60"
    >
      <AppText size="small" weight="semibold" tone="ink">
        {t.common.switchLanguage}
      </AppText>
    </Pressable>
  );
}
