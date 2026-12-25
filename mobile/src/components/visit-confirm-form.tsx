import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import type { VisitDraft } from "@/context/visit-ask";
import { useT } from "@/i18n";

export function VisitConfirmForm({
  visit,
  busy,
  error,
  onConfirm,
}: {
  visit: VisitDraft & { slotStart: string };
  busy: boolean;
  error: string | null;
  onConfirm: () => void;
}) {
  const t = useT();
  const when = new Date(visit.slotStart).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
  return (
    <Screen
      header={<BackHeader />}
      footer={
        <>
          <ErrorText message={error} />
          <Button label={t.family.visitConfirm} onPress={onConfirm} loading={busy} />
        </>
      }
    >
      <AppText size="title">{t.family.visitSummary}</AppText>
      <AppText size="small" className="mt-4">
        {visit.house}, {visit.area}
        {visit.landmark ? `, ${visit.landmark}` : ""} · {visit.pinCode}
      </AppText>
      <AppText size="small" className="mt-2">
        {when}
      </AppText>
    </Screen>
  );
}
