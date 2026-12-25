import { Redirect, router, useLocalSearchParams } from "expo-router";

import { VisitTimeForm } from "@/components/visit-time-form";
import { useVisitAsk } from "@/context/visit-ask";

export default function AskVisitTime() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ask, setVisit } = useVisitAsk();
  if (!ask || ask.caseRef !== id || !ask.visit) return <Redirect href={{ pathname: "/case/ask-visit", params: { id } }} />;
  return (
    <VisitTimeForm
      onPick={async (slot) => {
        setVisit({ ...ask.visit!, slotStart: slot });
        router.push({ pathname: "/case/ask-visit-confirm", params: { id } });
      }}
    />
  );
}
