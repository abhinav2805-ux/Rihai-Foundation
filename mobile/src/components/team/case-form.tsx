import { useState } from "react";
import { View } from "react-native";

import { AttachmentPicker } from "@/components/attachment-picker";
import { LocationFields } from "@/components/location-fields";
import { PoliceStationField } from "@/components/police-station-field";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { DateField } from "@/components/ui/date-field";
import { ListState } from "@/components/ui/display";
import { SelectField, TextField } from "@/components/ui/fields";
import { RELATIONSHIPS } from "@/constants/options";
import { useRemoteList } from "@/hooks/use-remote-list";
import { useSession } from "@/context/session";
import { useT } from "@/i18n";
import { listCaseTypes } from "@/services/cases";
import { todayIso } from "@/utils/format";
import type { Attachment } from "@/types";

export type TeamCaseFormValue = {
  name: string;
  phone: string;
  personInCustody: string;
  relation: string;
  otherRelation: string;
  guardianName: string;
  inCustody: string;
  jailName: string;
  alternatePhone: string;
  caseType: string;
  state: string;
  district: string;
  policeStation: string;
  firNumber: string;
  sections: string;
  description: string;
  courtName: string;
  courtCaseNo: string;
  cnrNumber: string;
  nextDate: string;
};

export function emptyTeamCase(prefill?: Partial<TeamCaseFormValue>): TeamCaseFormValue {
  return {
    name: "",
    phone: "",
    personInCustody: "",
    relation: "Self",
    otherRelation: "",
    guardianName: "",
    inCustody: "",
    jailName: "",
    alternatePhone: "",
    caseType: "",
    state: "",
    district: "",
    policeStation: "",
    firNumber: "",
    sections: "",
    description: "",
    courtName: "",
    courtCaseNo: "",
    cnrNumber: "",
    nextDate: "",
    ...prefill,
  };
}

export function teamCaseReady(form: TeamCaseFormValue, criminal: boolean) {
  const phoneOk = /^[6-9]\d{9}$/.test(form.phone.trim());
  const altOk = !form.alternatePhone.trim() || /^[6-9]\d{9}$/.test(form.alternatePhone.trim());
  const dateOk = !form.nextDate.trim() || (/^\d{4}-\d{2}-\d{2}$/.test(form.nextDate.trim()) && form.nextDate.trim() >= todayIso());
  return (
    form.name.trim().length > 1 &&
    phoneOk &&
    form.personInCustody.trim().length > 1 &&
    !!form.caseType &&
    !!form.state &&
    !!form.district.trim() &&
    !!form.description.trim() &&
    (!criminal || !!form.policeStation.trim()) &&
    altOk &&
    dateOk
  );
}

export function teamCaseFields(form: TeamCaseFormValue, leadId?: string) {
  const relation = form.relation === "Other" ? form.otherRelation.trim() : form.relation;
  return {
    name: form.name,
    phone: form.phone,
    personInCustody: form.personInCustody,
    relation,
    guardianName: form.guardianName,
    inCustody: form.inCustody || undefined,
    jailName: form.jailName,
    alternatePhone: form.alternatePhone,
    caseType: form.caseType,
    state: form.state,
    district: form.district,
    policeStation: form.policeStation,
    firNumber: form.firNumber,
    sections: form.sections,
    description: form.description,
    courtName: form.courtName,
    courtCaseNo: form.courtCaseNo,
    cnrNumber: form.cnrNumber,
    nextDate: form.nextDate,
    source: "team",
    leadId,
  };
}

export function TeamCaseForm({
  value,
  onChange,
  files,
  onFiles,
  busy,
  onSubmit,
}: {
  value: TeamCaseFormValue;
  onChange: (next: TeamCaseFormValue) => void;
  files: Attachment[];
  onFiles: (files: Attachment[]) => void;
  busy: boolean;
  onSubmit: () => void;
}) {
  const t = useT();
  const { language } = useSession();
  const { items: caseTypes, isLoading, error, reload } = useRemoteList(listCaseTypes);
  const criminal = caseTypes.find((type) => type.code === value.caseType)?.group === "criminal";
  const set = (patch: Partial<TeamCaseFormValue>) => onChange({ ...value, ...patch });
  const [tried, setTried] = useState(false);
  const ready = teamCaseReady(value, !!criminal);

  return (
    <View>
      <TextField label={t.family.fullName} required value={value.name} onChangeText={(name) => set({ name })} />
      <TextField label={t.family.mobileNumber} required value={value.phone} onChangeText={(phone) => set({ phone })} keyboardType="phone-pad" />
      <TextField
        label={t.family.personConcerned}
        required
        value={value.personInCustody}
        onChangeText={(personInCustody) => set({ personInCustody })}
      />
      <SelectField
        label={t.family.relationship}
        value={value.relation}
        placeholder={t.family.selectRelationship}
        options={[
          { value: "Self", label: t.family.selfBeneficiary },
          ...RELATIONSHIPS.map((item) => ({
            value: item.value,
            label:
              {
                Parent: t.family.relParent,
                Spouse: t.family.relSpouse,
                Child: t.family.relChild,
                Sibling: t.family.relSibling,
                "Legal Advocate / Representative": t.family.relAdvocate,
                "Friend / Acquaintance": t.family.relFriend,
                Other: t.family.relOther,
              }[item.value] ?? item.label,
          })),
        ]}
        onChange={(relation) => set({ relation })}
      />
      {value.relation === "Other" ? (
        <TextField label={t.family.specifyRelationship} value={value.otherRelation} onChangeText={(otherRelation) => set({ otherRelation })} />
      ) : null}
      <TextField label={t.family.guardian} optional value={value.guardianName} onChangeText={(guardianName) => set({ guardianName })} />
      <SelectField
        label={t.family.inCustody}
        value={value.inCustody}
        placeholder={t.family.inCustody}
        options={[
          { value: "yes", label: t.family.yes },
          { value: "no", label: t.family.no },
          { value: "not_sure", label: t.family.notSure },
        ]}
        onChange={(inCustody) => set({ inCustody })}
      />
      <TextField label={t.family.jailName} optional value={value.jailName} onChangeText={(jailName) => set({ jailName })} />
      <TextField
        label={t.family.alternatePhone}
        optional
        value={value.alternatePhone}
        onChangeText={(alternatePhone) => set({ alternatePhone })}
        keyboardType="phone-pad"
      />
      <ListState isLoading={isLoading} error={error} onRetry={reload}>
        <SelectField
          label={t.family.caseType}
          required
          placeholder={t.family.selectCaseType}
          value={value.caseType}
          options={caseTypes.map((type) => ({ value: type.code, label: language === "en" ? type.nameEn : type.nameHi }))}
          onChange={(caseType) => set({ caseType })}
        />
      </ListState>
      <LocationFields state={value.state} district={value.district} onChange={(place) => set({ ...place, policeStation: "" })} />
      <PoliceStationField
        state={value.state}
        district={value.district}
        value={value.policeStation}
        onChange={(policeStation) => set({ policeStation })}
        required={!!criminal}
      />
      <TextField voice label={t.family.whatHappened} required multiline value={value.description} onChangeText={(description) => set({ description })} />
      <TextField label={t.family.firNumber} optional value={value.firNumber} onChangeText={(firNumber) => set({ firNumber })} />
      <TextField label={t.family.sections} optional value={value.sections} onChangeText={(sections) => set({ sections })} />
      <TextField label={t.family.courtName} optional value={value.courtName} onChangeText={(courtName) => set({ courtName })} />
      <TextField label={t.family.caseNumber} optional value={value.courtCaseNo} onChangeText={(courtCaseNo) => set({ courtCaseNo })} />
      <TextField label={t.family.cnr} optional value={value.cnrNumber} onChangeText={(cnrNumber) => set({ cnrNumber })} />
      <DateField label={t.family.nextDate} optional value={value.nextDate} onChange={(nextDate) => set({ nextDate })} />
      <AppText size="small" className="mb-2">
        {t.family.documentsOptional}
      </AppText>
      <AttachmentPicker files={files} onChange={onFiles} />
      {tried && !ready ? (
        <AppText size="small" tone="danger">
          {t.errors.checkDetails}
        </AppText>
      ) : null}
      <Button
        label={t.team.registerCase}
        loading={busy}
        onPress={() => {
          setTried(true);
          if (ready) onSubmit();
        }}
      />
    </View>
  );
}
