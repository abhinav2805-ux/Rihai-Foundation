import { Redirect, router } from "expo-router";
import { useState } from "react";

import { VisitConfirmForm } from "@/components/visit-confirm-form";
import { useVisitAsk } from "@/context/visit-ask";
import { errorText, useT } from "@/i18n";
import { ApiError } from "@/services/api";
import { requestVisit } from "@/services/visits";

export default function VisitConfirm() {
  const { ask, clear } = useVisitAsk();
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const caseId = ask?.caseId ?? null;
  const visit = ask?.visit;
  const slotStart = visit?.slotStart;
  // The request is cleared after it is sent, just before this screen closes.
  if (!visit || !slotStart) return busy ? null : <Redirect href="/visit/time" />;
  const chosen = { ...visit, slotStart };

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      const { id } = await requestVisit(caseId, chosen);
      if (caseId) {
        router.dismissTo({ pathname: "/case/[id]", params: { id: caseId } });
      } else {
        router.dismissTo("/home");
        router.push({ pathname: "/visit/[id]", params: { id } });
      }
      clear();
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === "slot_gone") {
        router.dismissTo({ pathname: "/visit/time", params: { gone: "1" } });
        return;
      }
      setError(errorText(t, cause));
      setBusy(false);
    }
  }

  return <VisitConfirmForm visit={chosen} busy={busy} error={error} onConfirm={() => void confirm()} />;
}
