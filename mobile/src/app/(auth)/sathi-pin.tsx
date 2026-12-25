import { Redirect } from "expo-router";
import { useState } from "react";

import { PinField } from "@/components/auth-fields";
import { Button } from "@/components/ui/button";
import { ErrorText, PageIntro } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useOnboarding } from "@/context/onboarding";
import { useSession } from "@/context/session";
import { useClearOnBlur } from "@/hooks/use-clear-on-blur";
import { useNewPin } from "@/hooks/use-new-pin";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { registerSathi } from "@/services/auth";
import { clearRegisterProof, peekRegisterProof } from "@/services/register-proof";

export default function SathiPin() {
  const t = useT();
  const { phone, sathi } = useOnboarding();
  const { signIn } = useSession();
  const pins = useNewPin();
  const [error, setError] = useState<string | null>(null);
  const { run, busy } = useSubmit();
  useClearOnBlur(pins.clear);

  if (!phone || !sathi || !peekRegisterProof()) return <Redirect href="/phone" />;
  const details = sathi;

  function submit() {
    run(async () => {
      setError(null);
      try {
        const session = await registerSathi(phone, peekRegisterProof(), pins.pin, details);
        pins.clear();
        clearRegisterProof();
        await signIn(session);
      } catch (cause) {
        setError(errorText(t, cause));
      }
    });
  }

  return (
    <Screen
      header={<BackHeader />}
      footer={
        <>
          <ErrorText message={error} />
          <Button label={t.sathi.submit} onPress={submit} disabled={!pins.ready} loading={busy} />
        </>
      }
    >
      <PageIntro title={t.sathi.pinTitle} subtitle={t.sathi.pinSubtitle} />
      <PinField label={t.createPin.pin} value={pins.pin} onChange={pins.setPin} error={pins.pinError} showHelper autoFocus />
      <PinField label={t.createPin.confirmPin} value={pins.confirm} onChange={pins.setConfirm} error={pins.confirmError} />
    </Screen>
  );
}
