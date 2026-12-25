import { Redirect, router } from "expo-router";
import { useState } from "react";

import { VisitConfirmForm } from "@/components/visit-confirm-form";
import { useCaseDraft } from "@/context/case-draft";
import { errorText, useT } from "@/i18n";
import { ApiError } from "@/services/api";
import { submitCase } from "@/services/cases";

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
      const created = await submitCase(draft, draft.documents ?? []);
      router.dismissTo("/home");
      router.push({ pathname: "/case/[id]", params: { id: created.id, submitted: "1" } });
      await clear();
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === "slot_gone") {
        router.dismissTo({ pathname: "/new-case/visit-time", params: { gone: "1" } });
        return;
      }
      setError(errorText(t, cause));
      setBusy(false);
    }
  }

  return <VisitConfirmForm visit={{ ...visit, slotStart: visit.slotStart }} busy={busy} error={error} onConfirm={() => void confirm()} />;
}
