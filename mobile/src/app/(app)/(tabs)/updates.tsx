import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { TextButton } from "@/components/ui/button";
import { EmptyState, ErrorText, ListState, PageIntro, SectionLabel } from "@/components/ui/display";
import { Screen } from "@/components/ui/screen";
import { UnderlineTabs } from "@/components/ui/selection";
import { useRemoteList } from "@/hooks/use-remote-list";
import { useT } from "@/i18n";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/services/notifications";
import { colors } from "@/theme/colors";
import type { AppNotification, NotificationType } from "@/types";
import { dayLabel, timeAgo } from "@/utils/format";

type Filter = "all" | "unread";

const ICONS: Record<NotificationType, keyof typeof Feather.glyphMap> = {
  advocate_appointed: "user-check",
  documents_required: "file-text",
  hearing_scheduled: "calendar",
  case_under_review: "clipboard",
  general: "bell",
};

function NotificationRow({ item, onRead }: { item: AppNotification; onRead: () => void }) {
  const t = useT();
  const { caseId } = item;
  const actionable = !!caseId || !item.read;

  async function open() {
    if (caseId) router.push({ pathname: "/case/[id]", params: { id: caseId } });
    if (item.read) return;
    try {
      await markNotificationRead(item.id);
      onRead();
    } catch {
      // It stays unread and can be tapped again.
    }
  }

  return (
    <Pressable
      accessibilityRole={actionable ? "button" : undefined}
      disabled={!actionable}
      onPress={open}
      className={`flex-row border-b border-line px-2 py-4 ${item.read ? "" : "bg-subtle"}`}
    >
      <Feather name={ICONS[item.type] ?? "bell"} size={20} color={colors.ink} />
      <View className="ml-3 flex-1">
        <View className="flex-row items-center">
          <AppText size="small" weight="semibold" className="shrink">
            {item.title}
          </AppText>
          {item.read ? null : (
            <View accessibilityLabel={t.family.unread} className="ml-2 h-1.5 w-1.5 rounded-full bg-ink" />
          )}
        </View>
        <AppText size="small" tone="secondary" className="mt-1">
          {item.message}
        </AppText>
        <AppText size="micro" tone="muted" className="mt-1">
          {timeAgo(item.createdAt, t.family)}
        </AppText>
      </View>
      {caseId ? <Feather name="chevron-right" size={18} color={colors.muted} /> : null}
    </Pressable>
  );
}

/** CL-04 */
export default function Updates() {
  const t = useT();
  const { items, isLoading, error, reload } = useRemoteList(listNotifications);
  const [filter, setFilter] = useState<Filter>("all");
  const [markError, setMarkError] = useState<string | null>(null);

  const unread = items.filter((item) => !item.read).length;
  const visible = items
    .filter((item) => filter === "all" || !item.read)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  const days = new Map<string, AppNotification[]>();
  for (const item of visible) {
    const day = dayLabel(item.createdAt, t.family.today, t.family.yesterday);
    days.set(day, [...(days.get(day) ?? []), item]);
  }

  async function markAllRead() {
    setMarkError(null);
    try {
      await markAllNotificationsRead();
      await reload();
    } catch (cause) {
      setMarkError(cause instanceof Error ? cause.message : t.errors.generic);
    }
  }

  return (
    <Screen tabbed>
      <View className="mt-4">
        <PageIntro title={t.family.updatesTitle} subtitle={t.family.updatesSubtitle} />
      </View>
      {unread > 0 ? (
        <TextButton label={t.family.markAllRead} underline onPress={markAllRead} className="self-end" />
      ) : null}
      <ErrorText message={markError} />

      <UnderlineTabs
        tabs={[
          { key: "all", label: t.family.all },
          { key: "unread", label: unread ? t.family.unreadCount(unread) : t.family.unread },
        ]}
        active={filter}
        onChange={setFilter}
      />

      <View className="mt-2">
        <ListState isLoading={isLoading} error={error} onRetry={reload}>
          {visible.length === 0 ? (
            <View className="mt-4">
              <EmptyState
                icon="bell"
                title={filter === "unread" ? t.family.caughtUp : t.family.noUpdates}
                message={t.family.noUpdatesBody}
              />
            </View>
          ) : (
            [...days].map(([day, entries]) => (
              <View key={day}>
                <SectionLabel>{day}</SectionLabel>
                <View className="border-t border-line">
                  {entries.map((item) => (
                    <NotificationRow key={item.id} item={item} onRead={reload} />
                  ))}
                </View>
              </View>
            ))
          )}
        </ListState>
      </View>
    </Screen>
  );
}
