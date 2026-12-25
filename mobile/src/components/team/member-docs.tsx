import { useEffect, useState } from "react";
import { Image, View } from "react-native";

import { confirmAction } from "@/components/team/confirm";
import { idStatusLabel, kindLabel } from "@/components/team/labels";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { SectionLabel } from "@/components/ui/display";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { dropPrivateFile, loadPrivateFile, openDocument } from "@/services/files";
import { reviewTeamDocument } from "@/services/team";
import type { TeamMemberDetail } from "@/types/team";

type Doc = TeamMemberDetail["documents"][number];

function MemberDoc({ doc, onSaved }: { doc: Doc; onSaved: () => void }) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    let uri: string | null = null;
    setPreview(null);
    if (!doc.fileId || !doc.fileType?.startsWith("image/")) return;
    loadPrivateFile(`/files/${doc.fileId}`, doc.fileName || "id")
      .then((next) => {
        uri = next;
        if (live) setPreview(next);
        else dropPrivateFile(next);
      })
      .catch(() => {});
    return () => {
      live = false;
      dropPrivateFile(uri);
    };
  }, [doc.fileId, doc.fileName, doc.fileType]);

  function review(status: "accepted" | "rejected", title: string, message: string) {
    run(async () => {
      if (!(await confirmAction(title, message, t.team.confirm, t.common.cancel))) return;
      setError(null);
      try {
        await reviewTeamDocument(doc.id, status);
        onSaved();
      } catch (cause) {
        setError(errorText(t, cause));
      }
    });
  }

  return (
    <View className="mb-4 rounded-xl border border-line p-4">
      <AppText weight="semibold">{kindLabel(t, doc.kind)}</AppText>
      <AppText size="caption" tone="muted">
        {idStatusLabel(t, doc.status === "pending" ? "waiting" : doc.fileId ? doc.status : "missing")}
      </AppText>
      {preview ? <Image source={{ uri: preview }} style={{ marginTop: 8, height: 224, width: "100%" }} resizeMode="contain" /> : null}
      {doc.fileId && doc.fileType === "application/pdf" ? (
        <Button
          label={doc.fileName || t.team.idKind}
          className="mt-2"
          onPress={() => openDocument(`/files/${doc.fileId}`, doc.fileName || "id.pdf", doc.fileType || "application/pdf")}
        />
      ) : null}
      {error ? (
        <AppText size="small" tone="danger" className="mt-2">
          {error}
        </AppText>
      ) : null}
      {doc.status === "pending" ? (
        <View className="mt-3 gap-2">
          <Button label={t.team.idCorrect} loading={busy} onPress={() => review("accepted", t.team.idCorrect, t.team.confirmIdOk)} />
          <Button label={t.team.idWrong} variant="inverse" onPress={() => review("rejected", t.team.idWrong, t.team.confirmIdNo)} />
        </View>
      ) : null}
    </View>
  );
}

export function MemberDocs({ documents, onSaved }: { documents: TeamMemberDetail["documents"]; onSaved: () => void }) {
  const t = useT();
  return (
    <>
      <SectionLabel>{t.team.idKind}</SectionLabel>
      {documents.length === 0 ? (
        <AppText size="small" tone="muted">
          {t.team.idMissing}
        </AppText>
      ) : (
        documents.map((doc) => <MemberDoc key={doc.id} doc={doc} onSaved={onSaved} />)
      )}
    </>
  );
}
