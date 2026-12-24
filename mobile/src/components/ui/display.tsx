import { Feather } from "@expo/vector-icons";
import { ReactNode } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { TextButton } from "@/components/ui/button";
import { useT } from "@/i18n";
import { colors } from "@/theme/colors";

type IconName = keyof typeof Feather.glyphMap;

export function PageIntro({
  icon,
  title,
  subtitle,
}: {
  icon?: ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <View className="mb-6 mt-2">
      {icon ? <View className="mb-4">{icon}</View> : null}
      <AppText size="title" accessibilityRole="header">
        {title}
      </AppText>
      <AppText size="small" tone="secondary" className="mt-2">
        {subtitle}
      </AppText>
    </View>
  );
}

export function Notice({ icon, text, boxed }: { icon: IconName; text: string; boxed?: boolean }) {
  return (
    <View className={`flex-row ${boxed ? "rounded-lg bg-subtle p-4" : ""}`}>
      <Feather name={icon} size={18} color={colors.secondary} />
      <AppText size="caption" tone="secondary" className="ml-3 flex-1">
        {text}
      </AppText>
    </View>
  );
}

export function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <AppText accessibilityRole="alert" size="small" tone="danger" className="mb-3 text-center">
      {message}
    </AppText>
  );
}

export function EmptyState({
  icon,
  title,
  message,
}: {
  icon: IconName;
  title: string;
  message: string;
}) {
  return (
    <View className="items-center rounded-xl border border-line px-6 py-8">
      <Feather name={icon} size={30} color={colors.muted} />
      <AppText weight="semibold" className="mt-4 text-center">
        {title}
      </AppText>
      <AppText size="small" tone="muted" className="mt-2 text-center">
        {message}
      </AppText>
    </View>
  );
}

/** Shows loading and error states; renders children once data has arrived. */
export function ListState({
  isLoading,
  error,
  onRetry,
  children,
}: {
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  children: ReactNode;
}) {
  const t = useT();
  if (isLoading) {
    return (
      <View className="items-center py-10">
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }
  if (error) {
    return (
      <View className="items-center rounded-xl border border-line px-6 py-8">
        <Feather name="alert-circle" size={30} color={colors.muted} />
        <AppText size="small" tone="secondary" className="my-3 text-center">
          {error}
        </AppText>
        <TextButton label={t.common.tryAgain} icon="refresh-cw" onPress={onRetry} />
      </View>
    );
  }
  return <>{children}</>;
}

export function ListRow({
  icon,
  title,
  subtitle,
  caption,
  trailing,
  onPress,
}: {
  icon: IconName;
  title: string;
  subtitle?: string;
  caption?: string;
  trailing?: ReactNode;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      disabled={!onPress}
      onPress={onPress}
      className="min-h-[60px] flex-row items-center px-4 py-3 active:bg-subtle"
    >
      <Feather name={icon} size={20} color={colors.ink} />
      <View className="ml-3 flex-1">
        {caption ? (
          <AppText size="caption" tone="muted">
            {caption}
          </AppText>
        ) : null}
        <AppText size="small" weight="medium">
          {title}
        </AppText>
        {subtitle ? (
          <AppText size="caption" tone="muted" className="mt-0.5">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {trailing ?? (onPress ? <Feather name="chevron-right" size={18} color={colors.muted} /> : null)}
    </Pressable>
  );
}

export function SectionLabel({ children }: { children: string }) {
  return (
    <AppText size="caption" weight="medium" tone="muted" className="mb-2 mt-6 uppercase tracking-wider">
      {children}
    </AppText>
  );
}

export function StepProgress({ current, total }: { current: number; total: number }) {
  return (
    <View
      className="mb-6 flex-row gap-2"
      accessibilityLabel={`Step ${current} of ${total}`}
    >
      {Array.from({ length: total }, (_, index) => (
        <View
          key={index}
          className={`h-1 flex-1 rounded-full ${index < current ? "bg-ink" : "bg-line"}`}
        />
      ))}
    </View>
  );
}
