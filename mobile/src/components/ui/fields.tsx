import { Feather } from "@expo/vector-icons";
import { ReactNode, useState } from "react";
import { FlatList, Modal, Platform, Pressable, TextInput, TextInputProps, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/app-text";
import { VoiceButton } from "@/components/voice-button";
import { useT } from "@/i18n";
import type { ListenProblem } from "@/services/speech";
import { colors } from "@/theme/colors";

type LabelProps = { label: string; required?: boolean; optional?: boolean };

function FieldLabel({ label, required, optional }: LabelProps) {
  const t = useT();
  return (
    <View className="mb-2 flex-row justify-between">
      <AppText size="small" weight="medium">
        {label}
        {required ? " *" : ""}
      </AppText>
      {optional ? (
        <AppText size="caption" tone="muted">
          {t.family.optional}
        </AppText>
      ) : null}
    </View>
  );
}

type TextFieldProps = TextInputProps &
  LabelProps & {
    prefix?: string;
    trailing?: ReactNode;
    helper?: string;
    helperRight?: string;
    error?: string;
    locked?: boolean;
    /** Adds a microphone, so the box can be filled by speaking. */
    voice?: boolean;
  };

export function TextField({
  label,
  required,
  optional,
  prefix,
  trailing,
  helper,
  helperRight,
  error,
  locked,
  voice,
  ...input
}: TextFieldProps) {
  const t = useT();
  const [voiceProblem, setVoiceProblem] = useState<ListenProblem | null>(null);
  const help = voiceProblem ? t.voice[voiceProblem] : helper;
  const [focused, setFocused] = useState(false);
  const border = error ? "border-danger" : focused ? "border-ink" : "border-line";

  return (
    <View className="mb-5">
      <FieldLabel label={label} required={required} optional={optional} />
      <View
        className={`min-h-[52px] flex-row items-center rounded-lg border px-4 ${border} ${
          locked ? "bg-subtle" : "bg-white"
        }`}
      >
        {prefix ? (
          <View className="mr-3 border-r border-line pr-3">
            <AppText>{prefix}</AppText>
          </View>
        ) : null}
        <TextInput
          accessibilityLabel={label}
          editable={!locked}
          placeholderTextColor={colors.muted}
          selectionColor={colors.ink}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className="min-w-0 flex-1 py-3 font-inter text-foreground"
          {...input}
          style={[
            { fontSize: 16, minWidth: 0 },
            Platform.OS === "web" ? ({ outlineStyle: "none", outlineWidth: 0 } as object) : null,
            input.style,
          ]}
        />
        {trailing}
        {voice && !locked && input.onChangeText ? (
          <VoiceButton value={input.value ?? ""} maxLength={input.maxLength} onChange={input.onChangeText} onProblem={setVoiceProblem} />
        ) : null}
      </View>
      {error || help || helperRight ? (
        <View className="mt-2 flex-row justify-between">
          <AppText size="caption" tone={error ? "danger" : "muted"} className="flex-1">
            {error ?? help}
          </AppText>
          {helperRight ? (
            <AppText size="caption" tone="muted">
              {helperRight}
            </AppText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export function VerifiedBadge({ label }: { label?: string }) {
  const t = useT();
  const text = label ?? t.common.verified;
  return (
    <View className="flex-row items-center">
      <Feather name="check" size={16} color={colors.ink} />
      <AppText size="small" weight="medium" className="ml-1">
        {text}
      </AppText>
    </View>
  );
}

type Option = { value: string; label: string };

type SelectFieldProps = LabelProps & {
  value: string;
  placeholder: string;
  options: Option[];
  onChange: (value: string) => void;
  disabled?: boolean;
};

export function SelectField({
  value,
  placeholder,
  options,
  onChange,
  disabled,
  ...label
}: SelectFieldProps) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const selected = options.find((option) => option.value === value)?.label ?? value;

  return (
    <View className="mb-5">
      <FieldLabel {...label} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label.label}
        disabled={disabled}
        onPress={() => setOpen(true)}
        className={`min-h-[52px] flex-row items-center justify-between rounded-lg border border-line px-4 ${
          disabled ? "bg-subtle" : "bg-white"
        }`}
      >
        <AppText tone={selected ? "default" : "muted"} className="flex-1">
          {selected || placeholder}
        </AppText>
        <Feather name="chevron-down" size={20} color={disabled ? colors.disabled : colors.ink} />
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View className="flex-1 justify-end bg-black/40">
          <Pressable
            accessibilityLabel="Close"
            className="flex-1"
            onPress={() => setOpen(false)}
          />
          <View
            className="max-h-[70%] rounded-t-xl bg-white pt-4"
            style={{ paddingBottom: insets.bottom + 8 }}
          >
            <AppText size="heading" className="px-5 pb-2">
              {label.label}
            </AppText>
            <FlatList
              data={options}
              keyExtractor={(option) => option.value}
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    onChange(item.value);
                    setOpen(false);
                  }}
                  className="min-h-[52px] flex-row items-center justify-between border-b border-line px-5 active:bg-subtle"
                >
                  <AppText className="flex-1">{item.label}</AppText>
                  {item.value === value ? (
                    <Feather name="check" size={18} color={colors.ink} />
                  ) : null}
                </Pressable>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}
