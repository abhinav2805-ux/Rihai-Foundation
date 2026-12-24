import { Feather } from "@expo/vector-icons";
import { Redirect } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { PinField } from "@/components/auth-fields";
import { Button } from "@/components/ui/button";
import { ErrorText, Notice, PageIntro } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useOnboarding } from "@/context/onboarding";
import { useSession } from "@/context/session";
import { useClearOnBlur } from "@/hooks/use-clear-on-blur";
import { useNewPin } from "@/hooks/use-new-pin";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { registerProfile } from "@/services/profile";
import { colors } from "@/theme/colors";

/** Last registration step: the PIN is sent with the details and consent in one request. */
export default function CreatePin() {
  const t = useT();
  const { updateSession } = useSession();
  const { consent, details } = useOnboarding();
  const pins = useNewPin();
  const [error, setError] = useState<string | null>(null);
  const { run, busy } = useSubmit();
  useClearOnBlur(pins.clear);

  if (!details) return <Redirect href="/register" />;
  const profileDetails = details;

  function submit() {
    run(async () => {
      setError(null);
      try {
        const result = await registerProfile(profileDetails, consent, pins.pin);
        pins.clear();
        // The root navigator opens the app once the profile and PIN are saved.
        await updateSession({ profile: result.profile, hasPin: result.hasPin });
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
          <Button
            label={t.createPin.submit}
            trailingIcon="arrow-right"
            onPress={submit}
            disabled={!pins.ready}
            loading={busy}
          />
        </>
      }
    >
      <PageIntro
        icon={<Feather name="lock" size={32} color={colors.ink} />}
        title={t.createPin.title}
        subtitle={t.createPin.subtitle}
      />
      <PinField
        label={t.createPin.pin}
        value={pins.pin}
        onChange={(pin) => {
          pins.setPin(pin);
          setError(null);
        }}
        error={pins.pinError}
        showHelper
        autoFocus
      />
      <PinField
        label={t.createPin.confirmPin}
        value={pins.confirm}
        onChange={(pin) => {
          pins.setConfirm(pin);
          setError(null);
        }}
        error={pins.confirmError}
      />
      <View className="mt-2">
        <Notice icon="shield" boxed text={t.createPin.notice} />
      </View>
    </Screen>
  );
}
