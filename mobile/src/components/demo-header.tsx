import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type DemoHeaderProps = {
  title: string;
};

export function DemoHeader({ title }: DemoHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="border-b border-emerald-800 bg-emerald-700 px-4 pb-4"
      style={{ paddingTop: insets.top + 12 }}
    >
      <Text className="text-xs font-semibold uppercase tracking-widest text-emerald-100">
        Rihai Foundation
      </Text>
      <Text className="mt-1 text-2xl font-bold text-white">{title}</Text>
    </View>
  );
}
