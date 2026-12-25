import { useCallback, useState } from "react";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { ListRow, ListState, Notice, SectionLabel } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useSession } from "@/context/session";
import { useRemoteList } from "@/hooks/use-remote-list";
import { useT } from "@/i18n";
import { listVisitSlots } from "@/services/visits";
import { visitDayKey, visitDayLabel, visitSlotLabel } from "@/utils/visit-time";

export function VisitTimeForm({ slotGone, onPick }: { slotGone: boolean; onPick: (slot: string) => Promise<void> | void }) {
  const t = useT();
  const { language } = useSession();
  const load = useCallback(async () => [await listVisitSlots()], []);
  const { items, isLoading, error, reload } = useRemoteList(load);
  const slots = items[0]?.slots ?? [];
  const slotHours = items[0]?.rules.slotHours ?? 1;
  // The first slot of each day stands for that day.
  const days = slots.filter((slot, index) => index === 0 || visitDayKey(slot) !== visitDayKey(slots[index - 1]));
  const [day, setDay] = useState<string | null>(null);
  const chosenDay = days.map(visitDayKey).find((key) => key === day) ?? (days[0] ? visitDayKey(days[0]) : null);
  const daySlots = slots.filter((slot) => visitDayKey(slot) === chosenDay);

  return (
    <Screen header={<BackHeader />}>
      <AppText size="title" className="mb-4">
        {t.family.visitPickTime}
      </AppText>
      {slotGone ? <Notice icon="clock" text={t.family.visitSlotGone} boxed /> : null}
      <ListState isLoading={isLoading} error={error ? t.family.visitSlotsFailed : null} onRetry={reload}>
        {slots.length === 0 ? (
          <AppText size="small">{t.family.visitNoSlots}</AppText>
        ) : (
          <>
            <SectionLabel>{t.family.visitPickDay}</SectionLabel>
            <View className="flex-row flex-wrap gap-2">
              {days.map((slot) => {
                const selected = visitDayKey(slot) === chosenDay;
                return (
                  <Pressable
                    key={slot}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setDay(visitDayKey(slot))}
                    className={`min-h-[48px] justify-center rounded-lg border px-4 ${selected ? "border-ink bg-ink" : "border-line"}`}
                  >
                    <AppText size="small" weight="medium" tone={selected ? "inverse" : "ink"}>
                      {visitDayLabel(slot, language)}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
            <SectionLabel>{t.family.visitPickSlot}</SectionLabel>
            <View className="rounded-xl border border-line">
              {daySlots.map((slot, index) => (
                <View key={slot} className={index > 0 ? "border-t border-line" : ""}>
                  <ListRow icon="clock" title={visitSlotLabel(slot, slotHours, language)} onPress={() => void onPick(slot)} />
                </View>
              ))}
            </View>
          </>
        )}
      </ListState>
    </Screen>
  );
}
