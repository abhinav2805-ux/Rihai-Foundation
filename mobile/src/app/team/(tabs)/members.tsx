import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl } from "react-native";

import { approvalLabel, idStatusLabel, roleLabel } from "@/components/team/labels";
import { EmptyState, ListRow, ListState } from "@/components/ui/display";
import { SelectField, TextField } from "@/components/ui/fields";
import { Screen } from "@/components/ui/screen";
import { LocationFields } from "@/components/location-fields";
import { usePagedList } from "@/hooks/use-paged-list";
import { errorText, useT } from "@/i18n";
import { listTeamMembers } from "@/services/team";

export default function TeamMembers() {
  const t = useT();
  const params = useLocalSearchParams<{ approval?: string }>();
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
  useEffect(() => {
    if (params.approval) setApproval(params.approval);
  }, [params.approval]);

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

  return (
    <Screen tabbed wide list>
      <TextField label={t.team.search} value={search} onChangeText={setSearch} />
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
      <SelectField
        label={t.team.filterApproval}
        value={approval}
        placeholder={t.team.waiting}
        options={[
          { value: "", label: t.team.all },
          { value: "pending", label: t.team.approvalPending },
          { value: "approved", label: t.team.approvalApproved },
          { value: "rejected", label: t.team.approvalRejected },
          { value: "suspended", label: t.team.approvalSuspended },
        ]}
        onChange={setApproval}
      />
      <LocationFields state={state} district={district} onChange={(next) => { setState(next.state); setDistrict(next.district); }} />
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
          ListEmptyComponent={<EmptyState icon="users" title={t.team.tabMembers} message={t.team.emptyList} />}
          renderItem={({ item }) => (
            <ListRow
              icon="user"
              title={item.name}
              subtitle={`${roleLabel(t, item.role)} · ${item.district ?? ""}`}
              caption={`${approvalLabel(t, item.approval)} · ${idStatusLabel(t, item.idStatus)}`}
              onPress={() => router.push({ pathname: "/team/member/[id]", params: { id: item.id } })}
            />
          )}
        />
      </ListState>
    </Screen>
  );
}
