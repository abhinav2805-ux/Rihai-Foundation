import { Feather } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { colors } from "@/theme/colors";

type IconName = keyof typeof Feather.glyphMap;

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "inverse";
  disabled?: boolean;
  loading?: boolean;
  icon?: IconName;
  trailingIcon?: IconName;
  className?: string;
};

export function Button({
  label,
  onPress,
  variant = "primary",
  disabled,
  loading,
  icon,
  trailingIcon,
  className = "",
}: ButtonProps) {
  const background = disabled ? "bg-line" : variant === "inverse" ? "bg-white" : "bg-ink";
  const color = disabled ? colors.muted : variant === "inverse" ? colors.ink : colors.white;
  const tone = disabled ? "muted" : variant === "inverse" ? "ink" : "inverse";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      className={`min-h-[52px] flex-row items-center justify-center rounded-lg px-6 active:opacity-80 ${background} ${className}`}
    >
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <>
          {icon ? (
            <View className="mr-2">
              <Feather name={icon} size={18} color={color} />
            </View>
          ) : null}
          <AppText weight="semibold" tone={tone}>
            {label}
          </AppText>
          {trailingIcon ? (
            <View className="ml-2">
              <Feather name={trailingIcon} size={18} color={color} />
            </View>
          ) : null}
        </>
      )}
    </Pressable>
  );
}

type TextButtonProps = {
  label: string;
  onPress: () => void;
  icon?: IconName;
  underline?: boolean;
  tone?: "default" | "secondary" | "muted";
  className?: string;
};

export function TextButton({
  label,
  onPress,
  icon,
  underline,
  tone = "secondary",
  className = "",
}: TextButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={`min-h-[44px] flex-row items-center justify-center active:opacity-60 ${className}`}
    >
      {icon ? (
        <View className="mr-2">
          <Feather name={icon} size={16} color={colors.secondary} />
        </View>
      ) : null}
      <AppText size="small" weight="medium" tone={tone} underline={underline}>
        {label}
      </AppText>
    </Pressable>
  );
}
