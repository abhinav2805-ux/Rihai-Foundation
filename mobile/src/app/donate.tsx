import { Pressable, Text, View } from "react-native";

import { DemoScreen } from "@/components/demo-screen";

const AMOUNTS = ["₹500", "₹1,000", "₹2,500"];

export default function DonateScreen() {
  return (
    <DemoScreen
      title="Donate"
      subtitle="Demo donation options. Payment flow can be added after the product details are shared."
    >
      <View className="mt-4 flex-row gap-3">
        {AMOUNTS.map((amount) => (
          <Pressable key={amount} className="flex-1 items-center rounded-2xl bg-white py-4">
            <Text className="text-base font-semibold text-emerald-700">{amount}</Text>
          </Pressable>
        ))}
      </View>
      <Pressable className="mt-4 items-center rounded-2xl bg-emerald-700 py-4">
        <Text className="text-base font-semibold text-white">Donate now</Text>
      </Pressable>
    </DemoScreen>
  );
}
