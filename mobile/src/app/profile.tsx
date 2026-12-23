import { Text, View } from "react-native";

import { DemoScreen } from "@/components/demo-screen";

export default function ProfileScreen() {
  return (
    <DemoScreen
      title="Profile"
      subtitle="Demo profile screen for checking navbar navigation on your phone."
    >
      <View className="mt-4 rounded-2xl bg-white p-5">
        <View className="h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
          <Text className="text-xl font-bold text-emerald-700">RF</Text>
        </View>
        <Text className="mt-4 text-lg font-semibold text-slate-900">Guest user</Text>
        <Text className="mt-1 text-sm text-slate-600">Login will be added later.</Text>
      </View>
    </DemoScreen>
  );
}
