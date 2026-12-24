import { Feather } from "@expo/vector-icons";
import { ReactNode } from "react";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { colors } from "@/theme/colors";

export function RadioDot({ selected }: { selected: boolean }) {
  return (
    <View
      className={`h-6 w-6 items-center justify-center rounded-full border-[1.5px] ${
        selected ? "border-ink bg-ink" : "border-disabled bg-white"
      }`}
    >
      {selected ? <Feather name="check" size={14} color={colors.white} /> : null}
    </View>
  );
}

type OptionCardProps = {
  selected: boolean;
  onPress: () => void;
  icon: ReactNode;
  title: string;
  description: string;
};

export function OptionCard({ selected, onPress, icon, title, description }: OptionCardProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      className={`mb-2 min-h-[64px] flex-row items-center rounded-xl border-2 px-4 py-2 ${
        selected ? "border-ink bg-canvas" : "border-line bg-white"
      }`}
    >
      <View className="mr-3">{icon}</View>
      <View className="min-w-0 flex-1 pr-3">
        <AppText weight="semibold" numberOfLines={1}>
          {title}
        </AppText>
        <AppText size="caption" tone="secondary" className="mt-0.5" numberOfLines={2}>
          {description}
        </AppText>
      </View>
      <RadioDot selected={selected} />
    </Pressable>
  );
}

type CheckboxRowProps = {
  checked: boolean;
  onToggle: () => void;
  label: string;
  hint?: string;
};

export function CheckboxRow({ checked, onToggle, label, hint }: CheckboxRowProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={onToggle}
      className="min-h-[44px] flex-row items-start py-2"
    >
      <View
        className={`mr-3 mt-0.5 h-5 w-5 items-center justify-center rounded border-[1.5px] ${
          checked ? "border-ink bg-ink" : "border-muted bg-white"
        }`}
      >
        {checked ? <Feather name="check" size={13} color={colors.white} /> : null}
      </View>
      <View className="flex-1">
        <AppText size="small">{label}</AppText>
        {hint ? (
          <AppText size="caption" tone="muted" className="mt-0.5">
            {hint}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
}

type UnderlineTabsProps<K extends string> = {
  tabs: { key: K; label: string }[];
  active: K;
  onChange: (key: K) => void;
};

export function UnderlineTabs<K extends string>({ tabs, active, onChange }: UnderlineTabsProps<K>) {
  return (
    <View className="flex-row border-b border-line">
      {tabs.map((tab) => (
        <Pressable
          key={tab.key}
          accessibilityRole="tab"
          accessibilityState={{ selected: active === tab.key }}
          onPress={() => onChange(tab.key)}
          className={`mr-6 border-b-2 py-3 ${
            active === tab.key ? "border-ink" : "border-transparent"
          }`}
        >
          <AppText
            size="small"
            weight={active === tab.key ? "semibold" : "regular"}
            tone={active === tab.key ? "ink" : "secondary"}
          >
            {tab.label}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}
