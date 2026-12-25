import { Feather } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { CodeField, ResendRow } from "@/components/auth-fields";
import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { ErrorText, Notice, PageIntro } from "@/components/ui/display";
import { BackHeader, goBack, Screen } from "@/components/ui/screen";
import { CODE_LENGTH, holdsRegisterCode } from "@/constants/auth";
import { useOnboarding } from "@/context/onboarding";
import { useSession } from "@/context/session";
import { useClearOnBlur } from "@/hooks/use-clear-on-blur";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { ApiError } from "@/services/api";
import { sendOtp, verifyOtp, verifyForProof } from "@/services/auth";
import { holdRegisterProof } from "@/services/register-proof";
import { colors } from "@/theme/colors";
import { maskPhone } from "@/utils/format";

/** COM-06 */
export default function OtpVerification() {
  const t = useT();
  const { phone, resendAfterSeconds, role } = useOnboarding();
  const { signIn } = useSession();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { run, busy } = useSubmit();
  useClearOnBlur(() => setCode(""));

  if (!phone) return <Redirect href="/phone" />;

  function verify() {
    run(async () => {
      setError(null);
      try {
        if (holdsRegisterCode(role)) {
          // Checked now, so a long form cannot outlive the SMS code.
          holdRegisterProof(await verifyForProof(phone, code, "register"));
          setCode("");
          router.push(role === "advocate" ? "/advocate-details" : role === "volunteer" ? "/sathi-details" : "/intern-details");
          return;
        }
        // The root navigator moves on (registration, set PIN or home) as soon as the session exists.
        await signIn(await verifyOtp(phone, code));
      } catch (cause) {
        if (cause instanceof ApiError && cause.code === "otp_wrong") setCode("");
        setError(errorText(t, cause));
      }
    });
  }

  async function resend() {
    setError(null);
    setCode("");
    try {
      return await sendOtp(phone, holdsRegisterCode(role) ? "register" : "login", role);
    } catch (cause) {
      setError(errorText(t, cause));
      return null;
    }
  }

  return (
    <Screen
      header={<BackHeader />}
      footer={
        <>
          <ErrorText message={error} />
          <Button
            label={t.otp.verify}
            trailingIcon="arrow-right"
            onPress={verify}
            disabled={code.length !== CODE_LENGTH}
            loading={busy}
          />
        </>
      }
    >
      <PageIntro
        icon={<Feather name="shield" size={32} color={colors.ink} />}
        title={t.otp.title}
        subtitle={t.otp.subtitle(CODE_LENGTH)}
      />

      <View className="mb-7 flex-row items-center self-start rounded-lg bg-subtle px-4">
        <AppText size="small">{maskPhone(phone)}</AppText>
        <Pressable
          accessibilityRole="button"
          onPress={goBack}
          className="min-h-[44px] justify-center pl-4 active:opacity-60"
        >
          <AppText size="small" weight="semibold" underline>
            {t.common.editNumber}
          </AppText>
        </Pressable>
      </View>

      <CodeField
        value={code}
        onChange={(next) => {
          setCode(next);
          setError(null);
        }}
      />
      <ResendRow initialSeconds={resendAfterSeconds} onResend={resend} />

      <Notice icon="lock" boxed text={t.otp.securityNotice} />
      <TextButton
        label={t.otp.trouble}
        icon="headphones"
        underline
        onPress={() => router.push("/info/help")}
        className="mt-8"
      />
    </Screen>
  );
}
