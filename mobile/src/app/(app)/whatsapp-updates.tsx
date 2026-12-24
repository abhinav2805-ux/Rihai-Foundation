import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { ErrorText, ListState, Notice, PageIntro } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { CheckboxRow } from "@/components/ui/selection";
import { errorText, useT } from "@/i18n";
import { getWhatsappUpdates, setWhatsappUpdates } from "@/services/profile";

export default function WhatsappUpdates() {
  const t = useT();
  const [on, setOn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const current = await getWhatsappUpdates();
      setOn(current.whatsappUpdates);
    } catch (cause) {
      setError(errorText(t, cause));
    }
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  async function save() {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const current = await setWhatsappUpdates(on);
      setOn(current.whatsappUpdates);
      setSaved(true);
    } catch (cause) {
      setError(errorText(t, cause));
    }
    setSaving(false);
  }

  return (
    <Screen header={<BackHeader />}>
      <PageIntro title={t.whatsappSetting.title} subtitle={t.whatsappSetting.subtitle} />
      <ListState isLoading={loading} error={error && loading ? error : null} onRetry={load}>
        <CheckboxRow
          checked={on}
          onToggle={() => {
            setOn(!on);
            setSaved(false);
          }}
          label={t.whatsappSetting.toggle}
          hint={t.whatsappSetting.hint}
        />
        {saved ? <Notice icon="check-circle" text={t.whatsappSetting.saved} /> : null}
        <ErrorText message={!loading ? error : null} />
        <Button label={t.whatsappSetting.save} onPress={save} loading={saving} className="mt-4" />
      </ListState>
    </Screen>
  );
}
