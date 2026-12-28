import { Feather } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import { useCallback, useState } from "react";

import { CaseStep } from "@/components/case-step";
import { LocationFields } from "@/components/location-fields";
import { PoliceStationField } from "@/components/police-station-field";
import { Button, TextButton } from "@/components/ui/button";
import { ListState, PageIntro } from "@/components/ui/display";
import { DateField } from "@/components/ui/date-field";
import { SelectField, TextField } from "@/components/ui/fields";
import { useCaseDraft } from "@/context/case-draft";
import { useSession } from "@/context/session";
import { useRemoteList } from "@/hooks/use-remote-list";
import { useT } from "@/i18n";
import { listCaseTypes } from "@/services/cases";
import { colors } from "@/theme/colors";
import { todayIso } from "@/utils/format";
import type { CaseDraft } from "@/types";

type Incident = NonNullable<CaseDraft["incident"]>;

const MAX_DESCRIPTION = 5000;

export default function IncidentDetails() {
  const { draft, update, save } = useCaseDraft();
  const { language } = useSession();
  const t = useT();
  const { items: caseTypes, isLoading, error, reload } = useRemoteList(listCaseTypes);
  const [form, setForm] = useState<Incident>(
    () => ({
      caseType: "",
      state: draft.applicant?.state ?? "",
      district: draft.applicant?.district ?? "",
      policeStation: "",
      firNumber: "",
      sections: "",
      description: "",
      courtName: "",
      courtCaseNo: "",
      cnrNumber: "",
      nextDate: "",
      ...draft.incident,
    })
  );

  const set = useCallback((patch: Partial<Incident>) => {
    setForm((current) => ({ ...current, ...patch }));
  }, []);

  if (!draft.applicant) return <Redirect href="/new-case" />;

  const criminal = caseTypes.find((type) => type.code === form.caseType)?.group === "criminal";
  const valid =
    !!form.caseType &&
    !!form.state &&
    !!form.district.trim() &&
    (!criminal || !!form.policeStation.trim()) &&
    !!form.description.trim() &&
    (!form.nextDate.trim() ||
      (/^\d{4}-\d{2}-\d{2}$/.test(form.nextDate.trim()) && form.nextDate.trim() >= todayIso()));

  async function next() {
    await save(update({ incident: form }));
    router.push("/new-case/review");
  }

  async function saveAndExit() {
    await save(update({ incident: form }));
    router.dismissTo("/home");
  }

  return (
    <CaseStep
      step={2}
      footer={
        <>
          <Button
            label={t.family.continueReview}
            trailingIcon="arrow-right"
            onPress={next}
            disabled={!valid}
          />
          <TextButton label={t.family.saveDraft} tone="muted" onPress={saveAndExit} className="mt-1" />
        </>
      }
    >
      <PageIntro
        icon={<Feather name="file-text" size={32} color={colors.ink} />}
        title={t.family.incidentTitle}
        subtitle={t.family.incidentSubtitle}
      />

      <ListState isLoading={isLoading} error={error} onRetry={reload}>
        <SelectField
          label={t.family.caseType}
          required
          placeholder={t.family.selectCaseType}
          value={form.caseType}
          options={caseTypes.map((type) => ({
            value: type.code,
            label: language === "en" ? type.nameEn : type.nameHi,
          }))}
          onChange={(caseType) => set({ caseType })}
        />
      </ListState>
      <LocationFields
        state={form.state}
        district={form.district}
        onChange={(place) => set({ ...place, policeStation: "" })}
      />
      <PoliceStationField
        state={form.state}
        district={form.district}
        value={form.policeStation}
        onChange={(policeStation) => set({ policeStation })}
        required={criminal}
      />
      <TextField
        voice
        label={t.family.whatHappened}
        required
        placeholder={t.family.describe}
        multiline
        maxLength={MAX_DESCRIPTION}
        style={{ fontSize: 16, minHeight: 120, textAlignVertical: "top" }}
        value={form.description}
        onChangeText={(description) => set({ description })}
        helperRight={`${form.description.length}/${MAX_DESCRIPTION}`}
      />
      <TextField
        label={t.family.firNumber}
        optional
        placeholder={t.family.firPlaceholder}
        maxLength={60}
        value={form.firNumber}
        onChangeText={(firNumber) => set({ firNumber })}
      />
      <TextField
        label={t.family.sections}
        optional
        placeholder={t.family.sectionsPlaceholder}
        maxLength={300}
        value={form.sections}
        onChangeText={(sections) => set({ sections })}
      />
      <TextField
        label={t.family.courtName}
        optional
        placeholder={t.family.courtPlaceholder}
        maxLength={200}
        value={form.courtName}
        onChangeText={(courtName) => set({ courtName })}
      />
      <TextField
        label={t.family.caseNumber}
        optional
        maxLength={100}
        value={form.courtCaseNo}
        onChangeText={(courtCaseNo) => set({ courtCaseNo })}
      />
      <TextField
        label={t.family.cnr}
        optional
        maxLength={30}
        value={form.cnrNumber}
        onChangeText={(cnrNumber) => set({ cnrNumber })}
      />
      <DateField
        label={t.family.nextDate}
        optional
        value={form.nextDate}
        onChange={(nextDate) => set({ nextDate })}
      />
    </CaseStep>
  );
}
