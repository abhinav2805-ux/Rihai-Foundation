import { Redirect, router } from "expo-router";
import { useState } from "react";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useCaseDraft } from "@/context/case-draft";
import { errorText, useT } from "@/i18n";
import { ApiError } from "@/services/api";
import { submitCase } from "@/services/cases";
import { requestCaseVisit } from "@/services/visits";

export default function VisitConfirm() {
  const { draft, clear } = useCaseDraft();
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const visit = draft.visit;

  if (!visit?.slotStart) return <Redirect href="/new-case/visit-time" />;

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      if (draft.visitCaseRef) {
        await requestCaseVisit(draft.visitCaseRef, { ...visit!, slotStart: visit!.slotStart! });
        router.replace({ pathname: "/case/[id]", params: { id: draft.visitCaseRef } });
        return;
      }
      const created = await submitCase(draft, draft.documents ?? []);
      router.dismissTo("/home");
      router.push({ pathname: "/case/[id]", params: { id: created.id, submitted: "1" } });
      await clear();
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 422) {
        setError(t.family.visitSlotGone);
        router.replace("/new-case/visit-time");
        return;
      }
      setError(errorText(t, cause));
      setBusy(false);
    }
  }

  const when = new Date(visit.slotStart).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

  return (
    <Screen
      header={<BackHeader />}
      footer={
        <>
          <ErrorText message={error} />
          <Button label={t.family.visitConfirm} onPress={() => void confirm()} loading={busy} />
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
