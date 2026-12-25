import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Linking, View } from "react-native";

import { confirmAction } from "@/components/team/confirm";
import { approvalLabel, kindLabel, kindsForRole, roleLabel } from "@/components/team/labels";
import { MemberDocs } from "@/components/team/member-docs";
import { MemberProfile } from "@/components/team/member-profile";
import { IdFileField } from "@/components/id-file-field";
import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { ListRow, ListState, SectionLabel } from "@/components/ui/display";
import { SelectField, TextField } from "@/components/ui/fields";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { addTeamMemberDocument, getTeamMember, setTeamApproval } from "@/services/team";
import type { Attachment } from "@/types";
import type { TeamMemberDetail } from "@/types/team";

export default function TeamMemberDetail() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [member, setMember] = useState<TeamMemberDetail | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState("");
  const [kind, setKind] = useState("");
  const [file, setFile] = useState<Attachment | null>(null);
  const { run, busy } = useSubmit();

  const reload = useCallback(() => {
    if (!id) return;
    getTeamMember(id)
      .then(setMember)
      .catch(setError)
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    setLoading(true);
    setMember(null);
    setError(null);
    reload();
  }, [reload]);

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
      setActionError(null);
      try {
        await action();
        reload();
      } catch (cause) {
        setActionError(errorText(t, cause));
      }
    });
  }

  return (
    <Screen header={<BackHeader />} wide>
      <ListState isLoading={loading && !member} error={error && !member ? errorText(t, error) : null} onRetry={reload}>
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
              {[member.user.district, member.user.state].filter(Boolean).join(", ")}
            </AppText>
            <SectionLabel>{t.team.roleDetails}</SectionLabel>
            <MemberProfile profile={member.profile} />
            {member.user.role === "volunteer" ? (
              <AppText size="small" className="mt-2">
                {agreed ? t.team.agreementYes : t.team.agreementNo}
              </AppText>
            ) : null}
            <MemberDocs documents={member.documents} onSaved={reload} onReload={reload} />
            <SectionLabel>{t.team.addId}</SectionLabel>
            <SelectField
              label={t.team.idKind}
              value={kind}
              placeholder={t.team.idKind}
              options={kinds.map((value) => ({ value, label: kindLabel(t, value) }))}
              onChange={setKind}
            />
            <IdFileField label={t.team.addId} hint={t.team.idKind} chooseLabel={t.team.addId} file={file} onChange={setFile} />
            {actionError ? (
              <AppText size="small" tone="danger" className="mb-2">
                {actionError}
              </AppText>
            ) : null}
            <Button
              label={t.team.addId}
              disabled={!file || !kind}
              loading={busy}
              onPress={() =>
                run(async () => {
                  if (!file || !id) return;
                  setActionError(null);
                  try {
                    setMember(await addTeamMemberDocument(id, kind, file));
                    setFile(null);
                  } catch (cause) {
                    setActionError(errorText(t, cause));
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
                <ListRow
                  key={item.id}
                  icon="folder"
                  title={item.caseId}
                  subtitle={`${item.district}, ${item.state}`}
                  onPress={() => router.push({ pathname: "/team/case/[id]", params: { id: item.id } })}
                />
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
            {actionError ? (
              <AppText size="small" tone="danger" className="mt-2">
                {actionError}
              </AppText>
            ) : null}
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
