import { LanguagePicker } from "@/components/language-picker";
import { goBack } from "@/components/ui/screen";

export default function TeamLanguage() {
  return <LanguagePicker onDone={goBack} />;
}
