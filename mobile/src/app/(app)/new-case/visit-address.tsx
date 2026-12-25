import { Redirect, router } from "expo-router";

import { VisitAddressForm } from "@/components/visit-address-form";
import { useCaseDraft } from "@/context/case-draft";
import { useT } from "@/i18n";
import { submitCase } from "@/services/cases";

export default function VisitAddress() {
  const { draft, update, save, clear } = useCaseDraft();
  const t = useT();
  if (!draft.incident) return <Redirect href="/new-case/review" />;

  return (
    <VisitAddressForm
      place={draft.incident}
      initial={draft.visit ?? null}
      withoutLabel={t.family.visitWithout}
      onSave={async (visit) => {
        await save(update({ visit }));
        router.push("/new-case/visit-time");
      }}
      onWithout={async () => {
        try {
          const created = await submitCase(draft, draft.documents ?? []);
          router.dismissTo("/home");
          router.push({ pathname: "/case/[id]", params: { id: created.id, submitted: "1" } });
          await clear();
        } catch {
          // The form stays open so the user can try again.
        }
      }}
    />
  );
}
