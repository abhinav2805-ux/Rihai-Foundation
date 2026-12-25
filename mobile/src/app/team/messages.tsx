import { EmptyState } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useT } from "@/i18n";

export default function TeamMessages() {
  const t = useT();
  return (
    <Screen header={<BackHeader />} wide>
      <EmptyState icon="message-circle" title={t.team.messages} message={t.team.comingSoon} />
    </Screen>
  );
}
