import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, View } from "react-native";

import { HelpContacts } from "@/components/help-contacts";
import { SathiAgreement } from "@/components/sathi/agreement";
import { SathiVisits } from "@/components/sathi/sathi-visits";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorText, ListState, PageIntro } from "@/components/ui/display";
import { Screen } from "@/components/ui/screen";
import { useSession } from "@/context/session";
import { useRemoteList } from "@/hooks/use-remote-list";
import { errorText, useT } from "@/i18n";
import { getAccountState } from "@/services/auth";
import { listMemberCases } from "@/services/member";
import type { AccountState, Approval } from "@/types";
import Waiting from "./waiting";

function approvalLabel(t: ReturnType<typeof useT>, approval: Approval | null) {
  if (approval === "approved") return t.sathiHome.approved;
  if (approval === "rejected") return t.sathiHome.rejected;
  if (approval === "suspended") return t.sathiHome.suspended;
  return t.sathiHome.pending;
}

function AssignedMatters() {
  const t = useT();
  const { items, isLoading, error, reload } = useRemoteList(listMemberCases);

  return (
    <View className="mt-6">
      <PageIntro title={t.member.assignedTitle} subtitle={t.member.assignedSubtitle} />
      <ListState isLoading={isLoading} error={error} onRetry={reload}>
        {items.length === 0 ? (
          <EmptyState icon="folder" title={t.member.emptyTitle} message={t.member.empty} />
        ) : (
          <View className="gap-3">
            {items.map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                onPress={() => router.push({ pathname: "/case/[id]", params: { id: item.id } })}
                className="rounded-xl border border-line p-4 active:bg-canvas"
              >
                <AppText size="caption" tone="muted">
                  {item.caseId}
                </AppText>
                <AppText weight="semibold" className="mt-1">
                  {item.district}, {item.state}
                </AppText>
                <AppText size="small" tone="secondary" className="mt-1">
                  {t.family.caseStatus[item.status as keyof typeof t.family.caseStatus] ?? item.status}
                  {item.allotment === "offered" ? ` · ${t.member.offered}` : ` · ${t.member.accepted}`}
                </AppText>
              </Pressable>
            ))}
          </View>
        )}
      </ListState>
    </View>
  );
}

function SathiHome() {
  const t = useT();
  const { signOut } = useSession();
  const [account, setAccount] = useState<AccountState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    getAccountState()
      .then(setAccount)
      .catch((cause) => setError(errorText(t, cause)))
      .finally(() => setLoading(false));
  }, [t]);

  // Focus alone is not reported for the first screen shown after sign-in.
  useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const profile = account?.profile;
  const approved = account?.approval === "approved";

  return (
    <Screen>
      <PageIntro title={t.sathiHome.title} subtitle={t.sathiHome.subtitle} />
      <ListState isLoading={loading} error={error} onRetry={load}>
        {account ? (
          <View className="gap-4">
            {account.agreed ? null : <SathiAgreement onAgreed={load} />}
            {approved ? <SathiVisits /> : null}
            <View>
              <AppText size="caption" tone="muted">
                {t.details.fullName}
              </AppText>
              <AppText weight="semibold" className="mt-1">
                {profile?.fullName}
              </AppText>
            </View>
            <View>
              <AppText size="caption" tone="muted">
                {t.sathiHome.district}
              </AppText>
              <AppText weight="semibold" className="mt-1">
                {profile?.district}
                {profile?.state ? `, ${profile.state}` : ""}
              </AppText>
            </View>
            <View>
              <AppText size="caption" tone="muted">
                {t.sathiHome.status}
              </AppText>
              <AppText weight="semibold" className="mt-1">
                {approvalLabel(t, account.approval)}
              </AppText>
            </View>
            <View>
              <AppText size="heading" className="mb-3">
                {t.family.helpSupport}
              </AppText>
              <HelpContacts />
            </View>
            {approved ? <AssignedMatters /> : null}
            <Button label={t.common.signOut} onPress={signOut} variant="inverse" className="mt-2" />
          </View>
        ) : (
          <ErrorText message={error} />
        )}
      </ListState>
    </Screen>
  );
}

export default function MemberHome() {
  const t = useT();
  const { session, signOut } = useSession();

  if (session?.role === "volunteer") return <SathiHome />;
  // Stay on /home. Redirecting to /waiting is cancelled by this group's home anchor and leaves a blank screen.
  if (session?.approval !== "approved") return <Waiting />;

  return (
    <Screen>
      <AssignedMatters />
      <Button label={t.common.signOut} onPress={signOut} variant="inverse" className="mt-6" />
    </Screen>
  );
}
