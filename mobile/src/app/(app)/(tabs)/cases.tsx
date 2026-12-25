import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import { TextInput, View } from "react-native";

import { CaseCard } from "@/components/case-card";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { EmptyState, ListState, PageIntro } from "@/components/ui/display";
import { Screen } from "@/components/ui/screen";
import { UnderlineTabs } from "@/components/ui/selection";
import { useStartNewCase } from "@/context/new-case-start";
import { useRemoteList } from "@/hooks/use-remote-list";
import { useT } from "@/i18n";
import { listCases } from "@/services/cases";
import { colors } from "@/theme/colors";

type Filter = "all" | "active" | "closed";

const FILTERS: Filter[] = ["all", "active", "closed"];

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View className="flex-1 items-center">
      <AppText size="title">{String(value).padStart(2, "0")}</AppText>
      <AppText size="small" tone="muted">
        {label}
      </AppText>
    </View>
  );
}

/** CL-03 */
export default function Cases() {
  const t = useT();
  const startNewCase = useStartNewCase();
  const { items, isLoading, error, reload } = useRemoteList(listCases);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const closed = items.filter((item) => item.status === "closed").length;
  const term = query.trim().toLowerCase();
  const visible = items.filter((item) => {
    if (filter === "active" && item.status === "closed") return false;
    if (filter === "closed" && item.status !== "closed") return false;
    return `${item.reference} ${item.title} ${item.beneficiaryName}`.toLowerCase().includes(term);
  });

  return (
    <Screen tabbed>
      <View className="mt-4">
        <PageIntro title={t.family.myCasesTitle} subtitle={t.family.myCasesSubtitle} />
      </View>

      <ListState isLoading={isLoading} error={error} onRetry={reload}>
        <View className="mb-5 flex-row">
          <Stat value={items.length} label={t.family.totalCases} />
          <Stat value={items.length - closed} label={t.family.active} />
          <Stat value={closed} label={t.family.closed} />
        </View>

        <View className="min-h-[48px] flex-row items-center rounded-lg border border-line px-4">
          <Feather name="search" size={18} color={colors.muted} />
          <TextInput
            accessibilityLabel={t.family.searchCases}
            placeholder={t.family.searchCases}
            placeholderTextColor={colors.muted}
            value={query}
            onChangeText={setQuery}
            className="ml-3 flex-1 py-3 font-inter text-foreground"
            style={{ fontSize: 16 }}
          />
        </View>

        <View className="mb-4 mt-2">
          <UnderlineTabs
            tabs={FILTERS.map((key) => ({
              key,
              label: key === "all" ? t.family.all : key === "active" ? t.family.active : t.family.closed,
            }))}
            active={filter}
            onChange={setFilter}
          />
        </View>

        {visible.length === 0 ? (
          <EmptyState
            icon="folder"
            title={items.length === 0 ? t.family.noCases : t.family.noMatch}
            message={items.length === 0 ? t.family.noCasesBody : t.family.noMatchBody}
          />
        ) : (
          <View className="gap-3">
            {visible.map((item) => (
              <CaseCard key={item.id} item={item} />
            ))}
          </View>
        )}
      </ListState>

      <Button
        label={t.family.submitNew}
        icon="plus"
        onPress={startNewCase}
        className="mt-5"
      />
    </Screen>
  );
}
