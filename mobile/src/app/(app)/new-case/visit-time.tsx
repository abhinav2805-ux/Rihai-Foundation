import { Redirect, router } from "expo-router";

import { VisitTimeForm } from "@/components/visit-time-form";
import { useCaseDraft } from "@/context/case-draft";

export default function VisitTime() {
  const { draft, update, save } = useCaseDraft();
  if (!draft.visit) return <Redirect href="/new-case/visit-address" />;
  return (
    <VisitTimeForm
      onPick={async (slot) => {
        await save(update({ visit: { ...draft.visit!, slotStart: slot } }));
        router.push("/new-case/visit-confirm");
      }}
    />
  );
}
