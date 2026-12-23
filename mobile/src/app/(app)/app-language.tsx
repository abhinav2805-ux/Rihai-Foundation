import { LanguagePicker } from "@/components/language-picker";
import { goBack } from "@/components/ui/screen";

export default function AppLanguage() {
  return <LanguagePicker onDone={goBack} />;
}
