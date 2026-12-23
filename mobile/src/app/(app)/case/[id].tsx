import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";

import { StatusBadge } from "@/components/case-card";
import { AppText } from "@/components/ui/app-text";
import { EmptyState, ListRow, ListState } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useRemoteList } from "@/hooks/use-remote-list";
import { listCases } from "@/services/cases";
import { formatDate } from "@/utils/format";

export default function CaseDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { items, isLoading, error, reload } = useRemoteList(listCases);
  const item = items.find((entry) => entry.id === id);

  return (
    <Screen header={<BackHeader />}>
      <ListState isLoading={isLoading} error={error} onRetry={reload}>
        {item ? (
          <>
            <View className="flex-row items-center justify-between">
              <AppText size="small" tone="muted">
                {item.reference}
              </AppText>
              <StatusBadge status={item.status} />
            </View>
            <AppText size="title" className="mb-5 mt-2" accessibilityRole="header">
              {item.title}
            </AppText>
            <View className="rounded-xl border border-line">
              <ListRow icon="user" caption="Beneficiary" title={item.beneficiaryName} />
              <View className="border-t border-line">
                <ListRow icon="calendar" caption="Submitted" title={formatDate(item.submittedAt)} />
              </View>
            </View>
          </>
        ) : (
          <EmptyState
            icon="folder"
            title="Case not found"
            message="This case is no longer available."
          />
        )}
      </ListState>
    </Screen>
  );
}
