import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { CodeField, isValidPhone, PhoneField, PinField, ResendRow } from "@/components/auth-fields";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ErrorText, Notice, PageIntro } from "@/components/ui/display";
import { SelectField } from "@/components/ui/fields";
import { BackHeader, Screen } from "@/components/ui/screen";
import { CODE_LENGTH, STAFF_PIN_LENGTH } from "@/constants/auth";
import { useOnboarding } from "@/context/onboarding";
import { useSession } from "@/context/session";
import { useClearOnBlur } from "@/hooks/use-clear-on-blur";
import { useNewPin } from "@/hooks/use-new-pin";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { ApiError } from "@/services/api";
import { resetPin, sendOtp, verifyForProof } from "@/services/auth";
import { colors } from "@/theme/colors";
import { maskPhone } from "@/utils/format";
import type { Role } from "@/types";

/** Forgot PIN: number, SMS code (checked at once, it expires quickly), then a new PIN. Signs in when done. */
export default function ForgotPin() {
  const t = useT();
  const { signIn } = useSession();
  const onboarding = useOnboarding();
  const staff = useLocalSearchParams<{ staff?: string }>().staff === "1";
  const [stage, setStage] = useState<"phone" | "code" | "pin">("phone");
  const [phone, setPhone] = useState(onboarding.phone);
  const [role, setRole] = useState<Role>(staff ? "staff" : onboarding.role);
  const [code, setCode] = useState("");
  // Memory only, never saved or logged.
  const [proof, setProof] = useState("");
  const [resendAfter, setResendAfter] = useState(0);
  const pins = useNewPin(staff ? STAFF_PIN_LENGTH : undefined);
  const [error, setError] = useState<string | null>(null);
  const { run, busy } = useSubmit();
  useClearOnBlur(() => {
    setCode("");
    pins.clear();
  });

  function sendCode() {
    run(async () => {
      setError(null);
      try {
        setResendAfter(await sendOtp(phone, "reset_pin", role));
        setStage("code");
      } catch (cause) {
        setError(errorText(t, cause));
      }
    });
  }

  async function resend() {
    setError(null);
    setCode("");
    try {
      return await sendOtp(phone, "reset_pin", role);
    } catch (cause) {
      setError(errorText(t, cause));
      return null;
    }
  }

  function checkCode() {
    run(async () => {
      setError(null);
      try {
        setProof(await verifyForProof(phone, code, "reset_pin"));
        setCode("");
        setStage("pin");
      } catch (cause) {
        if (cause instanceof ApiError && cause.code === "otp_wrong") setCode("");
        setError(errorText(t, cause));
      }
    });
  }

  function submit() {
    run(async () => {
      setError(null);
      try {
        const session = await resetPin(phone, proof, pins.pin, role);
        setProof("");
        pins.clear();
        await signIn(session);
      } catch (cause) {
        setError(errorText(t, cause));
      }
    });
  }

  function editNumber() {
    setStage("phone");
    setCode("");
    setProof("");
    pins.clear();
    setError(null);
  }

  if (stage === "phone") {
    return (
      <Screen
        header={<BackHeader />}
        footer={
          <>
            <ErrorText message={error} />
            <Button
              label={t.phone.sendCode}
              trailingIcon="arrow-right"
              onPress={sendCode}
              disabled={!isValidPhone(phone)}
              loading={busy}
            />
          </>
        }
      >
        <PageIntro
          icon={<Feather name="key" size={32} color={colors.ink} />}
          title={t.forgotPin.title}
          subtitle={t.forgotPin.subtitle}
        />
        {staff ? null : (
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
        )}
        <PhoneField
          value={phone}
          onChange={(next) => {
            setPhone(next);
            setError(null);
          }}
          autoFocus
        />
      </Screen>
    );
  }

  if (stage === "code") {
    return (
      <Screen
        header={<BackHeader onBack={editNumber} />}
        footer={
          <>
            <ErrorText message={error} />
            <Button
              label={t.otp.verify}
              trailingIcon="arrow-right"
              onPress={checkCode}
              disabled={code.length !== CODE_LENGTH}
              loading={busy}
            />
          </>
        }
      >
        <PageIntro
          icon={<Feather name="shield" size={32} color={colors.ink} />}
          title={t.forgotPin.title}
          subtitle={t.forgotPin.codeSubtitle(CODE_LENGTH)}
        />

        <View className="mb-4 flex-row items-center self-start rounded-lg bg-subtle px-4">
          <AppText size="small">{maskPhone(phone)}</AppText>
          <Pressable
            accessibilityRole="button"
            onPress={editNumber}
            className="min-h-[44px] justify-center pl-4 active:opacity-60"
          >
            <AppText size="small" weight="semibold" underline>
              {t.common.editNumber}
            </AppText>
          </Pressable>
        </View>
        <View className="mb-5">
          <Notice icon="info" text={t.forgotPin.sentNotice} />
        </View>

        <CodeField
          value={code}
          onChange={(next) => {
            setCode(next);
            setError(null);
          }}
        />
        <ResendRow initialSeconds={resendAfter} onResend={resend} />
      </Screen>
    );
  }

  return (
    <Screen
      header={<BackHeader onBack={editNumber} />}
      footer={
        <>
          <ErrorText message={error} />
          <Button
            label={t.forgotPin.submit}
            trailingIcon="arrow-right"
            onPress={submit}
            disabled={!pins.ready}
            loading={busy}
          />
        </>
      }
    >
      <PageIntro
        icon={<Feather name="key" size={32} color={colors.ink} />}
        title={t.forgotPin.title}
        subtitle={t.forgotPin.pinSubtitle}
      />
      <PinField
        label={t.forgotPin.newPin}
        value={pins.pin}
        length={staff ? STAFF_PIN_LENGTH : undefined}
        onChange={(next) => {
          pins.setPin(next);
          setError(null);
        }}
        error={pins.pinError}
        showHelper
      />
      <PinField
        label={t.forgotPin.confirmPin}
        value={pins.confirm}
        length={staff ? STAFF_PIN_LENGTH : undefined}
        onChange={(next) => {
          pins.setConfirm(next);
          setError(null);
        }}
        error={pins.confirmError}
      />
    </Screen>
  );
}
