import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import { View } from "react-native";

import { PinField } from "@/components/auth-fields";
import { Button, TextButton } from "@/components/ui/button";
import { ErrorText, PageIntro } from "@/components/ui/display";
import { Screen } from "@/components/ui/screen";
import { useSession } from "@/context/session";
import { useClearOnBlur } from "@/hooks/use-clear-on-blur";
import { useNewPin } from "@/hooks/use-new-pin";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { ApiError } from "@/services/api";
import { setPin } from "@/services/auth";
import { colors } from "@/theme/colors";

/** For members who registered before PINs existed. The app stays closed until a PIN is set. */
export default function SetPin() {
  const t = useT();
  const { signOut, updateSession } = useSession();
  const pins = useNewPin();
  const [error, setError] = useState<string | null>(null);
  const { run, busy } = useSubmit();
  useClearOnBlur(pins.clear);

  function submit() {
    run(async () => {
      setError(null);
      try {
        await setPin(pins.pin);
      } catch (cause) {
        // Set meanwhile (for example on another phone): nothing left to do here.
        if (!(cause instanceof ApiError && cause.code === "pin_exists")) {
          setError(errorText(t, cause));
          return;
        }
      }
      pins.clear();
      await updateSession({ hasPin: true });
    });
  }

  return (
    <Screen
      // Nothing to go back to: leaving means signing out.
      header={<View className="h-14" />}
      footer={
        <>
          <ErrorText message={error} />
          <Button
            label={t.setPin.submit}
            trailingIcon="arrow-right"
            onPress={submit}
            disabled={!pins.ready}
            loading={busy}
          />
          <TextButton label={t.common.signOut} icon="log-out" tone="muted" onPress={signOut} />
        </>
      }
    >
      <PageIntro
        icon={<Feather name="lock" size={32} color={colors.ink} />}
        title={t.setPin.title}
        subtitle={t.setPin.subtitle}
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
    </Screen>
  );
}
