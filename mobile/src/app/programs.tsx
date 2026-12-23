import { Text, View } from "react-native";

import { DemoScreen } from "@/components/demo-screen";

const PROGRAMS = [
  { title: "Education support", detail: "School kits and tutoring for children." },
  { title: "Health camps", detail: "Free checkups in local communities." },
  { title: "Skill training", detail: "Workshops for youth and women." },
];

export default function ProgramsScreen() {
  return (
    <DemoScreen
      title="Programs"
      subtitle="Demo program cards. These will be replaced with real foundation work later."
    >
      <View className="mt-4 gap-3">
        {PROGRAMS.map((program) => (
          <View key={program.title} className="rounded-2xl bg-white p-4">
            <Text className="text-base font-semibold text-slate-900">{program.title}</Text>
            <Text className="mt-1 text-sm text-slate-600">{program.detail}</Text>
          </View>
        ))}
      </View>
    </DemoScreen>
  );
}
