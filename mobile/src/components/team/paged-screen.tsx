import { useFocusEffect } from "expo-router";
import { ReactElement, ReactNode, useCallback, useRef } from "react";
import { FlatList, RefreshControl, View } from "react-native";

import { TeamListFilters } from "@/components/team/list-filters";
import { EmptyState, ListState } from "@/components/ui/display";
import { Screen } from "@/components/ui/screen";
import { errorText, useT } from "@/i18n";

type Paged<T> = {
  items: T[];
  isLoading: boolean;
  refreshing: boolean;
  error: unknown;
  reload: () => void;
  refreshQuiet: () => void;
  loadMore: () => void;
};

/** Shared team list: top control, search, filters, paging, and a quiet reload when the screen is focused. */
export function TeamPagedScreen<T extends { id: string }>({
  title,
  emptyIcon,
  tabbed,
  header,
  top,
  search,
  onSearch,
  activeCount,
  onClear,
  filters,
  list,
  renderItem,
}: {
  title: string;
  emptyIcon: "folder" | "users" | "inbox" | "heart" | "message-circle" | "home";
  tabbed?: boolean;
  header?: ReactNode;
  top?: ReactNode;
  search?: string;
  onSearch?: (value: string) => void;
  activeCount?: number;
  onClear?: () => void;
  /** Left out when `top` already holds every choice. */
  filters?: ReactNode;
  list: Paged<T>;
  renderItem: (item: T) => ReactElement;
}) {
  const t = useT();
  const quiet = useRef(list.refreshQuiet);
  quiet.current = list.refreshQuiet;
  const seen = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!seen.current) {
        seen.current = true;
        return;
      }
      quiet.current();
    }, [])
  );

  return (
    <Screen tabbed={tabbed} header={header} wide list>
      {top ? <View className="mb-4">{top}</View> : null}
      {filters && onClear ? (
        <TeamListFilters search={search} onSearch={onSearch} activeCount={activeCount ?? 0} onClear={onClear}>
          {filters}
        </TeamListFilters>
      ) : null}
      <ListState
        isLoading={list.isLoading && list.items.length === 0}
        error={list.error && list.items.length === 0 ? errorText(t, list.error) : null}
        onRetry={list.reload}
      >
        <FlatList
          data={list.items}
          keyExtractor={(item) => item.id}
          onEndReached={list.loadMore}
          refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.reload} />}
          ListEmptyComponent={<EmptyState icon={emptyIcon} title={title} message={t.team.emptyList} />}
          renderItem={({ item }) => renderItem(item)}
        />
      </ListState>
    </Screen>
  );
}
