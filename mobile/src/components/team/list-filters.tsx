import { ReactNode, useState } from "react";
import { Modal, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { TextField } from "@/components/ui/fields";
import { useT } from "@/i18n";

const LAPTOP = 1024;

export function FilterSlot({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  return <View className={width >= LAPTOP ? "min-w-[180px] flex-1" : ""}>{children}</View>;
}

/** Search stays above the list. Other filters sit in a sheet on a phone and in one row on a laptop. */
export function TeamListFilters({
  search,
  onSearch,
  activeCount,
  onClear,
  children,
}: {
  search?: string;
  onSearch?: (value: string) => void;
  activeCount: number;
  onClear: () => void;
  children: ReactNode;
}) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const laptop = width >= LAPTOP;
  const [open, setOpen] = useState(false);

  return (
    <View>
      {onSearch ? <TextField label={t.team.search} value={search ?? ""} onChangeText={onSearch} /> : null}
      {laptop ? (
        <View className="mb-3 flex-row flex-wrap items-end gap-x-3">
          {children}
          {activeCount > 0 ? <TextButton label={t.team.clearAll} onPress={onClear} /> : null}
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => setOpen(true)}
          className="mb-3 min-h-[52px] flex-row items-center justify-between rounded-lg border border-line px-4"
        >
          <AppText weight="medium">{t.team.filtersCount(activeCount)}</AppText>
        </Pressable>
      )}
      <Modal visible={open && !laptop} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View className="flex-1 justify-end bg-black/40">
          <Pressable accessibilityLabel={t.common.cancel} className="flex-1" onPress={() => setOpen(false)} />
          <View className="max-h-[80%] rounded-t-xl bg-white px-5 pt-4" style={{ paddingBottom: insets.bottom + 8 }}>
            <AppText size="heading" className="mb-3">
              {t.team.filters}
            </AppText>
            <ScrollView>{children}</ScrollView>
            <View className="mt-2 flex-row gap-3">
              <View className="flex-1">
                <Button label={t.team.clearAll} variant="inverse" onPress={onClear} />
              </View>
              <View className="flex-1">
                <Button label={t.common.done} onPress={() => setOpen(false)} />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
