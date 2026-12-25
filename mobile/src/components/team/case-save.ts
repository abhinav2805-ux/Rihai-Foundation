import { useState } from "react";

import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { patchTeamCase } from "@/services/team";

export function useCaseSave(id: string, onSaved: () => void) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [error, setError] = useState<string | null>(null);

  function save(body: Record<string, unknown>) {
    run(async () => {
      setError(null);
      try {
        await patchTeamCase(id, body);
        onSaved();
      } catch (cause) {
        setError(errorText(t, cause));
      }
    });
  }

  return { save, busy, error };
}
