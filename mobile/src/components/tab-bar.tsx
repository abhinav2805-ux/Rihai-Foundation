import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/app-text";
import { useT } from "@/i18n";
import { colors } from "@/theme/colors";

const TABS: Record<string, { label: "home" | "myCases" | "newCase" | "updates" | "profile"; icon: keyof typeof Feather.glyphMap }> = {
  home: { label: "home", icon: "home" },
  cases: { label: "myCases", icon: "folder" },
  new: { label: "newCase", icon: "plus-square" },
  updates: { label: "updates", icon: "bell" },
  profile: { label: "profile", icon: "user" },
};

type TabBarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
  navigateToTab: (routeKey: string) => void;
};

export function TabBar({ state, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const t = useT();

  return (
    <View
      className="flex-row border-t border-line bg-white"
      style={{ paddingBottom: Math.max(insets.bottom, 8) }}
    >
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const active = state.index === index;

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              // The case form is full screen, so it opens above the tabs.
              if (route.name === "new") router.push("/new-case");
              else navigateToTab(route.key);
            }}
            className="min-h-[56px] flex-1 items-center justify-center pt-2 active:opacity-60"
          >
            <Feather name={tab.icon} size={21} color={active ? colors.ink : colors.muted} />
            <AppText
              size="micro"
              weight={active ? "semibold" : "regular"}
              tone={active ? "ink" : "muted"}
              className="mt-1"
              numberOfLines={1}
            >
              {t.family[tab.label]}
            </AppText>
            <View className={`mt-1 h-0.5 w-6 ${active ? "bg-ink" : "bg-transparent"}`} />
          </Pressable>
        );
      })}
    </View>
  );
}
