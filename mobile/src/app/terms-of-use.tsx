import { TermsBody } from "@/components/terms-body";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useT } from "@/i18n";

/** Read-only copy of the terms, opened from the profile. */
export default function TermsOfUse() {
  const t = useT();
  return (
    <Screen header={<BackHeader />}>
      <TermsBody subtitle={t.family.termsSubtitle} />
    </Screen>
  );
}
