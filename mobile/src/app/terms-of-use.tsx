import { TermsBody } from "@/components/terms-body";
import { BackHeader, Screen } from "@/components/ui/screen";

/** Read-only copy of the terms, opened from the profile. */
export default function TermsOfUse() {
  return (
    <Screen header={<BackHeader />}>
      <TermsBody subtitle="The terms that apply to your use of Rihai Foundation." />
    </Screen>
  );
}
