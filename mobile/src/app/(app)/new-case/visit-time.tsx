import { Redirect, router, useLocalSearchParams } from "expo-router";

import { VisitTimeForm } from "@/components/visit-time-form";
import { useCaseDraft } from "@/context/case-draft";

export default function VisitTime() {
  const { gone } = useLocalSearchParams<{ gone?: string }>();
  const { draft, update, save } = useCaseDraft();
  if (!draft.visit) return <Redirect href="/new-case/visit-address" />;
  return (
    <VisitTimeForm
      slotGone={!!gone}
      onPick={async (slot) => {
        await save(update({ visit: { ...draft.visit!, slotStart: slot } }));
        router.push("/new-case/visit-confirm");
      }}
    />
  );
}
