import { useEffect, useState, type ReactElement } from "react";
import { FlatList, RefreshControl } from "react-native";

import { EmptyState, ListState } from "@/components/ui/display";
import { TextField } from "@/components/ui/fields";
import { Screen } from "@/components/ui/screen";
import { usePagedList } from "@/hooks/use-paged-list";
import { errorText, useT } from "@/i18n";

/** Shared team list: search, paging, loading, error and empty. */
export function TeamPagedScreen<T extends { id: string }>({
  title,
  load,
  renderItem,
}: {
  title: string;
  load: (page: number, limit: number, q: string) => Promise<T[]>;
  renderItem: (item: T) => ReactElement;
}) {
  const t = useT();
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);
  const list = usePagedList((page, limit) => load(page, limit, q), q);

  return (
    <Screen tabbed wide list>
      <TextField label={t.team.search} value={search} onChangeText={setSearch} />
      <ListState
        isLoading={list.isLoading && list.items.length === 0}
        error={list.error ? errorText(t, list.error) : null}
        onRetry={list.reload}
      >
        <FlatList
          data={list.items}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => renderItem(item)}
          onEndReached={list.loadMore}
          refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.reload} />}
          ListEmptyComponent={<EmptyState icon="inbox" title={title} message={t.team.emptyList} />}
        />
      </ListState>
    </Screen>
  );
}
