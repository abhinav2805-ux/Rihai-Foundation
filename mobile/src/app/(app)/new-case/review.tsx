import { Feather } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { AttachmentPicker } from "@/components/attachment-picker";
import { CaseStep } from "@/components/case-step";
import { VisitOffer } from "@/components/visit-offer";
import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { ErrorText, PageIntro, SectionLabel } from "@/components/ui/display";
import { useCaseDraft } from "@/context/case-draft";
import { listCaseTypes, submitCase } from "@/services/cases";
import { useSession } from "@/context/session";
import { useRemoteList } from "@/hooks/use-remote-list";
import { errorText, useT } from "@/i18n";
import { colors } from "@/theme/colors";
import { formatDayMonthYear } from "@/utils/format";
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
  const t = useT();
  const { items: caseTypes } = useRemoteList(listCaseTypes);
  const chosen = caseTypes.find((type) => type.code === draft.incident?.caseType);
  const caseTypeName = chosen ? (language === "hi" ? chosen.nameHi : chosen.nameEn) : "";
  const [files, setFiles] = useState<Attachment[]>(draft.documents ?? []);
  const [submitting, setSubmitting] = useState(false);
  const [offerOpen, setOfferOpen] = useState(false);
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
      // This path is the answer "No", so an address chosen earlier is not sent.
      const created = await submitCase({ ...draft, visit: null }, files);
      router.dismissTo("/home");
      router.push({ pathname: "/case/[id]", params: { id: created.id, submitted: "1" } });
      await clear();
    } catch (cause) {
      setError(errorText(t, cause));
      setSubmitting(false);
    }
  }

  return (
    <CaseStep
      step={3}
      footer={
        <>
          <ErrorText message={error} />
          <Button label={t.family.submit} icon="send" onPress={() => setOfferOpen(true)} loading={submitting} />
          <TextButton
            label={t.family.saveDraft}
            tone="muted"
            onPress={async () => {
              await save(update({ documents: files.map(({ file: _file, ...rest }) => rest) }));
              router.dismissTo("/home");
            }}
            className="mt-1"
          />
        </>
      }
    >
      <PageIntro
        icon={<Feather name="check-square" size={32} color={colors.ink} />}
        title={t.family.reviewTitle}
        subtitle={t.family.reviewSubtitle}
      />

      <View className="border-t border-line">
        <Row
          label={t.family.personNeeding}
          value={forSelf ? applicant.fullName : (beneficiary?.fullName ?? "")}
        />
        <Row label={t.family.caseType} value={caseTypeName} />
        <Row label={t.family.district} value={`${incident.district}, ${incident.state}`} />
        <Row label={t.family.policeStation} value={incident.policeStation} />
        <Row label={t.family.firNumber} value={incident.firNumber} />
        <Row label={t.family.sections} value={incident.sections} />
        <Row label={t.family.courtName} value={incident.courtName} />
        <Row label={t.family.caseNumber} value={incident.courtCaseNo} />
        <Row label={t.family.cnr} value={incident.cnrNumber} />
        <Row label={t.family.nextDate} value={formatDayMonthYear(incident.nextDate)} />
        <Row label={t.family.whatHappened} value={incident.description} />
        {draft.visit ? <Row label={t.family.visitHouse} value={`${draft.visit.house}, ${draft.visit.area}`} /> : null}
      </View>

      <SectionLabel>{t.family.documentsOptional}</SectionLabel>
      <AttachmentPicker
        files={files}
        keepForDraft
        onChange={(next) => {
          setFiles(next);
          void save(update({ documents: next.map(({ file: _file, ...rest }) => rest) }));
        }}
      />

      <VisitOffer
        open={offerOpen}
        onClose={() => setOfferOpen(false)}
        onYes={() => {
          setOfferOpen(false);
          update({ documents: files });
          router.push("/new-case/visit-address");
        }}
        onNo={() => {
          setOfferOpen(false);
          void submit();
        }}
      />
    </CaseStep>
  );
}
