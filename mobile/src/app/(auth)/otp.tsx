import { Feather } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import { ComponentRef, useEffect, useRef, useState } from "react";
import { Pressable, TextInput, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { ErrorText, Notice, PageIntro } from "@/components/ui/display";
import { BackHeader, goBack, Screen } from "@/components/ui/screen";
import { useOnboarding } from "@/context/onboarding";
import { useSession } from "@/context/session";
import { sendOtp, verifyOtp } from "@/services/auth";
import { colors } from "@/theme/colors";
import { maskPhone } from "@/utils/format";

const CODE_LENGTH = 6;
const RESEND_SECONDS = 30;

/** COM-06 */
export default function OtpVerification() {
  const { phone } = useOnboarding();
  const { signIn } = useSession();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [code, setCode] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft(secondsLeft - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  if (!phone) return <Redirect href="/phone" />;

  const complete = code.length === CODE_LENGTH;

  async function verify() {
    setVerifying(true);
    setError(null);
    try {
      // The root navigator moves on as soon as the session exists.
      await signIn(await verifyOtp(phone, code));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not verify the code.");
      setVerifying(false);
    }
  }

  async function resend() {
    setError(null);
    setCode("");
    setSecondsLeft(RESEND_SECONDS);
    try {
      await sendOtp(phone);
    } catch (cause) {
      setSecondsLeft(0);
      setError(cause instanceof Error ? cause.message : "Could not resend the code.");
    }
    input.current?.focus();
  }

  return (
    <Screen header={<BackHeader />}>
      <PageIntro
        icon={<Feather name="shield" size={32} color={colors.ink} />}
        title="Verify your mobile number"
        subtitle="Enter the 6-digit verification code sent to your mobile number."
      />

      <View className="mb-7 flex-row items-center self-start rounded-lg bg-subtle px-4">
        <AppText size="small">{maskPhone(phone)}</AppText>
        <Pressable
          accessibilityRole="button"
          onPress={goBack}
          className="min-h-[44px] justify-center pl-4 active:opacity-60"
        >
          <AppText size="small" weight="semibold" underline>
            Edit number
          </AppText>
        </Pressable>
      </View>

      <View className="mb-2 flex-row justify-between">
        <AppText size="small" weight="medium">
          Verification code
        </AppText>
        <AppText size="caption" tone="muted">
          {complete ? "Ready" : `${CODE_LENGTH - code.length} digits left`}
        </AppText>
      </View>

      <Pressable onPress={() => input.current?.focus()} className="flex-row gap-2">
        {Array.from({ length: CODE_LENGTH }, (_, index) => {
          const current = index === code.length;
          return (
            <View
              key={index}
              className={`h-16 flex-1 items-center justify-center rounded-lg border-2 ${
                current
                  ? "border-ink bg-white"
                  : index < code.length
                    ? "border-line bg-white"
                    : "border-subtle bg-subtle"
              }`}
            >
              <AppText size="title">{code[index] ?? ""}</AppText>
            </View>
          );
        })}
        {/* Invisible input that drives the boxes and receives SMS autofill. */}
        <TextInput
          ref={input}
          accessibilityLabel="Verification code"
          autoFocus
          caretHidden
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          maxLength={CODE_LENGTH}
          value={code}
          onChangeText={(text) => {
            setCode(text.replace(/\D/g, ""));
            setError(null);
          }}
          className="absolute inset-0 opacity-0"
        />
      </Pressable>

      <View className="my-3 min-h-[44px] flex-row items-center justify-center">
        {secondsLeft > 0 ? (
          <>
            <Feather name="clock" size={15} color={colors.secondary} />
            <AppText size="small" tone="secondary" className="ml-2">
              Resend code in 00:{String(secondsLeft).padStart(2, "0")}
            </AppText>
          </>
        ) : (
          <TextButton label="Didn't receive the code? Resend OTP" underline onPress={resend} />
        )}
      </View>

      <ErrorText message={error} />
      <Button
        label="Verify & Continue"
        trailingIcon="arrow-right"
        onPress={verify}
        disabled={!complete}
        loading={verifying}
      />

      <View className="mt-5">
        <Notice
          icon="lock"
          boxed
          text="For your security, never share your verification code with anyone. RIHAI Foundation staff will never ask for your OTP."
        />
      </View>

      <TextButton
        label="Having trouble receiving the code?"
        icon="headphones"
        underline
        onPress={() => router.push("/info/help")}
        className="mt-8"
      />
    </Screen>
  );
}
