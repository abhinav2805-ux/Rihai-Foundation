import { MaterialIcons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { BackHeader, Screen } from "@/components/ui/screen";
import { RadioDot } from "@/components/ui/selection";
import { useSession } from "@/context/session";
import { colors } from "@/theme/colors";
import type { Language } from "@/types";

const LANGUAGES: { value: Language; glyph: string; title: string; subtitle: string }[] = [
  { value: "hi", glyph: "अ", title: "हिन्दी", subtitle: "Hindi" },
  { value: "en", glyph: "A", title: "English", subtitle: "अंग्रेज़ी" },
];

/** COM-03 */
export function LanguagePicker({ onDone }: { onDone: () => void }) {
  const { language, setLanguage } = useSession();
  const [selected, setSelected] = useState<Language>(language);

  async function confirm() {
    await setLanguage(selected);
    onDone();
  }

  return (
    <Screen header={<BackHeader />} languageSwitch={false}>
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

      <View className="mt-7 gap-4">
        {LANGUAGES.map((item) => {
          const active = selected === item.value;
          return (
            <Pressable
              key={item.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              onPress={() => setSelected(item.value)}
              className={`flex-row items-center rounded-xl border-2 p-5 ${
                active ? "border-ink bg-subtle" : "border-line bg-white"
              }`}
            >
              <AppText size="display" className="w-14">
                {item.glyph}
              </AppText>
              <View className="flex-1">
                <AppText weight="semibold">{item.title}</AppText>
                <AppText size="small" tone="muted">
                  {item.subtitle}
                </AppText>
              </View>
              <RadioDot selected={active} />
            </Pressable>
          );
        })}
      </View>

      <Button
        label="आगे बढ़ें / Continue"
        trailingIcon="arrow-right"
        onPress={confirm}
        className="mt-10"
      />
      <AppText size="small" tone="muted" className="mt-5 text-center">
        आप बाद में सेटिंग्स से भाषा बदल सकते हैं।
      </AppText>
      <AppText size="caption" tone="muted" className="text-center">
        You can change your language later in Settings.
      </AppText>
    </Screen>
  );
}
