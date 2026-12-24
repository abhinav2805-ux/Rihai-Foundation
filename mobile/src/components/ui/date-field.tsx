import { Feather } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { DATE_YEARS_AHEAD, DATE_YEARS_BACK } from "@/constants/dates";
import { useT } from "@/i18n";
import { colors } from "@/theme/colors";
import { formatDayMonthYear } from "@/utils/format";

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function daysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

function partsFromIso(iso: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  const now = new Date();
  if (!match) return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

function ChoiceList({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <View className="flex-1">
      <AppText size="caption" tone="muted" className="mb-2 text-center">
        {label}
      </AppText>
      <ScrollView className="max-h-48 rounded-lg border border-line">
        {options.map((option) => (
          <Pressable
            key={option}
            accessibilityRole="button"
            onPress={() => onChange(option)}
            className={`min-h-[44px] items-center justify-center ${option === value ? "bg-subtle" : ""}`}
          >
            <AppText weight={option === value ? "semibold" : "regular"}>{option}</AppText>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

/** Picks a calendar day and shows it as DD-MM-YYYY. The value kept for the API is YYYY-MM-DD. */
export function DateField({
  label,
  optional,
  value,
  onChange,
}: {
  label: string;
  optional?: boolean;
  value: string;
  onChange: (iso: string) => void;
}) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const start = partsFromIso(value);
  const [year, setYear] = useState(String(start.year));
  const [month, setMonth] = useState(pad(start.month));
  const [day, setDay] = useState(pad(start.day));

  const years = useMemo(() => {
    const current = new Date().getFullYear();
    return Array.from({ length: DATE_YEARS_BACK + DATE_YEARS_AHEAD + 1 }, (_, index) =>
      String(current - DATE_YEARS_BACK + index)
    );
  }, []);
  const months = useMemo(() => Array.from({ length: 12 }, (_, index) => pad(index + 1)), []);
  const days = useMemo(() => {
    const count = daysInMonth(Number(year), Number(month));
    return Array.from({ length: count }, (_, index) => pad(index + 1));
  }, [year, month]);

  function openPicker() {
    const next = partsFromIso(value);
    setYear(String(next.year));
    setMonth(pad(next.month));
    setDay(pad(Math.min(next.day, daysInMonth(next.year, next.month))));
    setOpen(true);
  }

  function chooseMonth(next: string) {
    setMonth(next);
    const max = daysInMonth(Number(year), Number(next));
    if (Number(day) > max) setDay(pad(max));
  }

  function chooseYear(next: string) {
    setYear(next);
    const max = daysInMonth(Number(next), Number(month));
    if (Number(day) > max) setDay(pad(max));
  }

  const shown = formatDayMonthYear(value);

  return (
    <View className="mb-5">
      <View className="mb-2 flex-row justify-between">
        <AppText size="small" weight="medium">
          {label}
        </AppText>
        {optional ? (
          <AppText size="caption" tone="muted">
            {t.family.optional}
          </AppText>
        ) : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={openPicker}
        className="min-h-[52px] flex-row items-center justify-between rounded-lg border border-line bg-white px-4"
      >
        <AppText tone={shown ? "default" : "muted"}>{shown || t.date.placeholder}</AppText>
        <Feather name="calendar" size={20} color={colors.ink} />
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View className="flex-1 justify-end bg-black/40">
          <Pressable accessibilityLabel={t.common.cancel} className="flex-1" onPress={() => setOpen(false)} />
          <View className="rounded-t-xl bg-white px-4 pt-4" style={{ paddingBottom: insets.bottom + 12 }}>
            <AppText size="heading" className="mb-4">
              {label}
            </AppText>
            <View className="mb-4 flex-row gap-2">
              <ChoiceList label={t.date.day} value={day} options={days} onChange={setDay} />
              <ChoiceList label={t.date.month} value={month} options={months} onChange={chooseMonth} />
              <ChoiceList label={t.date.year} value={year} options={years} onChange={chooseYear} />
            </View>
            <Button
              label={t.common.done}
              onPress={() => {
                onChange(`${year}-${month}-${day}`);
                setOpen(false);
              }}
            />
            {optional && value ? (
              <TextButton
                label={t.common.clear}
                onPress={() => {
                  onChange("");
                  setOpen(false);
                }}
                className="mt-2"
              />
            ) : null}
            <TextButton label={t.common.cancel} tone="muted" onPress={() => setOpen(false)} className="mt-1" />
          </View>
        </View>
      </Modal>
    </View>
  );
}
