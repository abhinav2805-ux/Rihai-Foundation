import { ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";

import { DemoHeader } from "@/components/demo-header";

type DemoScreenProps = {
  title: string;
  subtitle: string;
  children?: ReactNode;
};

export function DemoScreen({ title, subtitle, children }: DemoScreenProps) {
  return (
    <View className="flex-1 bg-slate-50">
      <DemoHeader title={title} />
      <ScrollView className="flex-1">
        <View className="px-4 py-5 pb-8">
          <View className="rounded-2xl bg-white p-5">
            <Text className="text-lg font-semibold text-slate-900">{title} screen</Text>
            <Text className="mt-2 text-base leading-6 text-slate-600">{subtitle}</Text>
          </View>
          {children}
        </View>
      </ScrollView>
    </View>
  );
}
