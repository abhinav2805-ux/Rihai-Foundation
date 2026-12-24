import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { EmptyState, ListState, PageIntro } from "@/components/ui/display";
import { Screen } from "@/components/ui/screen";
import { useSession } from "@/context/session";
import { useRemoteList } from "@/hooks/use-remote-list";
import { useT } from "@/i18n";
import { listMemberCases } from "@/services/member";

export default function MemberHome() {
  const t = useT();
  const { signOut } = useSession();
  const { items, isLoading, error, reload } = useRemoteList(listMemberCases);

  return (
    <Screen>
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
                  {item.status}
                  {item.allotment === "offered" ? ` · ${t.member.offered}` : ` · ${t.member.accepted}`}
                </AppText>
              </Pressable>
            ))}
          </View>
        )}
      </ListState>
      <Button label={t.common.signOut} onPress={signOut} variant="inverse" className="mt-6" />
    </Screen>
  );
}
