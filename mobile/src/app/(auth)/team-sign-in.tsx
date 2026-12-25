import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";

import { isValidPhone, PhoneField, PinField } from "@/components/auth-fields";
import { Button, TextButton } from "@/components/ui/button";
import { ErrorText, PageIntro } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { STAFF_PIN_LENGTH } from "@/constants/auth";
import { useOnboarding } from "@/context/onboarding";
import { useSession } from "@/context/session";
import { useClearOnBlur } from "@/hooks/use-clear-on-blur";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { signInWithPin } from "@/services/auth";
import { colors } from "@/theme/colors";

/** Team sign-in: mobile number and a 6-digit PIN. Wrong number and wrong PIN share one message. */
export default function TeamSignIn() {
  const t = useT();
  const { signIn } = useSession();
  const onboarding = useOnboarding();
  const [phone, setPhone] = useState(onboarding.phone);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { run, busy } = useSubmit();
  useClearOnBlur(() => setPin(""));

  const ready = isValidPhone(phone) && pin.length === STAFF_PIN_LENGTH;

  function submit() {
    run(async () => {
      setError(null);
      try {
        await signIn(await signInWithPin(phone, pin, "staff"));
      } catch (cause) {
        setPin("");
        setError(errorText(t, cause));
      }
    });
  }

  function forgotPin() {
    onboarding.update({ phone });
    router.push("/forgot-pin?staff=1");
  }

  return (
    <Screen
      header={<BackHeader />}
      footer={
        <>
          <ErrorText message={error} />
          <Button
            label={t.signIn.submit}
            trailingIcon="arrow-right"
            onPress={submit}
            disabled={!ready}
            loading={busy}
          />
        </>
      }
    >
      <PageIntro
        icon={<Feather name="shield" size={32} color={colors.ink} />}
        title={t.team.signInTitle}
        subtitle={t.team.signInSubtitle}
      />
      <PhoneField
        value={phone}
        onChange={(next) => {
          setPhone(next);
          setError(null);
        }}
        autoFocus={!phone}
      />
      <PinField
        label={t.signIn.pin}
        value={pin}
        length={STAFF_PIN_LENGTH}
        onChange={(next) => {
          setPin(next);
          setError(null);
        }}
        autoFocus={!!phone}
      />
      <TextButton label={t.signIn.forgotPin} underline onPress={forgotPin} className="-mt-2 self-end" />
    </Screen>
  );
}
