import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import { FlatList, Modal, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/app-text";
import { LANGUAGES, languageOf } from "@/constants/languages";
import { useSession } from "@/context/session";
import { useT } from "@/i18n";
import { colors } from "@/theme/colors";

/** Shows the language in use. Choosing another one saves it and leaves everything typed on the screen as it is. */
export function LanguageSwitch() {
  const { language, setLanguage } = useSession();
  const t = useT();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.common.switchLanguageLabel}
        onPress={() => setOpen(true)}
        className="min-h-[44px] min-w-[44px] flex-row items-center justify-center rounded-full border border-line px-4 active:opacity-60"
      >
        <Feather name="globe" size={16} color={colors.ink} />
        <AppText size="small" weight="semibold" tone="ink" className="ml-1.5">
          {languageOf(language).name}
        </AppText>
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
        <View className="flex-1 justify-end bg-black/40">
          <Pressable accessibilityLabel={t.common.cancel} className="flex-1" onPress={close} />
          <View className="max-h-[75%] rounded-t-xl bg-white pt-4" style={{ paddingBottom: insets.bottom + 8 }}>
            <AppText size="heading" className="px-5 pb-2">
              अपनी भाषा चुनें / Choose your language
            </AppText>
            <FlatList
              data={LANGUAGES}
              keyExtractor={(item) => item.code}
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: item.code === language }}
                  onPress={() => {
                    void setLanguage(item.code);
                    close();
                  }}
                  className="min-h-[52px] flex-row items-center border-b border-line px-5 active:bg-subtle"
                >
                  <AppText className="flex-1">{item.name}</AppText>
                  <AppText size="small" tone="muted" className="mr-3">
                    {item.english}
                  </AppText>
                  <View className="w-5">
                    {item.code === language ? <Feather name="check" size={18} color={colors.ink} /> : null}
                  </View>
                </Pressable>
              )}
            />
          </View>
        </View>
      </Modal>
    </>
  );
}
