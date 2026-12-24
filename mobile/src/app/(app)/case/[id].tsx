import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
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
import { getCase, uploadCaseDocuments } from "@/services/cases";
import { openDocument } from "@/services/files";
import { colors } from "@/theme/colors";
import type { Attachment, CaseDetail, CaseFile, CaseUpdate } from "@/types";
import { formatDate } from "@/utils/format";

const UPDATE_TITLES: Record<CaseUpdate["type"], string> = {
  hearing: "Hearing scheduled",
  order: "Order / judgment",
  bail: "Bail granted",
  docs: "Documents needed",
  general: "Case update",
  closed: "Matter closed",
};

function FileRow({ file, caseRef }: { file: CaseFile; caseRef: string }) {
  const [error, setError] = useState<string | null>(null);

  async function open() {
    setError(null);
    // Documents from before this server are kept in the case's Drive folder.
    const path = file.id.startsWith("drive_")
      ? `/cases/${caseRef}/drive-documents/${file.id.slice("drive_".length)}`
      : `/files/${file.id}`;
    try {
      await openDocument(path, file.name, file.type);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not open the file.");
    }
  }

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${file.name}`}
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
  const { caseInfo, advocate, nextHearing, updates, documents } = data;
  const [files, setFiles] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload() {
    setUploading(true);
    setError(null);
    try {
      await uploadCaseDocuments(caseInfo.id, files);
      setFiles([]);
      onChanged();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not upload your documents.");
    }
    setUploading(false);
  }

  const rows = [
    { icon: "activity", caption: "Current status", title: caseInfo.status },
    { icon: "calendar", caption: "Next hearing", title: nextHearing && formatDate(nextHearing) },
    { icon: "user", caption: "Person concerned", title: caseInfo.personConcerned },
    { icon: "map-pin", caption: "District", title: `${caseInfo.district}, ${caseInfo.state}` },
    { icon: "home", caption: "Police station", title: caseInfo.policeStation },
    { icon: "hash", caption: "FIR number", title: caseInfo.firNumber },
    { icon: "book-open", caption: "Sections", title: caseInfo.sections },
    { icon: "home", caption: "Court name", title: caseInfo.courtName },
    { icon: "hash", caption: "Case number", title: caseInfo.courtCaseNo },
    { icon: "hash", caption: "CNR number", title: caseInfo.cnrNumber },
    { icon: "calendar", caption: "Next date", title: caseInfo.nextDate && formatDate(caseInfo.nextDate) },
    { icon: "clock", caption: "Submitted", title: formatDate(caseInfo.created) },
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

      <View className="rounded-xl border border-line">
        {rows
          .filter((row) => !!row.title)
          .map((row, index) => (
            <View key={row.caption} className={index > 0 ? "border-t border-line" : ""}>
              <ListRow icon={row.icon} caption={row.caption} title={row.title as string} />
            </View>
          ))}
      </View>

      <SectionLabel>Discussion with an advocate</SectionLabel>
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
          No discussion with an advocate has been arranged yet.
        </AppText>
      )}

      {caseInfo.description ? (
        <>
          <SectionLabel>What happened</SectionLabel>
          <AppText size="small">{caseInfo.description}</AppText>
        </>
      ) : null}

      <SectionLabel>Updates</SectionLabel>
      {updates.length === 0 ? (
        <AppText size="small" tone="muted">
          No updates yet.
        </AppText>
      ) : (
        updates.map((update) => (
          <View key={update.id} className="mb-3 rounded-xl border border-line p-4">
            <AppText size="small" weight="semibold">
              {UPDATE_TITLES[update.type] ?? "Case update"}
            </AppText>
            <AppText size="caption" tone="muted">
              {formatDate(update.time)}
            </AppText>
            {update.hearingDate ? (
              <AppText size="small" className="mt-2">
                Hearing on {formatDate(update.hearingDate)}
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

      <SectionLabel>Documents</SectionLabel>
      {documents.map((file) => (
        <FileRow key={file.id} file={file} caseRef={caseInfo.id} />
      ))}
      {data.hasOlderDocumentsInDrive ? (
        <Notice icon="info" text="Older documents for this case are kept by the team." />
      ) : null}
      <AttachmentPicker files={files} onChange={setFiles} />
      <ErrorText message={error} />
      {files.length > 0 ? (
        <Button label="Upload documents" icon="upload" onPress={upload} loading={uploading} />
      ) : null}
    </>
  );
}

export default function CaseDetails() {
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
            text="Your case has been submitted. Our team will review it and keep you updated here."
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
