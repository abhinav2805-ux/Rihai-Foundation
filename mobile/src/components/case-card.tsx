import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { useSession } from "@/context/session";
import { useT } from "@/i18n";
import { colors } from "@/theme/colors";
import type { LegalCase } from "@/types";
import { formatDate } from "@/utils/format";

export function StatusBadge({
  status,
  hasAdvocate,
}: {
  status: LegalCase["status"];
  hasAdvocate: boolean;
}) {
  const t = useT();
  const labels = {
    submitted: t.family.statusSubmitted,
    under_review: t.family.statusReview,
    advocate_appointed: t.family.statusProgress,
    closed: t.family.statusClosed,
  };
  const label = labels[status];

  return (
    <View className="rounded bg-subtle px-2 py-1">
      <AppText size="micro" tone="secondary">
        {label}
      </AppText>
    </View>
  );
}

export function CaseCard({ item }: { item: LegalCase }) {
  const { language } = useSession();
  const t = useT();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: "/case/[id]", params: { id: item.id } })}
      className="rounded-xl border border-line bg-white p-4 active:bg-canvas"
    >
      <View className="flex-row items-center justify-between">
        <AppText size="caption" tone="muted">
          {item.reference}
        </AppText>
        <StatusBadge status={item.status} hasAdvocate={!!item.advocate} />
      </View>
      <AppText weight="semibold" className="mt-2">
        {language === "hi" && item.titleHi ? item.titleHi : item.title}
      </AppText>
      <AppText size="small" tone="secondary">
        {t.family.forPerson(item.beneficiaryName)}
      </AppText>
      <View className="mt-2 flex-row items-center">
        <Feather name="calendar" size={14} color={colors.muted} />
        <AppText size="caption" tone="muted" className="ml-2">
          {t.family.submitted}: {formatDate(item.submittedAt)}
        </AppText>
      </View>
      <View className="mt-3 flex-row items-center justify-between border-t border-line pt-3">
        <AppText size="small" weight="medium">
          {t.family.viewDetails}
        </AppText>
        <Feather name="arrow-right" size={18} color={colors.ink} />
      </View>
    </Pressable>
  );
}
