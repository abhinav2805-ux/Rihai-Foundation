import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { ReactNode, RefObject, useRef } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, type ScrollViewInstance, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LanguageSwitch } from "@/components/language-switch";
import { useKeyboardScroll } from "@/hooks/use-keyboard-scroll";
import { useT } from "@/i18n";
import { colors } from "@/theme/colors";

export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

export function BackHeader({
  right,
  onBack = goBack,
}: {
  right?: ReactNode;
  onBack?: () => void;
}) {
  const t = useT();
  return (
    <View className="h-14 flex-row items-center justify-between px-5">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.family.goBack}
        onPress={onBack}
        className="-ml-2 h-11 w-11 items-center justify-center active:opacity-60"
      >
        <Feather name="arrow-left" size={24} color={colors.ink} />
      </Pressable>
      {right}
    </View>
  );
}

type ScreenProps = {
  children: ReactNode;
  header?: ReactNode;
  /** Pinned below the scroll area. */
  footer?: ReactNode;
  /** Set inside tabs, where the tab bar already covers the bottom inset. */
  tabbed?: boolean;
  /** Language selection already offers both languages. */
  languageSwitch?: boolean;
  /** Wider column on a laptop. Existing screens stay unchanged. */
  wide?: boolean;
  /** The child is a list, so Screen does not wrap it in a ScrollView. */
  list?: boolean;
  /** Lets a screen scroll to a field, such as the intern summary. */
  scrollRef?: RefObject<ScrollViewInstance | null>;
};

export function Screen({ children, header, footer, tabbed, languageSwitch = true, wide, list, scrollRef }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const bottom = tabbed ? 0 : insets.bottom;
  const ownScroll = useRef<ScrollViewInstance>(null);
  const scroll = scrollRef ?? ownScroll;
  const keyboard = useKeyboardScroll(scroll);
  const width = wide ? "max-w-5xl" : "max-w-xl";

  return (
    <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
      {languageSwitch ? (
        <View className="flex-row items-center">
          <View className="min-w-0 flex-1">{header ?? <View className="h-14" />}</View>
          <View className="pr-3" style={{ flexShrink: 0 }}>
            <LanguageSwitch />
          </View>
        </View>
      ) : (
        header
      )}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : Platform.OS === "android" ? "height" : undefined}
        className="flex-1"
      >
        {list ? (
          <View className={`w-full ${width} flex-1 self-center px-5 pb-6`}>{children}</View>
        ) : (
          <ScrollView
            ref={scroll}
            onScroll={keyboard.onScroll}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            automaticallyAdjustKeyboardInsets
            contentContainerStyle={{ flexGrow: 1, paddingBottom: (footer ? 16 : bottom) + keyboard.covered }}
          >
            <View className={`w-full ${width} flex-1 self-center px-5 pb-6`}>{children}</View>
          </ScrollView>
        )}
        {footer ? (
          <View
            className="border-t border-line px-5 pt-3"
            style={{ paddingBottom: bottom + 12 }}
          >
            {footer}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}
