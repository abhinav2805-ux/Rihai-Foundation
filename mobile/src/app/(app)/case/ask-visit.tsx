import { Redirect, router, useLocalSearchParams } from "expo-router";

import { VisitAddressForm } from "@/components/visit-address-form";
import { useVisitAsk } from "@/context/visit-ask";
import { useT } from "@/i18n";

export default function AskVisitAddress() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ask, setVisit, clear } = useVisitAsk();
  const t = useT();
  if (!ask || ask.caseRef !== id) return <Redirect href={{ pathname: "/case/[id]", params: { id } }} />;

  return (
    <VisitAddressForm
      place={{ state: ask.state, district: ask.district }}
      initial={ask.visit}
      withoutLabel={t.common.cancel}
      onSave={async (visit) => {
        setVisit(visit);
        router.push({ pathname: "/case/ask-visit-time", params: { id } });
      }}
      onWithout={() => {
        clear();
        router.back();
      }}
    />
  );
}
