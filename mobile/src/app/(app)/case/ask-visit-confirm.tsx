import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";

import { VisitConfirmForm } from "@/components/visit-confirm-form";
import { useVisitAsk } from "@/context/visit-ask";
import { errorText, useT } from "@/i18n";
import { ApiError } from "@/services/api";
import { requestCaseVisit } from "@/services/visits";

export default function AskVisitConfirm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ask, clear } = useVisitAsk();
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const visit = ask?.visit;
  if (!ask || ask.caseRef !== id || !visit?.slotStart) return <Redirect href={{ pathname: "/case/ask-visit-time", params: { id } }} />;

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await requestCaseVisit(id, { ...visit!, slotStart: visit!.slotStart! });
      clear();
      router.replace({ pathname: "/case/[id]", params: { id } });
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 422) {
        setError(t.family.visitSlotGone);
        router.replace({ pathname: "/case/ask-visit-time", params: { id } });
        return;
      }
      setError(errorText(t, cause));
      setBusy(false);
    }
  }

  return <VisitConfirmForm visit={{ ...visit, slotStart: visit.slotStart }} busy={busy} error={error} onConfirm={() => void confirm()} />;
}
