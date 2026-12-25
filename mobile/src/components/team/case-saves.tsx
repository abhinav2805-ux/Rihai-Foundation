import { View } from "react-native";

import { useCaseSave } from "@/components/team/case-save";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { SectionLabel } from "@/components/ui/display";
import { TextField } from "@/components/ui/fields";
import { useT } from "@/i18n";

export function SaveError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <AppText size="small" tone="danger" className="mb-2">
      {message}
    </AppText>
  );
}

export function CaseCourtSave({
  id,
  courtName,
  courtCaseNo,
  cnr,
  onCourtName,
  onCourtCaseNo,
  onCnr,
  onSaved,
}: {
  id: string;
  courtName: string;
  courtCaseNo: string;
  cnr: string;
  onCourtName: (value: string) => void;
  onCourtCaseNo: (value: string) => void;
  onCnr: (value: string) => void;
  onSaved: () => void;
}) {
  const t = useT();
  const { save, busy, error } = useCaseSave(id, onSaved);
  return (
    <View>
      <SectionLabel>{t.team.court}</SectionLabel>
      <TextField label={t.team.courtName} value={courtName} onChangeText={onCourtName} />
      <TextField label={t.team.courtCaseNo} value={courtCaseNo} onChangeText={onCourtCaseNo} />
      <TextField label={t.team.cnrNumber} value={cnr} onChangeText={onCnr} />
      <SaveError message={error} />
      <Button label={t.team.saveCourt} loading={busy} onPress={() => save({ courtName, courtCaseNo, cnrNumber: cnr })} />
    </View>
  );
}

export function CaseNoteSave({
  id,
  note,
  onNote,
  onSaved,
}: {
  id: string;
  note: string;
  onNote: (value: string) => void;
  onSaved: () => void;
}) {
  const t = useT();
  const { save, busy, error } = useCaseSave(id, onSaved);
  return (
    <View>
      <SectionLabel>{t.team.teamNote}</SectionLabel>
      <TextField label={t.team.teamNote} value={note} onChangeText={onNote} />
      <SaveError message={error} />
      <Button label={t.team.saveNote} loading={busy} onPress={() => save({ teamNote: note })} />
    </View>
  );
}

export function CaseSummarySave({
  id,
  summary,
  onSummary,
  onSaved,
  focus,
  onLayoutY,
}: {
  id: string;
  summary: string;
  onSummary: (value: string) => void;
  onSaved: () => void;
  focus: boolean;
  onLayoutY: (y: number) => void;
}) {
  const t = useT();
  const { save, busy, error } = useCaseSave(id, onSaved);
  return (
    <View
      onLayout={(event) => {
        onLayoutY(event.nativeEvent.layout.y);
      }}
    >
      <SectionLabel>{t.team.internSummary}</SectionLabel>
      <AppText size="caption" tone="muted" className="mb-2">
        {t.team.summaryHint}
      </AppText>
      <TextField label={t.team.internSummary} value={summary} onChangeText={onSummary} multiline autoFocus={focus} />
      <SaveError message={error} />
      <Button label={t.team.saveSummary} loading={busy} onPress={() => save({ traineeSummary: summary })} />
    </View>
  );
}
