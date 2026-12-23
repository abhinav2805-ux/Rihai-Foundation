import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const TAB_META: Record<
  string,
  { label: string; icon: keyof typeof Ionicons.glyphMap; iconActive: keyof typeof Ionicons.glyphMap }
> = {
  index: { label: "Home", icon: "home-outline", iconActive: "home" },
  programs: { label: "Programs", icon: "grid-outline", iconActive: "grid" },
  donate: { label: "Donate", icon: "heart-outline", iconActive: "heart" },
  profile: { label: "Profile", icon: "person-outline", iconActive: "person" },
};

type TabBarProps = {
  state: {
    index: number;
    routes: { key: string; name: string }[];
  };
  navigateToTab: (routeKey: string) => void;
};

export function DemoTabBar({ state, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-row border-t border-slate-200 bg-white px-2 pt-2"
      style={{ paddingBottom: Math.max(insets.bottom, 10) }}
    >
      {state.routes.map((route, index) => {
        const meta = TAB_META[route.name];
        if (!meta) return null;

        const isFocused = state.index === index;

        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            className="flex-1 items-center justify-center py-1"
            onPress={() => navigateToTab(route.key)}
          >
            <View
              className={`mb-1 h-9 w-9 items-center justify-center rounded-full ${
                isFocused ? "bg-emerald-100" : "bg-transparent"
              }`}
            >
              <Ionicons
                name={isFocused ? meta.iconActive : meta.icon}
                size={22}
                color={isFocused ? "#047857" : "#64748b"}
              />
            </View>
            <Text
              className={`text-xs font-semibold ${
                isFocused ? "text-emerald-700" : "text-slate-500"
              }`}
            >
              {meta.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
