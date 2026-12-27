import { useState } from "react";
import { View } from "react-native";

import { PoliceStationField } from "@/components/police-station-field";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { DateField } from "@/components/ui/date-field";
import { ErrorText, Notice, SectionLabel } from "@/components/ui/display";
import { TextField } from "@/components/ui/fields";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { saveVisitDetails, type VisitDetails as Details, type VisitPapers } from "@/services/sathi-visits";

const KEYS: (keyof Details)[] = ["policeStation", "firNumber", "sections", "courtName", "courtCaseNo", "cnrNumber", "nextDate", "description"];

const formOf = (details: VisitPapers["details"]) =>
  Object.fromEntries(KEYS.map((key) => [key, details[key] ?? ""])) as Details;

/** What the family's papers show. Only what was changed is sent. */
export function VisitDetails({ visitId, papers, onSaved }: { visitId: string; papers: VisitPapers; onSaved: (next: VisitPapers) => void }) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [form, setForm] = useState<Details>(() => formOf(papers.details));
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const before = formOf(papers.details);
  const changed = KEYS.filter((key) => form[key].trim() && form[key].trim() !== before[key]);

  const set = (key: keyof Details) => (value: string) => {
    setSaved(false);
    setForm((current) => ({ ...current, [key]: value }));
  };

  function save() {
    run(async () => {
      setError(null);
      try {
        const next = await saveVisitDetails(visitId, Object.fromEntries(changed.map((key) => [key, form[key].trim()])));
        setForm(formOf(next.details));
        onSaved(next);
        setSaved(true);
      } catch (cause) {
        setError(errorText(t, cause));
      }
    });
  }

  return (
    <View>
      <SectionLabel>{t.sathiVisit.detailsTitle}</SectionLabel>
      <AppText size="small" tone="secondary" className="mb-4">
        {t.sathiVisit.detailsHint}
      </AppText>
      <PoliceStationField
        state={papers.details.state}
        district={papers.details.district}
        value={form.policeStation}
        onChange={set("policeStation")}
        required={false}
      />
      <TextField label={t.family.firNumber} value={form.firNumber} onChangeText={set("firNumber")} maxLength={60} />
      <TextField label={t.family.sections} value={form.sections} onChangeText={set("sections")} maxLength={300} />
      <TextField label={t.family.courtName} value={form.courtName} onChangeText={set("courtName")} maxLength={200} />
      <TextField label={t.family.caseNumber} value={form.courtCaseNo} onChangeText={set("courtCaseNo")} maxLength={100} />
      <TextField label={t.family.cnr} value={form.cnrNumber} onChangeText={set("cnrNumber")} maxLength={30} />
      <DateField label={t.family.nextDate} value={form.nextDate} onChange={set("nextDate")} />
      <TextField voice label={t.family.whatHappened} value={form.description} onChangeText={set("description")} multiline maxLength={5000} />
      {saved ? <Notice icon="check-circle" text={t.sathiVisit.detailsSaved} /> : null}
      <ErrorText message={error} />
      <Button label={t.sathiVisit.detailsSave} loading={busy} disabled={!changed.length} onPress={save} />
    </View>
  );
}
