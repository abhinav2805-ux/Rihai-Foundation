import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";

import { FinishVisit } from "@/components/sathi/finish-visit";
import { VisitDetails } from "@/components/sathi/visit-details";
import { VisitPapers } from "@/components/sathi/visit-papers";
import { ListState, Notice } from "@/components/ui/display";
import { errorText, useT } from "@/i18n";
import { getVisitPapers, type MyVisit, type VisitPapers as Papers } from "@/services/sathi-visits";

/** After the code: papers, missing details, and the end of the visit. */
export function VisitWork({ visit, onDone }: { visit: MyVisit; onDone: () => void }) {
  const t = useT();
  const [papers, setPapers] = useState<Papers | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    getVisitPapers(visit.id)
      .then(setPapers)
      .catch((cause) => setError(errorText(t, cause)));
  }, [t, visit.id]);

  useEffect(() => {
    if (visit.matterRegistered) load();
  }, [load, visit.matterRegistered]);

  return (
    <View>
      <Notice icon="check-circle" text={t.sathiVisit.codeRight} boxed />
      {visit.matterRegistered ? (
        <ListState isLoading={!papers && !error} error={papers ? null : error} onRetry={load}>
          {papers ? (
            <>
              <VisitPapers visitId={visit.id} papers={papers} onSaved={setPapers} />
              <VisitDetails visitId={visit.id} papers={papers} onSaved={setPapers} />
            </>
          ) : null}
        </ListState>
      ) : (
        <View className="mt-3">
          <Notice icon="edit-3" text={t.sathiVisit.helpRegister} boxed />
        </View>
      )}
      <FinishVisit visitId={visit.id} hasPapers={!!papers?.documents.length} onDone={onDone} />
    </View>
  );
}
