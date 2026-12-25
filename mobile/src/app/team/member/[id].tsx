import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Image, Linking, View } from "react-native";

import { confirmAction } from "@/components/team/confirm";
import { approvalLabel, idStatusLabel, kindLabel, kindsForRole, roleLabel } from "@/components/team/labels";
import { IdFileField } from "@/components/id-file-field";
import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { ErrorText, ListRow, ListState, SectionLabel } from "@/components/ui/display";
import { SelectField, TextField } from "@/components/ui/fields";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { dropPrivateFile, loadPrivateFile, openDocument } from "@/services/files";
import { addTeamMemberDocument, getTeamMember, reviewTeamDocument, setTeamApproval } from "@/services/team";
import type { Attachment } from "@/types";
import type { TeamMemberDetail } from "@/types/team";

export default function TeamMemberDetail() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [member, setMember] = useState<TeamMemberDetail | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState("");
  const [kind, setKind] = useState("");
  const [file, setFile] = useState<Attachment | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const { run, busy } = useSubmit();

  const reload = useCallback(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    getTeamMember(id)
      .then(setMember)
      .catch(setError)
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    reload();
  }, [reload]);

  const doc = member?.documents.find((item) => item.fileId) ?? member?.documents[0];
  useEffect(() => {
    let live = true;
    let uri: string | null = null;
    setPreview(null);
    if (!doc?.fileId || !doc.fileType?.startsWith("image/")) return;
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
  }, [doc?.fileId, doc?.fileName, doc?.fileType]);

  const kinds = kindsForRole(member?.user.role ?? "");
  const accepted = member?.documents.some(
    (item) => (kinds as readonly string[]).includes(item.kind) && item.fileId && item.status === "accepted"
  );
  const agreed = member?.consents.some((item) => item.kind === "volunteer_agreement");
  const approveBlocked =
    member?.user.role === "volunteer" ? (!accepted ? t.team.approveNeedId : !agreed ? t.team.approveNeedAgreement : null)
    : !accepted ? t.team.approveNeedId
    : null;

  function act(title: string, message: string, action: () => Promise<void>) {
    run(async () => {
      if (!(await confirmAction(title, message, t.team.confirm, t.common.cancel))) return;
      try {
        await action();
        reload();
      } catch (cause) {
        setError(cause);
      }
    });
  }

  return (
    <Screen header={<BackHeader />} wide>
      <ListState isLoading={loading} error={error ? errorText(t, error) : null} onRetry={reload}>
        {member ? (
          <>
            <AppText size="title" accessibilityRole="header">
              {member.user.name}
            </AppText>
            <AppText size="small" tone="secondary" className="mt-1">
              {roleLabel(t, member.user.role)} · {approvalLabel(t, member.user.approval)}
            </AppText>
            <AppText className="mt-2">{member.user.phone}</AppText>
            <View className="mt-2 flex-row gap-3">
              <TextButton label={t.team.call} onPress={() => Linking.openURL(`tel:${member.user.phone}`)} />
              <TextButton label={t.team.whatsapp} onPress={() => Linking.openURL(`https://wa.me/91${member.user.phone}`)} />
            </View>
            <AppText size="small" className="mt-2">
              {member.user.district}, {member.user.state}
            </AppText>
            <SectionLabel>{t.team.roleDetails}</SectionLabel>
            {Object.entries(member.profile ?? {}).map(([key, value]) =>
              value == null || value === "" ? null : (
                <AppText key={key} size="small">
                  {Array.isArray(value) ? value.join(", ") : String(value)}
                </AppText>
              )
            )}
            {member.user.role === "volunteer" ? (
              <AppText size="small" className="mt-2">
                {agreed ? t.team.agreementYes : t.team.agreementNo}
              </AppText>
            ) : null}
            <SectionLabel>{idStatusLabel(t, doc?.status === "accepted" ? "accepted" : doc?.status === "pending" ? "waiting" : doc ? "rejected" : "missing")}</SectionLabel>
            {preview ? <Image source={{ uri: preview }} style={{ marginTop: 8, height: 224, width: "100%" }} resizeMode="contain" /> : null}
            {doc?.fileId && doc.fileType === "application/pdf" ? (
              <Button
                label={doc.fileName || t.team.idKind}
                onPress={() => openDocument(`/files/${doc.fileId}`, doc.fileName || "id.pdf", doc.fileType || "application/pdf")}
              />
            ) : null}
            {doc && doc.status === "pending" ? (
              <View className="mt-3 gap-2">
                <Button
                  label={t.team.idCorrect}
                  onPress={() =>
                    act(t.team.idCorrect, t.team.confirmIdOk, async () => {
                      await reviewTeamDocument(doc.id, "accepted");
                    })
                  }
                  loading={busy}
                />
                <Button
                  label={t.team.idWrong}
                  variant="inverse"
                  onPress={() =>
                    act(t.team.idWrong, t.team.confirmIdNo, async () => {
                      await reviewTeamDocument(doc.id, "rejected");
                    })
                  }
                />
              </View>
            ) : null}
            <SectionLabel>{t.team.addId}</SectionLabel>
            <SelectField
              label={t.team.idKind}
              value={kind}
              placeholder={t.team.idKind}
              options={kinds.map((value) => ({ value, label: kindLabel(t, value) }))}
              onChange={setKind}
            />
            <IdFileField label={t.team.addId} hint={t.team.idKind} chooseLabel={t.team.addId} file={file} onChange={setFile} />
            <Button
              label={t.team.addId}
              disabled={!file || !kind}
              loading={busy}
              onPress={() =>
                run(async () => {
                  if (!file || !id) return;
                  try {
                    setMember(await addTeamMemberDocument(id, kind, file));
                    setFile(null);
                  } catch (cause) {
                    setError(cause);
                  }
                })
              }
            />
            <SectionLabel>{t.team.openCases}</SectionLabel>
            {member.openCases.length === 0 ? (
              <AppText size="small" tone="muted">
                {t.team.noOpenCases}
              </AppText>
            ) : (
              member.openCases.map((item) => (
                <ListRow key={item.id} icon="folder" title={item.caseId} subtitle={`${item.district}, ${item.state}`} />
              ))
            )}
            {member.user.teamNote ? (
              <>
                <SectionLabel>{t.team.teamNote}</SectionLabel>
                <AppText size="small">{member.user.teamNote}</AppText>
              </>
            ) : null}
            <TextField label={t.team.reason} value={note} onChangeText={setNote} />
            {approveBlocked ? <AppText size="small" tone="muted">{approveBlocked}</AppText> : null}
            <ErrorText message={error ? errorText(t, error) : null} />
            <View className="mt-3 gap-2">
              <Button
                label={t.team.approve}
                disabled={!!approveBlocked || member.user.approval === "approved"}
                loading={busy}
                onPress={() =>
                  act(t.team.approve, t.team.confirmApprove, async () => {
                    await setTeamApproval(member.user.id, "approved");
                  })
                }
              />
              <Button
                label={t.team.reject}
                variant="inverse"
                disabled={!note.trim()}
                onPress={() =>
                  act(t.team.reject, t.team.confirmReject, async () => {
                    await setTeamApproval(member.user.id, "rejected", note.trim());
                  })
                }
              />
              <Button
                label={t.team.suspend}
                variant="inverse"
                disabled={!note.trim()}
                onPress={() =>
                  act(t.team.suspend, t.team.confirmSuspend, async () => {
                    await setTeamApproval(member.user.id, "suspended", note.trim());
                  })
                }
              />
            </View>
          </>
        ) : null}
      </ListState>
    </Screen>
  );
}
