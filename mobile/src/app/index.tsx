import { Text, View } from "react-native";

import { DemoScreen } from "@/components/demo-screen";

const HIGHLIGHTS = [
  { label: "Active programs", value: "12" },
  { label: "Volunteers", value: "240" },
  { label: "Cities", value: "18" },
];

export default function HomeScreen() {
  return (
    <DemoScreen
      title="Home"
      subtitle="This is a demo home screen. Use the bottom navbar to switch between tabs."
    >
      <View className="mt-4 flex-row gap-3">
        {HIGHLIGHTS.map((item) => (
          <View key={item.label} className="flex-1 rounded-2xl bg-emerald-700 p-3">
            <Text className="text-xl font-bold text-white">{item.value}</Text>
            <Text className="mt-1 text-xs text-emerald-100">{item.label}</Text>
          </View>
        ))}
      </View>
    </DemoScreen>
  );
}
