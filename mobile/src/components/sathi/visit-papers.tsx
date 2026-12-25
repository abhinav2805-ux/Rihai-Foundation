import { useState } from "react";
import { View } from "react-native";

import { AttachmentPicker } from "@/components/attachment-picker";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ErrorText, ListRow, Notice, SectionLabel } from "@/components/ui/display";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { openDocument } from "@/services/files";
import { addVisitPapers, type VisitPapers as Papers } from "@/services/sathi-visits";
import type { Attachment } from "@/types";

export function VisitPapers({ visitId, papers, onSaved }: { visitId: string; papers: Papers; onSaved: (next: Papers) => void }) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [files, setFiles] = useState<Attachment[]>([]);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function send() {
    run(async () => {
      setError(null);
      setSent(false);
      try {
        onSaved(await addVisitPapers(visitId, files));
        setFiles([]);
        setSent(true);
      } catch (cause) {
        setError(errorText(t, cause));
      }
    });
  }

  return (
    <View>
      <SectionLabel>{t.sathiVisit.papersTitle}</SectionLabel>
      <AppText size="small" tone="secondary" className="mb-3">
        {t.sathiVisit.papersHint}
      </AppText>
      {papers.documents.map((file) => (
        <ListRow
          key={file.id}
          icon="file-text"
          title={file.name}
          onPress={() => {
            openDocument(`/files/${file.id}`, file.name, file.type).catch(() => setError(t.family.couldNotOpen));
          }}
        />
      ))}
      <AttachmentPicker files={files} onChange={setFiles} />
      {sent ? <Notice icon="check-circle" text={t.sathiVisit.papersSent} /> : null}
      <ErrorText message={error} />
      {files.length ? <Button label={t.sathiVisit.papersSend} icon="upload" loading={busy} onPress={send} /> : null}
    </View>
  );
}
