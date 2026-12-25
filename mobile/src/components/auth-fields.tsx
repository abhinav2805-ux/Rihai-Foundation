import { Feather } from "@expo/vector-icons";
import { ComponentRef, useEffect, useRef, useState } from "react";
import { Pressable, TextInput, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { TextButton } from "@/components/ui/button";
import { TextField } from "@/components/ui/fields";
import {
  CODE_LENGTH,
  COUNTRY_CODE,
  PHONE_LENGTH,
  PHONE_PATTERN,
  PIN_MAX_LENGTH,
  PIN_MIN_LENGTH,
} from "@/constants/auth";
import { useSubmit } from "@/hooks/use-submit";
import { useT } from "@/i18n";
import { colors } from "@/theme/colors";

export const isValidPhone = (phone: string) => PHONE_PATTERN.test(phone);

export function PhoneField({
  value,
  onChange,
  autoFocus,
}: {
  value: string;
  onChange: (phone: string) => void;
  autoFocus?: boolean;
}) {
  const t = useT();
  const invalid = value.length === PHONE_LENGTH && !isValidPhone(value);

  return (
    <TextField
      label={t.phoneField.label}
      prefix={COUNTRY_CODE}
      placeholder={t.phoneField.placeholder}
      keyboardType="number-pad"
      textContentType="telephoneNumber"
      autoComplete="tel"
      autoFocus={autoFocus}
      value={value}
      onChangeText={(text) => {
        // Autofill may add the country code; keep the last 10 digits.
        const digits = text.replace(/\D/g, "");
        onChange(digits.length > PHONE_LENGTH ? digits.slice(-PHONE_LENGTH) : digits);
      }}
      helper={t.phoneField.helper(PHONE_LENGTH)}
      helperRight={`${value.length}/${PHONE_LENGTH}`}
      error={invalid ? t.phoneField.invalid : undefined}
    />
  );
}

/** Number pad, digits hidden until the user chooses to show them. Never autofilled or saved. */
export function PinField({
  label,
  value,
  onChange,
  error,
  showHelper,
  autoFocus,
  length,
}: {
  label: string;
  value: string;
  onChange: (pin: string) => void;
  error?: string | null;
  /** Explains the PIN rules; for fields that create a PIN. */
  showHelper?: boolean;
  autoFocus?: boolean;
  /** Exact length, used for the team PIN. */
  length?: number;
}) {
  const t = useT();
  const [visible, setVisible] = useState(false);
  const max = length ?? PIN_MAX_LENGTH;
  const min = length ?? PIN_MIN_LENGTH;

  return (
    <TextField
      label={label}
      value={value}
      onChangeText={(text) => onChange(text.replace(/\D/g, "").slice(0, max))}
      keyboardType="number-pad"
      secureTextEntry={!visible}
      maxLength={max}
      autoComplete="off"
      autoCorrect={false}
      importantForAutofill="no"
      textContentType="none"
      contextMenuHidden
      autoFocus={autoFocus}
      error={error ?? undefined}
      helper={showHelper ? t.pinField.helper(min, max) : undefined}
      style={{ fontSize: 20, letterSpacing: 6 }}
      trailing={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? t.pinField.hide : t.pinField.show}
          onPress={() => setVisible(!visible)}
          className="-mr-2 h-11 w-11 items-center justify-center active:opacity-60"
        >
          <Feather name={visible ? "eye-off" : "eye"} size={20} color={colors.secondary} />
        </Pressable>
      }
    />
  );
}

/** One box per digit, driven by an invisible input that also receives SMS autofill. */
export function CodeField({ value, onChange }: { value: string; onChange: (code: string) => void }) {
  const t = useT();
  const complete = value.length === CODE_LENGTH;
  const input = useRef<ComponentRef<typeof TextInput>>(null);

  return (
    <View className="mb-2">
      <View className="mb-2 flex-row justify-between">
        <AppText size="small" weight="medium">
          {t.codeField.label}
        </AppText>
        <AppText size="caption" tone="muted">
          {complete ? t.codeField.ready : t.codeField.digitsLeft(CODE_LENGTH - value.length)}
        </AppText>
      </View>

      <Pressable
        onPress={() => input.current?.focus()}
        className="flex-row gap-2"
        accessible={false}
      >
        {Array.from({ length: CODE_LENGTH }, (_, index) => {
          const current = index === value.length;
          return (
            <View
              key={index}
              className={`h-16 flex-1 items-center justify-center rounded-lg border-2 ${
                current
                  ? "border-ink bg-white"
                  : index < value.length
                    ? "border-line bg-white"
                    : "border-subtle bg-subtle"
              }`}
            >
              <AppText size="title">{value[index] ?? ""}</AppText>
            </View>
          );
        })}
        <TextInput
          ref={input}
          accessibilityLabel={t.codeField.label}
          autoFocus
          caretHidden
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          maxLength={CODE_LENGTH}
          value={value}
          onChangeText={(text) => onChange(text.replace(/\D/g, "").slice(0, CODE_LENGTH))}
          className="absolute inset-0 opacity-0"
        />
      </Pressable>
    </View>
  );
}

const clock = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

/**
 * Counts down the wait the server asked for, then offers a resend.
 * `onResend` returns the next wait in seconds, or null when sending failed (the parent shows why).
 */
export function ResendRow({
  initialSeconds,
  onResend,
}: {
  initialSeconds: number;
  onResend: () => Promise<number | null>;
}) {
  const t = useT();
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [resent, setResent] = useState(false);
  const { run } = useSubmit();

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft(secondsLeft - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  function resend() {
    run(async () => {
      setResent(false);
      const next = await onResend();
      if (next !== null) {
        setSecondsLeft(next);
        setResent(true);
      }
    });
  }

  return (
    <View className="my-3 min-h-[44px] items-center justify-center">
      {secondsLeft > 0 ? (
        <View className="flex-row items-center">
          <Feather name="clock" size={15} color={colors.secondary} />
          <AppText size="small" tone="secondary" className="ml-2">
            {t.codeField.resendIn(clock(secondsLeft))}
          </AppText>
        </View>
      ) : (
        <TextButton label={t.codeField.resend} underline onPress={resend} />
      )}
      {resent ? (
        <AppText size="caption" tone="muted" accessibilityLiveRegion="polite">
          {t.codeField.resent}
        </AppText>
      ) : null}
    </View>
  );
}
