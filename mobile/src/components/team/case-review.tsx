import { useState } from "react";
import { View } from "react-native";

import { confirmAction } from "@/components/team/confirm";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ListRow, SectionLabel } from "@/components/ui/display";
import { TextField } from "@/components/ui/fields";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { caseFilePath, openDocument } from "@/services/files";
import { checkTeamReview } from "@/services/team";
import type { TeamCaseDetail } from "@/types/team";

export function CaseReview({ data, onSaved }: { data: TeamCaseDetail; onSaved: () => void }) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const review = data.review;

  return (
    <View>
      <SectionLabel>{t.team.internReview}</SectionLabel>
      {review ? (
        <>
          <AppText size="small">{review.summary}</AppText>
          {review.fileId ? (
            <ListRow
              icon="file"
              title={review.fileName || t.team.internReview}
              onPress={() => {
                setError(null);
                openDocument(caseFilePath(review.fileId!, data.caseInfo.id), review.fileName || "review", review.fileType || "application/pdf").catch(
                  () => setError(t.family.couldNotOpen)
                );
              }}
            />
          ) : null}
          {error ? (
            <AppText size="small" tone="danger" className="mb-2">
              {error}
            </AppText>
          ) : null}
          {review.status === "submitted" ? (
            <>
              <Button
                label={t.team.reviewChecked}
                loading={busy}
                onPress={() =>
                  run(async () => {
                    if (!(await confirmAction(t.team.reviewChecked, t.team.confirmChecked, t.team.confirm, t.common.cancel))) return;
                    setError(null);
                    try {
                      await checkTeamReview(review.id, "checked");
                      onSaved();
                    } catch (cause) {
                      setError(errorText(t, cause));
                    }
                  })
                }
              />
              <TextField label={t.team.reason} value={note} onChangeText={setNote} />
              <Button
                label={t.team.reviewReturn}
                variant="inverse"
                disabled={!note.trim()}
                onPress={() =>
                  run(async () => {
                    setError(null);
                    try {
                      await checkTeamReview(review.id, "returned", note.trim());
                      onSaved();
                    } catch (cause) {
                      setError(errorText(t, cause));
                    }
                  })
                }
              />
            </>
          ) : null}
        </>
      ) : (
        <AppText size="small" tone="muted">
          {t.team.noReview}
        </AppText>
      )}
    </View>
  );
}
