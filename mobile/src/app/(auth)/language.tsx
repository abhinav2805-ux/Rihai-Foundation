import { router } from "expo-router";

import { LanguagePicker } from "@/components/language-picker";

export default function OnboardingLanguage() {
  return <LanguagePicker onDone={() => router.push("/role")} />;
}
