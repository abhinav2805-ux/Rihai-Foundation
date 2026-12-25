import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { isValidPhone, PhoneField, PinField } from "@/components/auth-fields";
import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { ErrorText, Notice, PageIntro } from "@/components/ui/display";
import { SelectField } from "@/components/ui/fields";
import { BackHeader, Screen } from "@/components/ui/screen";
import { PIN_MIN_LENGTH } from "@/constants/auth";
import { useOnboarding } from "@/context/onboarding";
import { useSession } from "@/context/session";
import { useClearOnBlur } from "@/hooks/use-clear-on-blur";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { signInWithPin } from "@/services/auth";
import { colors } from "@/theme/colors";
import type { Role } from "@/types";

/** Returning family: mobile number and PIN, no SMS. */
export default function SignIn() {
  const t = useT();
  const { signIn } = useSession();
  const onboarding = useOnboarding();
  const [phone, setPhone] = useState(onboarding.phone);
  const [role, setRole] = useState<Role>(onboarding.role);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { run, busy } = useSubmit();
  useClearOnBlur(() => setPin(""));

  const ready = isValidPhone(phone) && pin.length >= PIN_MIN_LENGTH;

  function submit() {
    run(async () => {
      setError(null);
      try {
        // The root navigator moves on as soon as the session exists.
        await signIn(await signInWithPin(phone, pin, role));
      } catch (cause) {
        setPin("");
        setError(errorText(t, cause));
      }
    });
  }

  function forgotPin() {
    // No code is sent for a role this number does not have, so the choice goes along.
    onboarding.update({ phone, role });
    router.push("/forgot-pin");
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
          <View className="flex-row items-center justify-center">
            <AppText size="small" tone="muted">
              {t.signIn.newHere}
            </AppText>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.replace("/language")}
              className="min-h-[44px] justify-center pl-2 active:opacity-60"
            >
              <AppText size="small" weight="semibold" tone="ink">
                {t.common.getStarted}
              </AppText>
            </Pressable>
          </View>
          <TextButton label={t.signIn.teamSignIn} onPress={() => router.push("/team-sign-in")} />
        </>
      }
    >
      <PageIntro
        icon={<Feather name="log-in" size={32} color={colors.ink} />}
        title={t.signIn.title}
        subtitle={t.signIn.subtitle}
      />
      <SelectField
        label={t.signInRole.label}
        value={role}
        placeholder={t.signInRole.label}
        options={[
          { value: "client", label: t.signInRole.client },
          { value: "advocate", label: t.signInRole.advocate },
          { value: "volunteer", label: t.signInRole.volunteer },
          { value: "trainee", label: t.signInRole.trainee },
        ]}
        onChange={(value) => setRole(value as Role)}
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
        onChange={(next) => {
          setPin(next);
          setError(null);
        }}
        autoFocus={!!phone}
      />
      <TextButton label={t.signIn.forgotPin} underline onPress={forgotPin} className="-mt-2 self-end" />
      <View className="mt-4">
        <Notice icon="info" text={t.signIn.noPinYet} />
      </View>
    </Screen>
  );
}
