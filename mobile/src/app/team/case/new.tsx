import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";

import { emptyTeamCase, TeamCaseForm, teamCaseFields, type TeamCaseFormValue } from "@/components/team/case-form";
import { ErrorText, ListState } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { createTeamCase, getTeamLead } from "@/services/team";
import type { Attachment } from "@/types";

export default function TeamNewCase() {
  const t = useT();
  const { leadId } = useLocalSearchParams<{ leadId?: string }>();
  const { run, busy } = useSubmit();
  const [form, setForm] = useState<TeamCaseFormValue>(emptyTeamCase());
  const [files, setFiles] = useState<Attachment[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(!!leadId);

  const loadLead = useCallback(() => {
    if (!leadId) return;
    setLoading(true);
    setError(null);
    getTeamLead(leadId)
      .then((lead) => {
        setForm(
          emptyTeamCase({
            name: lead.name ?? "",
            phone: lead.phone ?? "",
            personInCustody: lead.name ?? "",
            state: lead.state ?? "",
            district: lead.district ?? "",
            description: lead.message ?? "",
          })
        );
      })
      .catch(setError)
      .finally(() => setLoading(false));
  }, [leadId]);

  useEffect(() => {
    loadLead();
  }, [loadLead]);

  return (
    <Screen header={<BackHeader />} wide>
      <ListState isLoading={loading} error={error && !loading && leadId && !form.name ? errorText(t, error) : null} onRetry={loadLead}>
        <TeamCaseForm
          value={form}
          onChange={setForm}
          files={files}
          onFiles={setFiles}
          busy={busy}
          onSubmit={() =>
            run(async () => {
              try {
                const created = await createTeamCase(teamCaseFields(form, leadId), files);
                router.replace({ pathname: "/team/case/[id]", params: { id: created.id } });
              } catch (cause) {
                setError(cause);
              }
            })
          }
        />
        <ErrorText message={error && !loading ? errorText(t, error) : null} />
      </ListState>
    </Screen>
  );
}
