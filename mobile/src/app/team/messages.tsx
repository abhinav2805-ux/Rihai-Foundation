import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, FlatList, Linking, Platform, RefreshControl, View } from "react-native";

import { confirmAction } from "@/components/team/confirm";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { EmptyState, ListState, Notice } from "@/components/ui/display";
import { SelectField } from "@/components/ui/fields";
import { BackHeader, Screen } from "@/components/ui/screen";
import { usePagedList } from "@/hooks/use-paged-list";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { listTeamOutbox, markTeamMessageFailed, markTeamMessageSent } from "@/services/team";
import type { TeamOutboxRow } from "@/types/team";

const STATUSES = ["queued", "sent", "failed"] as const;

export default function TeamMessages() {
  const t = useT();
  const params = useLocalSearchParams<{ status?: string }>();
  const start = STATUSES.includes(params.status as (typeof STATUSES)[number]) ? (params.status as (typeof STATUSES)[number]) : "queued";
  const [status, setStatus] = useState<(typeof STATUSES)[number]>(start);
  useEffect(() => {
    if (STATUSES.includes(params.status as (typeof STATUSES)[number])) setStatus(params.status as (typeof STATUSES)[number]);
  }, [params.status]);
  const load = useCallback((page: number, limit: number) => listTeamOutbox({ page, limit, status }), [status]);
  const list = usePagedList(load, status);
  const waiting = useRef<string | null>(null);
  const asked = useRef(false);

  const reload = list.reload;
  useEffect(() => {
    function askIfBack() {
      if (!waiting.current || asked.current) return;
      const id = waiting.current;
      asked.current = true;
      confirmAction(t.team.openWhatsapp, t.team.wasSent, t.team.confirm, t.common.cancel).then(async (yes) => {
        waiting.current = null;
        asked.current = false;
        if (!yes) return;
        try {
          await markTeamMessageSent(id);
          reload();
        } catch {
          reload();
        }
      });
    }
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "active") askIfBack();
    });
    const onVisible = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") askIfBack();
    };
    if (Platform.OS === "web" && typeof window !== "undefined") {
      window.addEventListener("focus", askIfBack);
      document.addEventListener("visibilitychange", onVisible);
    }
    return () => {
      sub.remove();
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.removeEventListener("focus", askIfBack);
        document.removeEventListener("visibilitychange", onVisible);
      }
    };
  }, [reload, t]);

  return (
    <Screen header={<BackHeader />} wide list>
      <Notice icon="message-circle" text={t.team.foundationWhatsapp} boxed />
      <SelectField
        label={t.team.filterStatus}
        value={status}
        placeholder={t.team.filterStatus}
        options={STATUSES.map((value) => ({ value, label: t.team.messageStatus[value] }))}
        onChange={(value) => setStatus(value as (typeof STATUSES)[number])}
      />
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
          ListEmptyComponent={<EmptyState icon="message-circle" title={t.team.messages} message={t.team.emptyList} />}
          renderItem={({ item }) => (
            <MessageCard
              item={item}
              onOpen={() => {
                waiting.current = item.id;
                asked.current = false;
              }}
              onSaved={list.reload}
            />
          )}
        />
      </ListState>
    </Screen>
  );
}

function MessageCard({ item, onOpen, onSaved }: { item: TeamOutboxRow; onOpen: () => void; onSaved: () => void }) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [error, setError] = useState<string | null>(null);

  return (
    <View className="mb-3 rounded-xl border border-line p-4">
      <AppText weight="semibold">{item.name || t.team.messages}</AppText>
      <AppText size="small" className="mt-2">
        {item.message}
      </AppText>
      {error ? (
        <AppText size="small" tone="danger">
          {error}
        </AppText>
      ) : null}
      {item.status === "queued" ? (
        <View className="mt-2 gap-2">
          <Button
            label={t.team.openWhatsapp}
            disabled={!item.whatsappLink}
            onPress={() => {
              if (!item.whatsappLink) return;
              onOpen();
              Linking.openURL(item.whatsappLink);
            }}
          />
          <Button
            label={t.team.markNotSent}
            variant="inverse"
            loading={busy}
            onPress={() =>
              run(async () => {
                if (!(await confirmAction(t.team.markNotSent, t.team.confirmNotSent, t.team.confirm, t.common.cancel))) return;
                try {
                  await markTeamMessageFailed(item.id);
                  onSaved();
                } catch (cause) {
                  setError(errorText(t, cause));
                }
              })
            }
          />
        </View>
      ) : null}
    </View>
  );
}
