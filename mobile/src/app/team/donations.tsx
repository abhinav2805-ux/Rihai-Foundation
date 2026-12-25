import { EmptyState } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useT } from "@/i18n";

export default function TeamDonations() {
  const t = useT();
  return (
    <Screen header={<BackHeader />} wide>
      <EmptyState icon="heart" title={t.team.donations} message={t.team.comingSoon} />
    </Screen>
  );
}
