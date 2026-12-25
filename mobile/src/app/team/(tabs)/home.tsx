import { router, useFocusEffect, type Href } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { EmptyState, ListRow, ListState, SectionLabel } from "@/components/ui/display";
import { TextField } from "@/components/ui/fields";
import { Screen } from "@/components/ui/screen";
import { errorText, useT } from "@/i18n";
import { getTeamStats } from "@/services/team";
import type { TeamDistrict, TeamStats } from "@/types/team";

function count(value: unknown) {
  return Number(value ?? 0);
}

function membersOf(row: TeamDistrict) {
  return count(row.advocates) + count(row.volunteers) + count(row.trainees);
}

export default function TeamHome() {
  const t = useT();
  const [search, setSearch] = useState("");
  const [stats, setStats] = useState<TeamStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const request = useRef(0);
  const statsRef = useRef(stats);
  statsRef.current = stats;
  const seen = useRef(false);

  const reload = useCallback((quiet = false) => {
    const id = ++request.current;
    if (!quiet) setIsLoading(true);
    setError(null);
    getTeamStats()
      .then((next) => {
        if (id !== request.current) return;
        setStats(next);
      })
      .catch((cause) => {
        if (id !== request.current) return;
        if (!statsRef.current) setError(cause);
      })
      .finally(() => {
        if (id === request.current) setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  useFocusEffect(
    useCallback(() => {
      if (!seen.current) {
        seen.current = true;
        return;
      }
      reload(true);
    }, [reload])
  );

  const districts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (stats?.districts ?? []).filter(
      (row) => !q || row.district.toLowerCase().includes(q) || row.state.toLowerCase().includes(q)
    );
  }, [search, stats]);

  const totals = stats?.totals;
  const attention = [
    { key: "visits", label: t.teamVisit.toConfirm, value: count(totals?.visitsToConfirm), href: "/team/visits?view=waiting" },
    { key: "approvals", label: t.team.approvalsWaiting, value: count(totals?.pendingApprovals), href: "/team/members?approval=pending" },
    { key: "new", label: t.team.newMatters, value: count(totals?.newCases), href: "/team/cases?status=New" },
    { key: "sathi", label: t.team.mattersWithoutSathi, value: count(totals?.casesWithoutSathi), href: "/team/cases?missing=volunteer" },
    { key: "follow", label: t.team.followUpsDue, value: count(totals?.followUpsDue), href: "/team/enquiries?due=true" },
    { key: "pay", label: t.team.donationsToCheck, value: count(totals?.pendingPayments), href: "/team/donations?status=pending" },
    { key: "msg", label: t.team.messagesToSend, value: count(totals?.queuedMessages), href: "/team/messages?status=queued" },
  ] as const;

  return (
    <Screen tabbed wide>
      <AppText size="title" className="mt-2" accessibilityRole="header">
        {t.team.homeTitle}
      </AppText>
      <ListState isLoading={isLoading && !stats} error={error && !stats ? errorText(t, error) : null} onRetry={() => reload()}>
        {count(totals?.visitAlerts) > 0 ? (
          <View className="mt-4 rounded-xl border-2 border-danger">
            <ListRow
              icon="alert-triangle"
              title={t.teamVisit.helpRow}
              trailing={<AppText weight="semibold">{count(totals?.visitAlerts)}</AppText>}
              onPress={() => router.push(`/team/visits?view=help&stamp=${Date.now()}` as Href)}
            />
          </View>
        ) : null}
        <View className="mt-4 flex-row flex-wrap gap-3">
          {[
            [t.team.matters, count(totals?.cases)],
            [t.team.advocates, count(totals?.advocates)],
            [t.team.sathis, count(totals?.volunteers)],
            [t.team.interns, count(totals?.trainees)],
          ].map(([label, value]) => (
            <View key={String(label)} className="min-w-[140px] flex-1 rounded-xl border border-line px-4 py-3">
              <AppText size="caption" tone="muted">
                {label}
              </AppText>
              <AppText size="title">{value}</AppText>
            </View>
          ))}
        </View>
        <SectionLabel>{t.team.needsAttention}</SectionLabel>
        <View className="overflow-hidden rounded-xl border border-line">
          {attention.map((row) => (
            <ListRow
              key={row.key}
              icon="alert-circle"
              title={row.label}
              trailing={<AppText weight="semibold">{row.value}</AppText>}
              onPress={() => router.push(`${row.href}&stamp=${Date.now()}` as Href)}
            />
          ))}
        </View>
        <SectionLabel>{t.team.districts}</SectionLabel>
        <TextField label={t.team.searchDistrict} value={search} onChangeText={setSearch} />
        {districts.length === 0 ? (
          <EmptyState icon="map" title={t.team.districts} message={t.team.emptyDistricts} />
        ) : (
          <View className="overflow-hidden rounded-xl border border-line">
            {districts.map((row) => (
              <ListRow
                key={`${row.state}-${row.district}`}
                icon="map-pin"
                title={row.district}
                subtitle={`${row.state} · ${t.team.matters} ${count(row.cases)} · ${t.team.members} ${membersOf(row)}`}
              />
            ))}
          </View>
        )}
      </ListState>
    </Screen>
  );
}
