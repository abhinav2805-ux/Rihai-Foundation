import { Feather } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { AttachmentPicker } from "@/components/attachment-picker";
import { CaseStep } from "@/components/case-step";
import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { ErrorText, PageIntro, SectionLabel } from "@/components/ui/display";
import { useCaseDraft } from "@/context/case-draft";
import { listCaseTypes, submitCase } from "@/services/cases";
import { useSession } from "@/context/session";
import { useRemoteList } from "@/hooks/use-remote-list";
import { colors } from "@/theme/colors";
import type { Attachment } from "@/types";

function Row({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <View className="border-b border-line py-3">
      <AppText size="caption" tone="muted">
        {label}
      </AppText>
      <AppText size="small">{value}</AppText>
    </View>
  );
}

export default function ReviewCase() {
  const { draft, update, save, clear } = useCaseDraft();
  const { language } = useSession();
  const { items: caseTypes } = useRemoteList(listCaseTypes);
  const chosen = caseTypes.find((type) => type.code === draft.incident?.caseType);
  const caseTypeName = chosen ? (language === "hi" ? chosen.nameHi : chosen.nameEn) : "";
  const [files, setFiles] = useState<Attachment[]>(draft.documents ?? []);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { applicant, beneficiary, incident } = draft;
  const forSelf = draft.beneficiaryKind === "myself";

  if (!applicant || !incident || (!forSelf && !beneficiary)) {
    // The draft is cleared after submitting, just before this screen closes.
    return submitting ? null : <Redirect href="/new-case" />;
  }

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      await save(update({ documents: files }));
      const created = await submitCase(draft, files);
      router.dismissTo("/home");
      router.push({ pathname: "/case/[id]", params: { id: created.id, submitted: "1" } });
      await clear();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not submit your case.");
      setSubmitting(false);
    }
  }

  return (
    <CaseStep step={3}>
      <PageIntro
        icon={<Feather name="check-square" size={32} color={colors.ink} />}
        title="Review and submit"
        subtitle="Check the details. Use the back arrow to change anything."
      />

      <View className="border-t border-line">
        <Row
          label="Person needing assistance"
          value={forSelf ? applicant.fullName : (beneficiary?.fullName ?? "")}
        />
        <Row label="Type of case" value={caseTypeName} />
        <Row label="District" value={`${incident.district}, ${incident.state}`} />
        <Row label="Police station" value={incident.policeStation} />
        <Row label="FIR number" value={incident.firNumber} />
        <Row label="Sections" value={incident.sections} />
        <Row label="Court name" value={incident.courtName} />
        <Row label="Case number" value={incident.courtCaseNo} />
        <Row label="CNR number" value={incident.cnrNumber} />
        <Row label="Next date" value={incident.nextDate} />
        <Row label="What happened" value={incident.description} />
      </View>

      <SectionLabel>Documents (optional)</SectionLabel>
      <AttachmentPicker
        files={files}
        keepForDraft
        onChange={(next) => {
          setFiles(next);
          void save(update({ documents: next.map(({ file: _file, ...rest }) => rest) }));
        }}
      />

      <ErrorText message={error} />
      <Button label="Submit case" icon="send" onPress={submit} loading={submitting} />
      <TextButton
        label="Save draft and exit"
        tone="muted"
        onPress={async () => {
          await save(update({ documents: files.map(({ file: _file, ...rest }) => rest) }));
          router.dismissTo("/home");
        }}
        className="mt-2"
      />
    </CaseStep>
  );
}
