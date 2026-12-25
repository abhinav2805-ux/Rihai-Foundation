import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { type ScrollViewInstance, View } from "react-native";

import { AttachmentPicker } from "@/components/attachment-picker";
import { TeamAllotment } from "@/components/team/allotment";
import { confirmAction } from "@/components/team/confirm";
import { statusLabel } from "@/components/team/labels";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ErrorText, ListRow, ListState, SectionLabel } from "@/components/ui/display";
import { DateField } from "@/components/ui/date-field";
import { SelectField, TextField } from "@/components/ui/fields";
import { CheckboxRow } from "@/components/ui/selection";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { uploadCaseDocuments } from "@/services/cases";
import { openDocument } from "@/services/files";
import { checkTeamReview, getTeamCase, patchTeamCase, sendTeamUpdate } from "@/services/team";
import type { Attachment } from "@/types";
import type { TeamCaseDetail } from "@/types/team";

const STATUSES = ["New", "Under review", "In progress", "Hearing scheduled", "Bail granted"];

export default function TeamCaseDetail() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [data, setData] = useState<TeamCaseDetail | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const [summary, setSummary] = useState("");
  const [courtName, setCourtName] = useState("");
  const [courtCaseNo, setCourtCaseNo] = useState("");
  const [cnr, setCnr] = useState("");
  const [reason, setReason] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [files, setFiles] = useState<Attachment[]>([]);
  const [updateNote, setUpdateNote] = useState("");
  const [hearing, setHearing] = useState("");
  const [showFamily, setShowFamily] = useState(true);
  const { run, busy } = useSubmit();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const summaryY = useRef(0);
  const [focusSummary, setFocusSummary] = useState(false);

  function goToSummary() {
    scrollRef.current?.scrollTo({ y: Math.max(0, summaryY.current - 12), animated: true });
    setFocusSummary(true);
  }

  const reload = useCallback(() => {
    if (!id) return;
    setLoading(true);
    getTeamCase(id)
      .then((next) => {
        setData(next);
        setStatus(next.caseInfo.status === "Advocate assigned" ? "Under review" : next.caseInfo.status);
        setNote(next.caseInfo.teamNote ?? "");
        setSummary(next.caseInfo.traineeSummary ?? "");
        setCourtName(next.caseInfo.courtName ?? "");
        setCourtCaseNo(next.caseInfo.courtCaseNo ?? "");
        setCnr(next.caseInfo.cnrNumber ?? "");
      })
      .catch(setError)
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    reload();
  }, [reload]);

  const info = data?.caseInfo;

  function save(body: Record<string, unknown>) {
    run(async () => {
      if (!id) return;
      try {
        await patchTeamCase(id, body);
        reload();
      } catch (cause) {
        setError(cause);
      }
    });
  }

  return (
    <Screen header={<BackHeader />} wide scrollRef={scrollRef}>
      <ListState isLoading={loading} error={error && !data ? errorText(t, error) : null} onRetry={reload}>
        {info ? (
          <>
            <AppText size="title" accessibilityRole="header">
              {info.caseId}
            </AppText>
            <AppText size="small" tone="secondary">
              {statusLabel(t, info.status)}
            </AppText>
            <SectionLabel>{t.team.personContact}</SectionLabel>
            <AppText>{info.clientName}</AppText>
            <AppText size="small">{info.clientPhone}</AppText>
            <AppText size="small">{info.personConcerned}</AppText>
            <AppText size="small">{info.relation}</AppText>
            <AppText size="small">
              {info.inCustody === true ? t.team.custodyYes : info.inCustody === false ? t.team.custodyNo : t.team.custodyUnknown}
            </AppText>
            <AppText size="small">{info.jailName}</AppText>
            <AppText size="small">{info.guardianName}</AppText>
            <AppText size="small">{info.alternatePhone}</AppText>
            <SectionLabel>{t.team.matter}</SectionLabel>
            <AppText size="small">{info.caseTypeName}</AppText>
            <AppText size="small">
              {info.district}, {info.state}
            </AppText>
            <AppText size="small">{info.policeStation}</AppText>
            <AppText size="small">{info.firNumber}</AppText>
            <AppText size="small">{info.description}</AppText>
            <SectionLabel>{t.team.court}</SectionLabel>
            <TextField label={t.team.courtName} value={courtName} onChangeText={setCourtName} />
            <TextField label={t.team.courtCaseNo} value={courtCaseNo} onChangeText={setCourtCaseNo} />
            <TextField label={t.team.cnrNumber} value={cnr} onChangeText={setCnr} />
            <SectionLabel>{t.team.documents}</SectionLabel>
            {data.documents.map((file) => (
              <ListRow
                key={file.id}
                icon="file"
                title={file.name}
                onPress={() => openDocument(`/files/${file.id}`, file.name, file.type)}
              />
            ))}
            <AttachmentPicker files={files} onChange={setFiles} />
            <Button
              label={t.team.addDocuments}
              disabled={!files.length}
              loading={busy}
              onPress={() =>
                run(async () => {
                  try {
                    await uploadCaseDocuments(info.id, files);
                    setFiles([]);
                    reload();
                  } catch (cause) {
                    setError(cause);
                  }
                })
              }
            />
            <SectionLabel>{t.team.updates}</SectionLabel>
            {data.updates.map((item) => (
              <AppText key={item.id} size="small" className="mb-2">
                {item.note || item.type}
              </AppText>
            ))}
            <TextField label={t.team.addUpdate} value={updateNote} onChangeText={setUpdateNote} />
            <DateField label={t.member.hearingDate} value={hearing} onChange={setHearing} optional />
            <CheckboxRow checked={showFamily} onToggle={() => setShowFamily(!showFamily)} label={t.team.showFamily} />
            <Button
              label={t.team.addUpdate}
              loading={busy}
              onPress={() =>
                run(async () => {
                  try {
                    await sendTeamUpdate(info.id, {
                      type: hearing ? "hearing" : "general",
                      hearingDate: hearing || undefined,
                      note: updateNote,
                      visibleToFamily: showFamily,
                    });
                    setUpdateNote("");
                    reload();
                  } catch (cause) {
                    setError(cause);
                  }
                })
              }
            />
            <SectionLabel>{t.team.teamNote}</SectionLabel>
            <TextField label={t.team.teamNote} value={note} onChangeText={setNote} />
            <TeamAllotment data={data} onSaved={reload} onNeedSummary={goToSummary} />
            <View
              onLayout={(event) => {
                summaryY.current = event.nativeEvent.layout.y;
              }}
            >
              <SectionLabel>{t.team.internSummary}</SectionLabel>
              <AppText size="caption" tone="muted" className="mb-2">
                {t.team.summaryHint}
              </AppText>
              <TextField
                label={t.team.internSummary}
                value={summary}
                onChangeText={setSummary}
                multiline
                autoFocus={focusSummary}
              />
            </View>
            <SelectField
              label={t.team.changeStatus}
              value={STATUSES.includes(status) ? status : "Under review"}
              placeholder={t.team.changeStatus}
              options={STATUSES.map((value) => ({ value, label: statusLabel(t, value) }))}
              onChange={setStatus}
            />
            <Button
              label={t.team.saveDetails}
              loading={busy}
              onPress={() =>
                save({
                  status,
                  teamNote: note,
                  traineeSummary: summary,
                  courtName,
                  courtCaseNo,
                  cnrNumber: cnr,
                })
              }
            />
            <Button
              label={info.isTest ? t.team.unmarkTest : t.team.markTest}
              variant="inverse"
              className="mt-2"
              onPress={() => save({ isTest: !info.isTest })}
            />
            <TextField label={t.team.closeReason} value={reason} onChangeText={setReason} />
            <View className="mt-2 gap-2">
              <Button
                label={t.team.closeCase}
                disabled={!reason.trim()}
                onPress={() =>
                  run(async () => {
                    if (!(await confirmAction(t.team.closeCase, t.team.confirmClose, t.team.confirm, t.common.cancel))) return;
                    try {
                      await patchTeamCase(info.id, { status: "Closed", closeReason: reason.trim() });
                      reload();
                    } catch (cause) {
                      setError(cause);
                    }
                  })
                }
              />
              <Button
                label={t.team.declineCase}
                variant="inverse"
                disabled={!reason.trim()}
                onPress={() =>
                  run(async () => {
                    if (!(await confirmAction(t.team.declineCase, t.team.confirmDecline, t.team.confirm, t.common.cancel))) return;
                    try {
                      await patchTeamCase(info.id, { status: "Declined", closeReason: reason.trim() });
                      reload();
                    } catch (cause) {
                      setError(cause);
                    }
                  })
                }
              />
            </View>
            <SectionLabel>{t.team.internReview}</SectionLabel>
            {data.review ? (
              <>
                <AppText size="small">{data.review.summary}</AppText>
                {data.review.fileId ? (
                  <ListRow
                    icon="file"
                    title={data.review.fileName || t.team.internReview}
                    onPress={() =>
                      openDocument(`/files/${data.review!.fileId}`, data.review!.fileName || "review", data.review!.fileType || "application/pdf")
                    }
                  />
                ) : null}
                {data.review.status === "submitted" ? (
                  <>
                    <Button
                      label={t.team.reviewChecked}
                      onPress={() =>
                        run(async () => {
                          if (!(await confirmAction(t.team.reviewChecked, t.team.confirmChecked, t.team.confirm, t.common.cancel))) return;
                          try {
                            await checkTeamReview(data.review!.id, "checked");
                            reload();
                          } catch (cause) {
                            setError(cause);
                          }
                        })
                      }
                    />
                    <TextField label={t.team.reason} value={reviewNote} onChangeText={setReviewNote} />
                    <Button
                      label={t.team.reviewReturn}
                      variant="inverse"
                      disabled={!reviewNote.trim()}
                      onPress={() =>
                        run(async () => {
                          try {
                            await checkTeamReview(data.review!.id, "returned", reviewNote.trim());
                            reload();
                          } catch (cause) {
                            setError(cause);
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
            <ErrorText message={error ? errorText(t, error) : null} />
          </>
        ) : null}
      </ListState>
    </Screen>
  );
}
