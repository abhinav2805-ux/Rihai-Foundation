import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";

import { statusLabel } from "@/components/team/labels";
import { LocationFields } from "@/components/location-fields";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { EmptyState, ListState } from "@/components/ui/display";
import { SelectField, TextField } from "@/components/ui/fields";
import { Screen } from "@/components/ui/screen";
import { CheckboxRow } from "@/components/ui/selection";
import { usePagedList } from "@/hooks/use-paged-list";
import { errorText, useT } from "@/i18n";
import { listTeamCases } from "@/services/team";
import type { TeamCaseRow } from "@/types/team";

const STATUSES = ["New", "Under review", "Advocate assigned", "In progress", "Hearing scheduled", "Bail granted", "Closed", "Declined"];

function Mark({ label, on }: { label: string; on: boolean }) {
  const t = useT();
  return (
    <AppText size="caption" tone={on ? "ink" : "muted"}>
      {label}: {on ? t.team.allotted : t.team.notAllotted}
    </AppText>
  );
}

export default function TeamCases() {
  const t = useT();
  const params = useLocalSearchParams<{ status?: string; missing?: string }>();
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState(params.status ?? "");
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [unassigned, setUnassigned] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);
  useEffect(() => {
    if (params.status) setStatus(params.status);
  }, [params.status]);

  const resetKey = `${q}|${status}|${state}|${district}|${unassigned}|${params.missing ?? ""}`;
  const load = useCallback(
    (page: number, limit: number) =>
      listTeamCases({
        page,
        limit,
        q,
        status: status || undefined,
        state: state || undefined,
        district: district || undefined,
        unassigned: unassigned || undefined,
        missing: params.missing,
      }),
    [district, params.missing, q, state, status, unassigned]
  );
  const list = usePagedList(load, resetKey);

  return (
    <Screen tabbed wide list>
      <Button label={t.team.newMatter} onPress={() => router.push("/team/case/new")} />
      <TextField label={t.team.search} value={search} onChangeText={setSearch} />
      <SelectField
        label={t.team.filterStatus}
        value={status}
        placeholder={t.team.all}
        options={[{ value: "", label: t.team.all }, ...STATUSES.map((value) => ({ value, label: statusLabel(t, value) }))]}
        onChange={setStatus}
      />
      <LocationFields state={state} district={district} onChange={(next) => { setState(next.state); setDistrict(next.district); }} />
      <CheckboxRow checked={unassigned} onToggle={() => setUnassigned(!unassigned)} label={t.team.unassigned} />
      <ListState
        isLoading={list.isLoading && list.items.length === 0}
        error={list.error ? errorText(t, list.error) : null}
        onRetry={list.reload}
      >
        <FlatList
          data={list.items}
          keyExtractor={(item) => item.id}
          onEndReached={list.loadMore}
          refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.reload} />}
          ListEmptyComponent={<EmptyState icon="folder" title={t.team.tabCases} message={t.team.emptyList} />}
          renderItem={({ item }) => <CaseRow item={item} />}
        />
      </ListState>
    </Screen>
  );
}

function CaseRow({ item }: { item: TeamCaseRow }) {
  const t = useT();
  const assigned = item.assigned ?? {};
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: "/team/case/[id]", params: { id: item.id } })}
      className="mb-2 rounded-xl border border-line px-4 py-3"
    >
      <AppText weight="semibold">{item.caseId}</AppText>
      <AppText size="small" tone="secondary">
        {item.caseType} · {item.district}, {item.state}
      </AppText>
      <AppText size="caption" tone="muted">
        {statusLabel(t, item.status)} · {item.created.slice(0, 10)}
      </AppText>
      <View className="mt-1">
        <Mark label={t.team.markSathi} on={!!assigned.volunteer} />
        <Mark label={t.team.markIntern} on={!!assigned.trainee} />
        <Mark label={t.team.markAdvocate} on={!!assigned.advocate} />
      </View>
    </Pressable>
  );
}
