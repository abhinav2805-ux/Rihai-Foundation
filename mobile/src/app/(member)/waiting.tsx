import { router } from "expo-router";
import { useEffect, useState } from "react";

import { DeleteAccount } from "@/components/delete-account";
import { TrainingLink } from "@/components/training/training-link";
import { Button } from "@/components/ui/button";
import { ErrorText, Notice, PageIntro } from "@/components/ui/display";
import { Screen } from "@/components/ui/screen";
import { useSession } from "@/context/session";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { getAccountState } from "@/services/auth";

/** Shown until the team approves an advocate or intern. */
export default function Waiting() {
  const t = useT();
  const { session, signOut, updateSession } = useSession();
  const [error, setError] = useState<string | null>(null);
  const [stillPending, setStillPending] = useState(false);
  const { run, busy } = useSubmit();
  const rejected = session?.approval === "rejected";
  const approved = session?.approval === "approved";

  useEffect(() => {
    if (session?.role === "volunteer" || approved) router.replace("/home");
  }, [approved, session?.role]);

  function refresh() {
    run(async () => {
      setError(null);
      try {
        const state = await getAccountState();
        await updateSession(state);
        setStillPending(state.approval === "pending");
      } catch (cause) {
        setError(errorText(t, cause));
        setStillPending(false);
      }
    });
  }

  return (
    <Screen
      footer={
        <>
          <ErrorText message={error} />
          <Button label={t.waiting.check} onPress={refresh} loading={busy} />
          <Button label={t.common.signOut} onPress={signOut} variant="inverse" className="mt-2" />
        </>
      }
    >
      <PageIntro
        title={approved ? t.waiting.approvedTitle : t.waiting.title}
        subtitle={rejected ? t.waiting.rejected : approved ? t.waiting.approved : t.waiting.subtitle}
      />
      {stillPending && !rejected && !approved ? <Notice icon="clock" text={t.waiting.stillWaiting} boxed /> : null}
      <TrainingLink />
      <DeleteAccount />
    </Screen>
  );
}
