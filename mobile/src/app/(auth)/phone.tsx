import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { isValidPhone, PhoneField } from "@/components/auth-fields";
import { Button, TextButton } from "@/components/ui/button";
import { ErrorText, Notice, PageIntro } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useOnboarding } from "@/context/onboarding";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { holdsRegisterCode } from "@/constants/auth";
import { ApiError } from "@/services/api";
import { sendOtp } from "@/services/auth";
import { colors } from "@/theme/colors";

/** COM-05 */
export default function PhoneLogin() {
  const t = useT();
  const onboarding = useOnboarding();
  const [phone, setPhone] = useState(onboarding.phone);
  const [error, setError] = useState<string | null>(null);
  // The number already has an account, so signing in is the way on and not a code.
  const [hasAccount, setHasAccount] = useState(false);
  const { run, busy } = useSubmit();

  function submit() {
    run(async () => {
      setError(null);
      setHasAccount(false);
      try {
        const purpose = holdsRegisterCode(onboarding.role) ? "register" : "login";
        const resendAfterSeconds = await sendOtp(phone, purpose, onboarding.role);
        onboarding.update({ phone, resendAfterSeconds });
        router.push("/otp");
      } catch (cause) {
        const code = cause instanceof ApiError ? cause.code : "";
        setHasAccount(code === "exists" || code === "other_role");
        setError(code === "exists" ? t.phone.hasAccount : errorText(t, cause));
      }
    });
  }

  function goToSignIn() {
    onboarding.update({ phone });
    router.push("/sign-in");
  }

  return (
    <Screen
      header={<BackHeader />}
      footer={
        <>
          <ErrorText message={error} />
          {hasAccount ? (
            <Button label={t.signIn.submit} trailingIcon="arrow-right" onPress={goToSignIn} />
          ) : (
            <Button
              label={t.phone.sendCode}
              trailingIcon="arrow-right"
              onPress={submit}
              disabled={!isValidPhone(phone)}
              loading={busy}
            />
          )}
        </>
      }
    >
      <PageIntro
        icon={<Feather name="smartphone" size={32} color={colors.ink} />}
        title={t.phone.title}
        subtitle={t.phone.subtitle}
      />
      <PhoneField
        value={phone}
        onChange={(next) => {
          setPhone(next);
          setError(null);
          setHasAccount(false);
        }}
        autoFocus
      />
      <View className="mt-2">
        <Notice icon="lock" text={t.phone.notice} />
      </View>
      <TextButton
        label={t.phone.help}
        icon="headphones"
        onPress={() => router.push("/info/help")}
        className="mt-10"
      />
    </Screen>
  );
}
