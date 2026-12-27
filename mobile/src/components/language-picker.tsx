import { MaterialIcons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { BackHeader, Screen } from "@/components/ui/screen";
import { RadioDot } from "@/components/ui/selection";
import { LANGUAGES } from "@/constants/languages";
import { useSession } from "@/context/session";
import { colors } from "@/theme/colors";
import type { Language } from "@/types";

/** COM-03 */
export function LanguagePicker({ onDone }: { onDone: () => void }) {
  const { language, setLanguage } = useSession();
  const [selected, setSelected] = useState<Language>(language);

  async function confirm() {
    await setLanguage(selected);
    onDone();
  }

  return (
    <Screen
      header={<BackHeader />}
      languageSwitch={false}
      footer={<Button label="आगे बढ़ें / Continue" trailingIcon="arrow-right" onPress={confirm} />}
    >
      <MaterialIcons name="translate" size={34} color={colors.ink} />
      <AppText size="title" className="mt-3" accessibilityRole="header">
        अपनी भाषा चुनें
      </AppText>
      <AppText size="heading">Choose your language</AppText>
      <AppText size="small" tone="muted" className="mt-3">
        अपनी पसंद की भाषा में आगे बढ़ें।
      </AppText>
      <AppText size="small" tone="muted">
        Continue in your preferred language.
      </AppText>

      <View className="mt-6 gap-2">
        {LANGUAGES.map((item) => {
          const active = selected === item.code;
          return (
            <Pressable
              key={item.code}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              onPress={() => setSelected(item.code)}
              className={`flex-row items-center rounded-xl border-2 px-4 py-2.5 ${
                active ? "border-ink bg-subtle" : "border-line bg-white"
              }`}
            >
              <AppText size="title" className="w-14">
                {item.glyph}
              </AppText>
              <View className="flex-1">
                <AppText weight="semibold">{item.name}</AppText>
                <AppText size="small" tone="muted">
                  {item.english}
                </AppText>
              </View>
              <RadioDot selected={active} />
            </Pressable>
          );
        })}
      </View>

      <AppText size="small" tone="muted" className="mt-5 text-center">
        आप बाद में सेटिंग्स से भाषा बदल सकते हैं।
      </AppText>
      <AppText size="caption" tone="muted" className="text-center">
        You can change your language later in Settings.
      </AppText>
    </Screen>
  );
}
