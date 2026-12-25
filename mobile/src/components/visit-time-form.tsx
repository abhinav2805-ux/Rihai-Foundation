import { useCallback, useMemo, useState } from "react";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ListState } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useRemoteList } from "@/hooks/use-remote-list";
import { useT } from "@/i18n";
import { listVisitSlots } from "@/services/visits";

function indiaDay(iso: string) {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

function indiaTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });
}

export function VisitTimeForm({ onPick }: { onPick: (slot: string) => Promise<void> }) {
  const t = useT();
  const load = useCallback(async () => [await listVisitSlots()], []);
  const { items, isLoading, error, reload } = useRemoteList(load);
  const slots = items[0]?.slots ?? [];
  const days = useMemo(() => [...new Set(slots.map(indiaDay))], [slots]);
  const [day, setDay] = useState<string | null>(null);
  const chosenDay = day && days.includes(day) ? day : days[0] ?? null;
  const daySlots = slots.filter((slot) => indiaDay(slot) === chosenDay);

  return (
    <Screen header={<BackHeader />}>
      <AppText size="title">{t.family.visitPickDay}</AppText>
      <ListState isLoading={isLoading} error={error ? t.family.visitSlotsFailed : null} onRetry={reload}>
        {slots.length === 0 ? <AppText size="small">{t.family.visitNoSlots}</AppText> : null}
        <View className="mt-4 flex-row flex-wrap gap-2">
          {days.map((item) => (
            <Pressable
              key={item}
              onPress={() => setDay(item)}
              className={`rounded-lg border px-3 py-2 ${chosenDay === item ? "border-ink bg-ink" : "border-line"}`}
            >
              <AppText size="small" tone={chosenDay === item ? "inverse" : "ink"}>
                {item}
              </AppText>
            </Pressable>
          ))}
        </View>
        <AppText size="title" className="mt-6">
          {t.family.visitPickSlot}
        </AppText>
        <View className="mt-3 gap-2">
          {daySlots.map((slot) => (
            <Button key={slot} label={indiaTime(slot)} onPress={() => void onPick(slot)} />
          ))}
        </View>
      </ListState>
    </Screen>
  );
}
