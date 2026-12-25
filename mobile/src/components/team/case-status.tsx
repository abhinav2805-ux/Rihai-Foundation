import { View } from "react-native";

import { useCaseSave } from "@/components/team/case-save";
import { SaveError } from "@/components/team/case-saves";
import { statusLabel } from "@/components/team/labels";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { SectionLabel } from "@/components/ui/display";
import { SelectField } from "@/components/ui/fields";
import { useT } from "@/i18n";

const STATUS_CHOICES = ["New", "Under review", "In progress", "Hearing scheduled", "Bail granted"];

export function CaseStatusSave({
  id,
  current,
  picked,
  onPicked,
  onSaved,
}: {
  id: string;
  current: string;
  picked: string;
  onPicked: (value: string) => void;
  onSaved: () => void;
}) {
  const t = useT();
  const { save, busy, error } = useCaseSave(id, onSaved);
  return (
    <View>
      <SectionLabel>{t.team.changeStatus}</SectionLabel>
      <AppText size="small" className="mb-2">
        {statusLabel(t, current)}
      </AppText>
      <SelectField
        label={t.team.changeStatus}
        value={picked}
        placeholder={t.team.changeStatus}
        options={STATUS_CHOICES.map((value) => ({ value, label: statusLabel(t, value) }))}
        onChange={onPicked}
      />
      <SaveError message={error} />
      <Button
        label={t.team.saveStatus}
        disabled={!picked || picked === current}
        loading={busy}
        onPress={() => save({ status: picked })}
      />
    </View>
  );
}
