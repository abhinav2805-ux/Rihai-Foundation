import { Redirect, router } from "expo-router";

import { VisitAddressForm } from "@/components/visit-address-form";
import { useVisitAsk } from "@/context/visit-ask";
import { useT } from "@/i18n";

export default function VisitAddress() {
  const { ask, setVisit } = useVisitAsk();
  const t = useT();
  if (!ask) return <Redirect href="/home" />;

  return (
    <VisitAddressForm
      place={{ state: ask.state, district: ask.district }}
      initial={ask.visit}
      withoutLabel={ask.caseId ? t.common.cancel : t.family.visitWithout}
      onSave={(visit) => {
        setVisit(visit);
        router.push("/visit/time");
      }}
      onWithout={() => {
        if (ask.caseId) router.back();
        else router.replace("/new-case");
      }}
    />
  );
}
