import { Feather } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import { useCallback, useState } from "react";

import { CaseStep } from "@/components/case-step";
import { LocationFields } from "@/components/location-fields";
import { PoliceStationField } from "@/components/police-station-field";
import { Button, TextButton } from "@/components/ui/button";
import { ListState, PageIntro } from "@/components/ui/display";
import { SelectField, TextField } from "@/components/ui/fields";
import { useCaseDraft } from "@/context/case-draft";
import { useSession } from "@/context/session";
import { useRemoteList } from "@/hooks/use-remote-list";
import { listCaseTypes } from "@/services/cases";
import { colors } from "@/theme/colors";
import type { CaseDraft } from "@/types";

type Incident = NonNullable<CaseDraft["incident"]>;

const MAX_DESCRIPTION = 5000;

export default function IncidentDetails() {
  const { draft, update, save } = useCaseDraft();
  const { language } = useSession();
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
    (!form.nextDate.trim() || /^\d{4}-\d{2}-\d{2}$/.test(form.nextDate.trim()));

  async function next() {
    await save(update({ incident: form }));
    router.push("/new-case/review");
  }

  async function saveAndExit() {
    await save(update({ incident: form }));
    router.dismissTo("/home");
  }

  return (
    <CaseStep step={2}>
      <PageIntro
        icon={<Feather name="file-text" size={32} color={colors.ink} />}
        title="Incident details"
        subtitle="Tell us what happened and where the case is."
      />

      <ListState isLoading={isLoading} error={error} onRetry={reload}>
        <SelectField
          label="Type of case"
          required
          placeholder="Select the type of case"
          value={form.caseType}
          options={caseTypes.map((type) => ({
            value: type.code,
            label: language === "hi" ? type.nameHi : type.nameEn,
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
        label="What happened?"
        required
        placeholder="Describe the matter in your own words"
        multiline
        maxLength={MAX_DESCRIPTION}
        style={{ fontSize: 16, minHeight: 120, textAlignVertical: "top" }}
        value={form.description}
        onChangeText={(description) => set({ description })}
        helperRight={`${form.description.length}/${MAX_DESCRIPTION}`}
      />
      <TextField
        label="FIR number"
        optional
        placeholder="For example 123/2026"
        maxLength={60}
        value={form.firNumber}
        onChangeText={(firNumber) => set({ firNumber })}
      />
      <TextField
        label="Sections"
        optional
        placeholder="For example BNS 318(4)"
        maxLength={300}
        value={form.sections}
        onChangeText={(sections) => set({ sections })}
      />
      <TextField
        label="Court name"
        optional
        placeholder="If the matter is already in court"
        maxLength={200}
        value={form.courtName}
        onChangeText={(courtName) => set({ courtName })}
      />
      <TextField
        label="Case number"
        optional
        maxLength={100}
        value={form.courtCaseNo}
        onChangeText={(courtCaseNo) => set({ courtCaseNo })}
      />
      <TextField
        label="CNR number"
        optional
        maxLength={30}
        value={form.cnrNumber}
        onChangeText={(cnrNumber) => set({ cnrNumber })}
      />
      <TextField
        label="Next date"
        optional
        placeholder="YYYY-MM-DD"
        maxLength={10}
        value={form.nextDate}
        onChangeText={(nextDate) => set({ nextDate })}
      />

      <Button
        label="Continue to Review"
        trailingIcon="arrow-right"
        onPress={next}
        disabled={!valid}
        className="mt-3"
      />
      <TextButton label="Save draft and exit" tone="muted" onPress={saveAndExit} className="mt-2" />
    </CaseStep>
  );
}
