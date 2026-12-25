import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable } from "react-native";

import { FilterSlot } from "@/components/team/list-filters";
import { leadStatusLabel, leadWantsLabel } from "@/components/team/labels";
import { TeamPagedScreen } from "@/components/team/paged-screen";
import { LocationFields } from "@/components/location-fields";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/fields";
import { CheckboxRow } from "@/components/ui/selection";
import { useHomeStamp } from "@/hooks/use-home-stamp";
import { usePagedList } from "@/hooks/use-paged-list";
import { useT } from "@/i18n";
import { listTeamLeads } from "@/services/team";
import type { TeamLeadRow } from "@/types/team";

const STATUSES = ["new", "contacted", "waiting_papers", "registered", "declined", "closed"];
const WANTS = ["legal_help", "advocate", "volunteer", "trainee", "contact", "other"];

export default function TeamEnquiries() {
  const t = useT();
  const params = useLocalSearchParams<{ due?: string; stamp?: string }>();
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [wants, setWants] = useState("");
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [due, setDue] = useState(params.due === "true");
  useEffect(() => {
    const timer = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);
  useHomeStamp(params.stamp, () => {
    setSearch("");
    setQ("");
    setStatus("");
    setWants("");
    setState("");
    setDistrict("");
    setDue(params.due === "true");
  });

  const resetKey = `${q}|${status}|${wants}|${state}|${district}|${due}`;
  const load = useCallback(
    (page: number, limit: number) =>
      listTeamLeads({
        page,
        limit,
        q,
        status: status || undefined,
        wants: wants || undefined,
        state: state || undefined,
        district: district || undefined,
        due: due || undefined,
      }),
    [district, due, q, state, status, wants]
  );
  const list = usePagedList(load, resetKey);
  const activeCount = [status, wants, state, district, due].filter(Boolean).length;

  return (
    <TeamPagedScreen
      title={t.team.tabEnquiries}
      emptyIcon="inbox"
      tabbed
      top={<Button label={t.team.addEnquiry} onPress={() => router.push("/team/enquiry/new")} />}
      search={search}
      onSearch={setSearch}
      activeCount={activeCount}
      onClear={() => {
        setStatus("");
        setWants("");
        setState("");
        setDistrict("");
        setDue(false);
      }}
      filters={
        <>
          <FilterSlot>
            <SelectField
              label={t.team.filterStatus}
              value={status}
              placeholder={t.team.all}
              options={[{ value: "", label: t.team.all }, ...STATUSES.map((value) => ({ value, label: leadStatusLabel(t, value) }))]}
              onChange={setStatus}
            />
          </FilterSlot>
          <FilterSlot>
            <SelectField
              label={t.team.filterPurpose}
              value={wants}
              placeholder={t.team.all}
              options={[{ value: "", label: t.team.all }, ...WANTS.map((value) => ({ value, label: leadWantsLabel(t, value) }))]}
              onChange={setWants}
            />
          </FilterSlot>
          <LocationFields optional state={state} district={district} onChange={(next) => { setState(next.state); setDistrict(next.district); }} />
          <FilterSlot>
            <CheckboxRow checked={due} onToggle={() => setDue(!due)} label={t.team.followUpDue} />
          </FilterSlot>
        </>
      }
      list={list}
      renderItem={(item) => <LeadRow item={item} />}
    />
  );
}

function LeadRow({ item }: { item: TeamLeadRow }) {
  const t = useT();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: "/team/enquiry/[id]", params: { id: item.id } })}
      className="mb-2 rounded-xl border border-line px-4 py-3"
    >
      <AppText weight="semibold">{item.name || item.phone || item.id}</AppText>
      <AppText size="small" tone="secondary">
        {leadWantsLabel(t, item.wants)}
        {item.district ? ` · ${item.district}` : ""}
        {item.state ? `, ${item.state}` : ""}
      </AppText>
      <AppText size="caption" tone="muted">
        {leadStatusLabel(t, item.status)}
        {item.nextFollowUp ? ` · ${String(item.nextFollowUp).slice(0, 10)}` : ""}
      </AppText>
    </Pressable>
  );
}
