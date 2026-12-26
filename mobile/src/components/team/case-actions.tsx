import { useState } from "react";
import { View } from "react-native";

import { AttachmentPicker } from "@/components/attachment-picker";
import { confirmAction } from "@/components/team/confirm";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ListRow, SectionLabel } from "@/components/ui/display";
import { DateField } from "@/components/ui/date-field";
import { TextField } from "@/components/ui/fields";
import { CheckboxRow } from "@/components/ui/selection";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { uploadCaseDocuments } from "@/services/cases";
import { caseFilePath, openDocument } from "@/services/files";
import { checkTeamReview, patchTeamCase, sendTeamUpdate } from "@/services/team";
import type { Attachment } from "@/types";
import type { TeamCaseDetail } from "@/types/team";

function ActionError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <AppText size="small" tone="danger" className="mb-2">
      {message}
    </AppText>
  );
}

export function CaseDocuments({
  data,
  files,
  onFiles,
  onSaved,
}: {
  data: TeamCaseDetail;
  files: Attachment[];
  onFiles: (files: Attachment[]) => void;
  onSaved: () => void;
}) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [error, setError] = useState<string | null>(null);
  const caseRef = data.caseInfo.id;

  return (
    <View>
      <SectionLabel>{t.team.documents}</SectionLabel>
      {data.documents.map((file) => (
        <ListRow
          key={file.id}
          icon="file"
          title={file.name}
          onPress={() => {
            setError(null);
            openDocument(caseFilePath(file.id, caseRef), file.name, file.type).catch(() => setError(t.family.couldNotOpen));
          }}
        />
      ))}
      <AttachmentPicker files={files} onChange={onFiles} />
      <ActionError message={error} />
      <Button
        label={t.team.addDocuments}
        disabled={!files.length}
        loading={busy}
        onPress={() =>
          run(async () => {
            setError(null);
            try {
              await uploadCaseDocuments(caseRef, files);
              onFiles([]);
              onSaved();
            } catch (cause) {
              setError(errorText(t, cause));
            }
          })
        }
      />
    </View>
  );
}

export function CaseUpdates({ data, onSaved }: { data: TeamCaseDetail; onSaved: () => void }) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [note, setNote] = useState("");
  const [hearing, setHearing] = useState("");
  const [showFamily, setShowFamily] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const canSend = !!note.trim() || !!hearing;

  return (
    <View>
      <SectionLabel>{t.team.updates}</SectionLabel>
      {data.updates.map((item) => (
        <AppText key={item.id} size="small" className="mb-2">
          {item.note || item.type}
        </AppText>
      ))}
      <TextField label={t.team.addUpdate} value={note} onChangeText={setNote} />
      <DateField label={t.member.hearingDate} value={hearing} onChange={setHearing} optional />
      <CheckboxRow checked={showFamily} onToggle={() => setShowFamily(!showFamily)} label={t.team.showFamily} />
      <ActionError message={error} />
      <Button
        label={t.team.addUpdate}
        disabled={!canSend}
        loading={busy}
        onPress={() =>
          run(async () => {
            setError(null);
            try {
              await sendTeamUpdate(data.caseInfo.id, {
                type: hearing ? "hearing" : "general",
                hearingDate: hearing || undefined,
                note,
                visibleToFamily: showFamily,
              });
              setNote("");
              setHearing("");
              onSaved();
            } catch (cause) {
              setError(errorText(t, cause));
            }
          })
        }
      />
    </View>
  );
}
