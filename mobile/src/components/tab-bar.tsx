import { Feather } from "@expo/vector-icons";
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

export type TabItem = { label: string; icon: keyof typeof Feather.glyphMap };

type TabBarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
  navigateToTab: (routeKey: string) => void;
  items?: Record<string, TabItem>;
  /** The family tabs open the new-matter choice above the tabs instead of switching to it. */
  onNewCase?: () => void;
};

export function TabBar({ state, navigateToTab, items, onNewCase }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const t = useT();

  return (
    <View
      className="flex-row border-t border-line bg-white"
      style={{ paddingBottom: Math.max(insets.bottom, 8) }}
    >
      {state.routes.map((route, index) => {
        const custom = items?.[route.name];
        const tab = custom ?? TABS[route.name];
        if (!tab) return null;
        const active = state.index === index;
        const label = custom ? custom.label : t.family[(tab as (typeof TABS)[string]).label];

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={label}
            onPress={() => {
              if (onNewCase && route.name === "new") onNewCase();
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
              {label}
            </AppText>
            <View className={`mt-1 h-0.5 w-6 ${active ? "bg-ink" : "bg-transparent"}`} />
          </Pressable>
        );
      })}
    </View>
  );
}
