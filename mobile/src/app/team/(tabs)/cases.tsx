import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, View } from "react-native";

import { FilterSlot } from "@/components/team/list-filters";
import { statusLabel } from "@/components/team/labels";
import { TeamPagedScreen } from "@/components/team/paged-screen";
import { LocationFields } from "@/components/location-fields";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/fields";
import { CheckboxRow } from "@/components/ui/selection";
import { useHomeStamp } from "@/hooks/use-home-stamp";
import { usePagedList } from "@/hooks/use-paged-list";
import { useT } from "@/i18n";
import { listTeamCases } from "@/services/team";
import type { TeamCaseRow } from "@/types/team";

const STATUSES = ["New", "Under review", "Advocate assigned", "In progress", "Hearing scheduled", "Bail granted", "Closed", "Declined"];
const MISSING = ["advocate", "volunteer", "trainee"] as const;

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
  const params = useLocalSearchParams<{ status?: string; missing?: string; stamp?: string }>();
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState(params.status ?? "");
  const [missing, setMissing] = useState(MISSING.includes(params.missing as (typeof MISSING)[number]) ? (params.missing as string) : "");
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [unassigned, setUnassigned] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);
  useHomeStamp(params.stamp, () => {
    setSearch("");
    setQ("");
    setStatus(params.status ?? "");
    setMissing(MISSING.includes(params.missing as (typeof MISSING)[number]) ? (params.missing as string) : "");
    setState("");
    setDistrict("");
    setUnassigned(false);
  });

  const resetKey = `${q}|${status}|${state}|${district}|${unassigned}|${missing}`;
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
        missing: missing || undefined,
      }),
    [district, missing, q, state, status, unassigned]
  );
  const list = usePagedList(load, resetKey);
  const activeCount = [status, state, district, missing, unassigned].filter(Boolean).length;

  return (
    <TeamPagedScreen
      title={t.team.tabCases}
      emptyIcon="folder"
      tabbed
      top={<Button label={t.team.newMatter} onPress={() => router.push("/team/case/new")} />}
      search={search}
      onSearch={setSearch}
      activeCount={activeCount}
      onClear={() => {
        setStatus("");
        setMissing("");
        setState("");
        setDistrict("");
        setUnassigned(false);
      }}
      filters={
        <>
          <FilterSlot>
            <SelectField
              label={t.team.filterStatus}
              value={status}
              placeholder={t.team.all}
              options={[{ value: "", label: t.team.all }, ...STATUSES.map((value) => ({ value, label: statusLabel(t, value) }))]}
              onChange={setStatus}
            />
          </FilterSlot>
          <FilterSlot>
            <SelectField
              label={t.team.filterMissing}
              value={missing}
              placeholder={t.team.all}
              options={[
                { value: "", label: t.team.all },
                { value: "volunteer", label: t.team.markSathi },
                { value: "trainee", label: t.team.markIntern },
                { value: "advocate", label: t.team.markAdvocate },
              ]}
              onChange={setMissing}
            />
          </FilterSlot>
          <LocationFields optional state={state} district={district} onChange={(next) => { setState(next.state); setDistrict(next.district); }} />
          <FilterSlot>
            <CheckboxRow checked={unassigned} onToggle={() => setUnassigned(!unassigned)} label={t.team.unassigned} />
          </FilterSlot>
        </>
      }
      list={list}
      renderItem={(item) => <CaseRow item={item} />}
    />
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
