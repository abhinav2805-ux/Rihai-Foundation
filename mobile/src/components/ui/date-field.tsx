import { Feather } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import {
  DATE_COLUMN_MAX_HEIGHT,
  DATE_COLUMN_MIN_HEIGHT,
  DATE_SHEET_CHROME,
  DATE_SHEET_TOP_GAP,
  DATE_YEARS_AHEAD,
} from "@/constants/dates";
import { useT } from "@/i18n";
import { colors } from "@/theme/colors";
import { formatDayMonthYear } from "@/utils/format";

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function daysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

function todayParts() {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

function isoFromParts(year: number, month: number, day: number) {
  return `${year}-${pad(month)}-${pad(day)}`;
}

function todayIso() {
  const today = todayParts();
  return isoFromParts(today.year, today.month, today.day);
}

function partsFromIso(iso: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  const today = todayParts();
  if (!match) return today;
  const chosen = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  return isoFromParts(chosen.year, chosen.month, chosen.day) < todayIso() ? today : chosen;
}

function ChoiceList({
  label,
  value,
  options,
  height,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  height: number;
  onChange: (value: string) => void;
}) {
  return (
    <View className="flex-1">
      <AppText size="caption" tone="muted" className="mb-2 text-center">
        {label}
      </AppText>
      <ScrollView
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        style={{ height }}
        className="rounded-lg border border-line"
      >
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
  const { height: windowHeight } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const start = partsFromIso(value);
  const [year, setYear] = useState(String(start.year));
  const [month, setMonth] = useState(pad(start.month));
  const [day, setDay] = useState(pad(start.day));

  const today = todayParts();
  const years = useMemo(() => {
    const current = new Date().getFullYear();
    return Array.from({ length: DATE_YEARS_AHEAD + 1 }, (_, index) => String(current + index));
  }, []);
  const months = useMemo(() => {
    const first = Number(year) === today.year ? today.month : 1;
    return Array.from({ length: 12 - first + 1 }, (_, index) => pad(first + index));
  }, [year, today.month, today.year]);
  const days = useMemo(() => {
    const count = daysInMonth(Number(year), Number(month));
    const first = Number(year) === today.year && Number(month) === today.month ? today.day : 1;
    return Array.from({ length: count - first + 1 }, (_, index) => pad(first + index));
  }, [year, month, today.day, today.month, today.year]);

  const sheetMaxHeight = Math.max(windowHeight - DATE_SHEET_TOP_GAP, DATE_COLUMN_MIN_HEIGHT + DATE_SHEET_CHROME);
  const columnHeight = Math.min(
    DATE_COLUMN_MAX_HEIGHT,
    Math.max(DATE_COLUMN_MIN_HEIGHT, sheetMaxHeight - DATE_SHEET_CHROME - insets.bottom)
  );

  function clampDay(nextYear: string, nextMonth: string, nextDay: string) {
    const max = daysInMonth(Number(nextYear), Number(nextMonth));
    let dayNumber = Math.min(Number(nextDay), max);
    if (Number(nextYear) === today.year && Number(nextMonth) === today.month) {
      dayNumber = Math.max(dayNumber, today.day);
    }
    return pad(dayNumber);
  }

  function openPicker() {
    const next = partsFromIso(value);
    setYear(String(next.year));
    setMonth(pad(next.month));
    setDay(pad(next.day));
    setOpen(true);
  }

  function chooseMonth(next: string) {
    setMonth(next);
    setDay(clampDay(year, next, day));
  }

  function chooseYear(next: string) {
    setYear(next);
    const nextMonth = Number(next) === today.year && Number(month) < today.month ? pad(today.month) : month;
    setMonth(nextMonth);
    setDay(clampDay(next, nextMonth, day));
  }

  const chosen = `${year}-${month}-${day}`;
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
          <View
            className="rounded-t-xl bg-white px-4 pt-4"
            style={{ maxHeight: sheetMaxHeight, paddingBottom: insets.bottom + 12 }}
          >
            <AppText size="heading" className="mb-4">
              {label}
            </AppText>
            <View className="mb-4 flex-row gap-2">
              <ChoiceList label={t.date.day} value={day} options={days} height={columnHeight} onChange={setDay} />
              <ChoiceList label={t.date.month} value={month} options={months} height={columnHeight} onChange={chooseMonth} />
              <ChoiceList label={t.date.year} value={year} options={years} height={columnHeight} onChange={chooseYear} />
            </View>
            <Button
              label={t.common.done}
              disabled={chosen < todayIso()}
              onPress={() => {
                onChange(chosen);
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
