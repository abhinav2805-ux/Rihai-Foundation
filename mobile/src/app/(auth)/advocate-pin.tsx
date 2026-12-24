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
import { registerAdvocate } from "@/services/auth";
import { clearRegisterCode, peekRegisterCode } from "@/services/register-code";

export default function AdvocatePin() {
  const t = useT();
  const { phone, advocate } = useOnboarding();
  const { signIn } = useSession();
  const pins = useNewPin();
  const [error, setError] = useState<string | null>(null);
  const { run, busy } = useSubmit();
  useClearOnBlur(pins.clear);

  if (!phone || !advocate?.idCard || !advocate.agree || !peekRegisterCode()) return <Redirect href="/phone" />;
  const details = advocate;

  function submit() {
    run(async () => {
      setError(null);
      try {
        const session = await registerAdvocate(phone, peekRegisterCode(), pins.pin, details);
        pins.clear();
        clearRegisterCode();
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
          <Button label={t.advocate.submit} onPress={submit} disabled={!pins.ready} loading={busy} />
        </>
      }
    >
      <PageIntro title={t.advocate.pinTitle} subtitle={t.advocate.pinSubtitle} />
      <PinField label={t.createPin.pin} value={pins.pin} onChange={pins.setPin} error={pins.pinError} showHelper autoFocus />
      <PinField label={t.createPin.confirmPin} value={pins.confirm} onChange={pins.setConfirm} error={pins.confirmError} />
    </Screen>
  );
}
