import { Redirect, router, useLocalSearchParams } from "expo-router";

import { VisitTimeForm } from "@/components/visit-time-form";
import { useVisitAsk } from "@/context/visit-ask";

export default function AskVisitTime() {
  const { id, gone } = useLocalSearchParams<{ id: string; gone?: string }>();
  const { ask, setVisit } = useVisitAsk();
  if (!ask || ask.caseRef !== id || !ask.visit) return <Redirect href={{ pathname: "/case/ask-visit", params: { id } }} />;
  return (
    <VisitTimeForm
      slotGone={!!gone}
      onPick={(slot) => {
        setVisit({ ...ask.visit!, slotStart: slot });
        router.push({ pathname: "/case/ask-visit-confirm", params: { id } });
      }}
    />
  );
}
