import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Linking, Pressable, View } from "react-native";

import { AttachmentPicker } from "@/components/attachment-picker";
import { StatusBadge } from "@/components/case-card";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import {
  ErrorText,
  ListRow,
  ListState,
  Notice,
  SectionLabel,
} from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useSession } from "@/context/session";
import { useRemoteList } from "@/hooks/use-remote-list";
import { errorText, useT } from "@/i18n";
import { getCase, uploadCaseDocuments } from "@/services/cases";
import { getCaseVisit } from "@/services/visits";
import { useCaseDraft } from "@/context/case-draft";
import { caseFilePath, openDocument } from "@/services/files";
import { colors } from "@/theme/colors";
import type { Attachment, CaseDetail, CaseFile, CaseUpdate } from "@/types";
import { formatDate } from "@/utils/format";

function FileRow({ file, caseRef }: { file: CaseFile; caseRef: string }) {
  const t = useT();
  const [error, setError] = useState<string | null>(null);

  async function open() {
    setError(null);
    const path = caseFilePath(file.id, caseRef);
    try {
      await openDocument(path, file.name, file.type);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t.family.couldNotOpen);
    }
  }

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.family.openFile(file.name)}
        onPress={open}
        className="min-h-[48px] flex-row items-center active:opacity-60"
      >
        <Feather name="file-text" size={18} color={colors.ink} />
        <AppText size="small" numberOfLines={1} className="ml-3 flex-1">
          {file.name}
        </AppText>
        <Feather name="download" size={18} color={colors.muted} />
      </Pressable>
      <ErrorText message={error} />
    </View>
  );
}

function Details({ data, onChanged }: { data: CaseDetail; onChanged: () => void }) {
  const { language } = useSession();
  const t = useT();
  const { caseInfo, advocate, nextHearing, updates, documents } = data;
  const updateTitles: Record<CaseUpdate["type"], string> = {
    hearing: t.family.hearingScheduled,
    order: t.family.orderJudgment,
    bail: t.family.bailGranted,
    docs: t.family.documentsNeeded,
    general: t.family.caseUpdate,
    closed: t.family.matterClosed,
  };
  const [files, setFiles] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasVisit, setHasVisit] = useState<boolean | null>(null);
  const { update, save } = useCaseDraft();

  useEffect(() => {
    void getCaseVisit(caseInfo.id)
      .then((visit) => setHasVisit(["Open", "Accepted", "On the way", "Arrived", "On hold"].includes(visit.status)))
      .catch(() => setHasVisit(false));
  }, [caseInfo.id]);

  async function upload() {
    setUploading(true);
    setError(null);
    try {
      await uploadCaseDocuments(caseInfo.id, files);
      setFiles([]);
      onChanged();
    } catch (cause) {
      setError(errorText(t, cause));
    }
    setUploading(false);
  }

  const rows = [
    { icon: "activity", caption: t.family.currentStatus, title: t.family.caseStatus[caseInfo.status as keyof typeof t.family.caseStatus] ?? caseInfo.status },
    { icon: "calendar", caption: t.family.nextHearing, title: nextHearing && formatDate(nextHearing) },
    { icon: "user", caption: t.family.personConcerned, title: caseInfo.personConcerned },
    { icon: "map-pin", caption: t.family.district, title: `${caseInfo.district}, ${caseInfo.state}` },
    { icon: "home", caption: t.family.policeStation, title: caseInfo.policeStation },
    { icon: "hash", caption: t.family.firNumber, title: caseInfo.firNumber },
    { icon: "book-open", caption: t.family.sections, title: caseInfo.sections },
    { icon: "home", caption: t.family.courtName, title: caseInfo.courtName },
    { icon: "hash", caption: t.family.caseNumber, title: caseInfo.courtCaseNo },
    { icon: "hash", caption: t.family.cnr, title: caseInfo.cnrNumber },
    { icon: "calendar", caption: t.family.nextDate, title: caseInfo.nextDate && formatDate(caseInfo.nextDate) },
    { icon: "clock", caption: t.family.submitted, title: formatDate(caseInfo.created) },
  ] as const;

  return (
    <>
      <View className="flex-row items-center justify-between">
        <AppText size="small" tone="muted">
          {caseInfo.caseId}
        </AppText>
        <StatusBadge status={caseInfo.appStatus} hasAdvocate={!!advocate} />
      </View>
      <AppText size="title" className="mb-5 mt-2" accessibilityRole="header">
        {language === "hi" ? caseInfo.caseTypeNameHi : caseInfo.caseTypeName}
      </AppText>
      {hasVisit ? (
        <Button
          label={t.family.visitCard}
          onPress={() => router.push({ pathname: "/case/visit", params: { id: caseInfo.id } })}
          className="mb-4"
        />
      ) : null}
      {hasVisit === false && caseInfo.appStatus !== "closed" ? (
        <Button
          label={t.family.visitAskAgain}
          onPress={async () => {
            await save(update({ visit: null, visitCaseRef: caseInfo.id, visitPlace: { state: caseInfo.state, district: caseInfo.district } }));
            router.push("/new-case/visit-address");
          }}
          className="mb-4"
        />
      ) : null}

      <View className="rounded-xl border border-line">
        {rows
          .filter((row) => !!row.title)
          .map((row, index) => (
            <View key={row.caption} className={index > 0 ? "border-t border-line" : ""}>
              <ListRow icon={row.icon} caption={row.caption} title={row.title as string} />
            </View>
          ))}
      </View>

      <SectionLabel>{t.family.discussion}</SectionLabel>
      {advocate ? (
        <View className="rounded-xl border border-line">
          <ListRow
            icon={advocate.phone ? "phone-call" : "user-check"}
            title={advocate.name}
            subtitle={advocate.phone ? `+91 ${advocate.phone}` : undefined}
            onPress={
              advocate.phone ? () => Linking.openURL(`tel:+91${advocate.phone}`) : undefined
            }
          />
        </View>
      ) : (
        <AppText size="small" tone="muted">
          {t.family.noDiscussion}
        </AppText>
      )}

      {caseInfo.description ? (
        <>
          <SectionLabel>{t.family.whatHappened}</SectionLabel>
          <AppText size="small">{caseInfo.description}</AppText>
        </>
      ) : null}

      <SectionLabel>{t.family.updates}</SectionLabel>
      {updates.length === 0 ? (
        <AppText size="small" tone="muted">
          {t.family.noUpdatesYet}
        </AppText>
      ) : (
        updates.map((update) => (
          <View key={update.id} className="mb-3 rounded-xl border border-line p-4">
            <AppText size="small" weight="semibold">
              {updateTitles[update.type] ?? t.family.caseUpdate}
            </AppText>
            <AppText size="caption" tone="muted">
              {formatDate(update.time)}
            </AppText>
            {update.hearingDate ? (
              <AppText size="small" className="mt-2">
                {t.family.hearingOn(formatDate(update.hearingDate))}
              </AppText>
            ) : null}
            {update.note ? (
              <AppText size="small" tone="secondary" className="mt-2">
                {update.note}
              </AppText>
            ) : null}
            {update.files.map((file) => (
              <FileRow key={file.id} file={file} caseRef={caseInfo.id} />
            ))}
          </View>
        ))
      )}

      <SectionLabel>{t.family.documents}</SectionLabel>
      {documents.map((file) => (
        <FileRow key={file.id} file={file} caseRef={caseInfo.id} />
      ))}
      {data.hasOlderDocumentsInDrive ? (
        <Notice icon="info" text={t.family.olderDocs} />
      ) : null}
      <AttachmentPicker files={files} onChange={setFiles} />
      <ErrorText message={error} />
      {files.length > 0 ? (
        <Button label={t.family.uploadDocs} icon="upload" onPress={upload} loading={uploading} />
      ) : null}
    </>
  );
}

export default function CaseDetails() {
  const t = useT();
  const { id, submitted } = useLocalSearchParams<{ id: string; submitted?: string }>();
  const load = useCallback(async () => [await getCase(id)], [id]);
  const { items, isLoading, error, reload } = useRemoteList(load);
  const data = items[0];

  return (
    <Screen header={<BackHeader />}>
      {submitted ? (
        <View className="mb-5">
          <Notice
            icon="check-circle"
            boxed
            text={t.family.submittedNotice}
          />
        </View>
      ) : null}
      {/* Keep what is on screen if a refresh fails. */}
      <ListState isLoading={isLoading} error={data ? null : error} onRetry={reload}>
        {data ? <Details data={data} onChanged={reload} /> : null}
      </ListState>
    </Screen>
  );
}
