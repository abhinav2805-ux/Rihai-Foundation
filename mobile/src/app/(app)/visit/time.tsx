import { Redirect, router, useLocalSearchParams } from "expo-router";

import { VisitTimeForm } from "@/components/visit-time-form";
import { useVisitAsk } from "@/context/visit-ask";

export default function VisitTime() {
  const { gone } = useLocalSearchParams<{ gone?: string }>();
  const { ask, setVisit } = useVisitAsk();
  const visit = ask?.visit;
  if (!visit) return <Redirect href="/visit/address" />;

  return (
    <VisitTimeForm
      slotGone={!!gone}
      onPick={(slotStart) => {
        setVisit({ ...visit, slotStart });
        router.push("/visit/confirm");
      }}
    />
  );
}
