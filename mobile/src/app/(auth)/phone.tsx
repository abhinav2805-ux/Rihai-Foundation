import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { Button, TextButton } from "@/components/ui/button";
import { ErrorText, Notice, PageIntro } from "@/components/ui/display";
import { TextField } from "@/components/ui/fields";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useOnboarding } from "@/context/onboarding";
import { sendOtp } from "@/services/auth";
import { colors } from "@/theme/colors";

/** COM-05 */
export default function PhoneLogin() {
  const onboarding = useOnboarding();
  const [phone, setPhone] = useState(onboarding.phone);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Indian mobile numbers are 10 digits and start with 6-9.
  const invalid = phone.length === 10 && !/^[6-9]/.test(phone);
  const valid = phone.length === 10 && !invalid;

  async function submit() {
    setSending(true);
    setError(null);
    try {
      await sendOtp(phone);
      onboarding.update({ phone });
      router.push("/otp");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not send the code.");
    } finally {
      setSending(false);
    }
  }

  return (
    <Screen header={<BackHeader />}>
      <PageIntro
        icon={<Feather name="smartphone" size={32} color={colors.ink} />}
        title="Enter your mobile number"
        subtitle="We'll send you a verification code to securely access your account."
      />

      <TextField
        label="Mobile number"
        prefix="+91"
        placeholder="Enter mobile number"
        keyboardType="number-pad"
        textContentType="telephoneNumber"
        autoComplete="tel"
        maxLength={10}
        value={phone}
        onChangeText={(text) => {
          setPhone(text.replace(/\D/g, ""));
          setError(null);
        }}
        helper="Enter your 10-digit mobile number."
        helperRight={`${phone.length}/10`}
        error={invalid ? "Enter a valid Indian mobile number." : undefined}
      />

      <ErrorText message={error} />
      <Button
        label="Send OTP"
        trailingIcon="arrow-right"
        onPress={submit}
        disabled={!valid}
        loading={sending}
      />

      <View className="mt-4">
        <Notice
          icon="lock"
          text="Your mobile number is used for account verification and essential case-related communication."
        />
      </View>

      <TextButton
        label="Need help signing in?"
        icon="headphones"
        onPress={() => router.push("/info/help")}
        className="mt-10"
      />
    </Screen>
  );
}
