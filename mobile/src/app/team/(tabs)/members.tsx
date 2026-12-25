import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";

import { FilterSlot } from "@/components/team/list-filters";
import { approvalLabel, idStatusLabel, roleLabel } from "@/components/team/labels";
import { TeamPagedScreen } from "@/components/team/paged-screen";
import { ListRow } from "@/components/ui/display";
import { SelectField } from "@/components/ui/fields";
import { LocationFields } from "@/components/location-fields";
import { useHomeStamp } from "@/hooks/use-home-stamp";
import { usePagedList } from "@/hooks/use-paged-list";
import { useT } from "@/i18n";
import { listTeamMembers } from "@/services/team";

export default function TeamMembers() {
  const t = useT();
  const params = useLocalSearchParams<{ approval?: string; stamp?: string }>();
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [approval, setApproval] = useState(params.approval ?? "pending");
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);
  useHomeStamp(params.stamp, () => {
    setSearch("");
    setQ("");
    setRole("");
    setApproval(params.approval ?? "");
    setState("");
    setDistrict("");
  });

  const resetKey = `${q}|${role}|${approval}|${state}|${district}`;
  const load = useCallback(
    (page: number, limit: number) =>
      listTeamMembers({
        page,
        limit,
        q,
        role: role || undefined,
        approval: approval || undefined,
        state: state || undefined,
        district: district || undefined,
      }),
    [approval, district, q, role, state]
  );
  const list = usePagedList(load, resetKey);
  const activeCount = [role, approval, state, district].filter(Boolean).length;

  return (
    <TeamPagedScreen
      title={t.team.tabMembers}
      emptyIcon="users"
      tabbed
      search={search}
      onSearch={setSearch}
      activeCount={activeCount}
      onClear={() => {
        setRole("");
        setApproval("");
        setState("");
        setDistrict("");
      }}
      filters={
        <>
          <FilterSlot>
            <SelectField
              label={t.team.filterRole}
              value={role}
              placeholder={t.team.all}
              options={[
                { value: "", label: t.team.all },
                { value: "advocate", label: t.team.roleAdvocate },
                { value: "volunteer", label: t.team.roleVolunteer },
                { value: "trainee", label: t.team.roleTrainee },
              ]}
              onChange={setRole}
            />
          </FilterSlot>
          <FilterSlot>
            <SelectField
              label={t.team.filterApproval}
              value={approval}
              placeholder={t.team.all}
              options={[
                { value: "", label: t.team.all },
                { value: "pending", label: t.team.approvalPending },
                { value: "approved", label: t.team.approvalApproved },
                { value: "rejected", label: t.team.approvalRejected },
                { value: "suspended", label: t.team.approvalSuspended },
              ]}
              onChange={setApproval}
            />
          </FilterSlot>
          <LocationFields optional state={state} district={district} onChange={(next) => { setState(next.state); setDistrict(next.district); }} />
        </>
      }
      list={list}
      renderItem={(item) => (
        <ListRow
          icon="user"
          title={item.name}
          subtitle={`${roleLabel(t, item.role)} · ${item.district ?? ""}`}
          caption={`${approvalLabel(t, item.approval)} · ${idStatusLabel(t, item.idStatus)}`}
          onPress={() => router.push({ pathname: "/team/member/[id]", params: { id: item.id } })}
        />
      )}
    />
  );
}
