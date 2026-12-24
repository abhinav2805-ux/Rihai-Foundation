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
import { sendOtp } from "@/services/auth";
import { colors } from "@/theme/colors";

/** COM-05 */
export default function PhoneLogin() {
  const t = useT();
  const onboarding = useOnboarding();
  const [phone, setPhone] = useState(onboarding.phone);
  const [error, setError] = useState<string | null>(null);
  const { run, busy } = useSubmit();

  function submit() {
    run(async () => {
      setError(null);
      try {
        const resendAfterSeconds = await sendOtp(phone, holdsRegisterCode(onboarding.role) ? "register" : "login");
        onboarding.update({ phone, resendAfterSeconds });
        router.push("/otp");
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
            label={t.phone.sendCode}
            trailingIcon="arrow-right"
            onPress={submit}
            disabled={!isValidPhone(phone)}
            loading={busy}
          />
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
