import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, View } from "react-native";

import { TrainingAwards } from "@/components/training/awards";
import { AppText } from "@/components/ui/app-text";
import { ListState, Notice, PageIntro } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { errorText, useT } from "@/i18n";
import { getTraining, type Training, type TrainingDay, type TrainingTest } from "@/services/training";
import { colors } from "@/theme/colors";

export default function TrainingHome() {
  const t = useT();
  const [training, setTraining] = useState<Training | null>(null);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    setError(null);
    getTraining().then(setTraining, setError);
  }, []);
  useFocusEffect(load);

  const done = training?.days.filter((row) => row.state === "done").length ?? 0;

  return (
    <Screen header={<BackHeader />}>
      <PageIntro title={t.training.title} subtitle={t.training.subtitle} />
      <ListState isLoading={!training && !error} error={error && !training ? errorText(t, error) : null} onRetry={load}>
        {training ? (
          <>
            <AppText size="small" weight="medium">
              {t.training.progress(done, training.days.length)}
            </AppText>
            <View className="mb-5 mt-2 h-2 overflow-hidden rounded-full bg-line">
              <View className="h-2 rounded-full bg-ink" style={{ width: `${(done / training.days.length) * 100}%` }} />
            </View>
            {training.complete ? <TrainingAwards training={training} onChanged={load} /> : null}
            <View className="overflow-hidden rounded-xl border border-line">
              {training.days.map((row) => (
                <View key={row.day}>
                  <DayRow row={row} />
                  {training.tests
                    .filter((test) => test.no === row.day)
                    .map((test) => (
                      <TestRow key={test.no} test={test} last={test.no === training.days.length} />
                    ))}
                </View>
              ))}
            </View>
            <View className="mt-5">
              <Notice icon="info" text={t.training.notLawyer} />
            </View>
          </>
        ) : null}
      </ListState>
    </Screen>
  );
}

function Row({
  icon,
  title,
  subtitle,
  strong,
  onPress,
}: {
  icon: keyof typeof Feather.glyphMap;
  title: string;
  subtitle: string;
  strong?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      className={`min-h-[60px] flex-row items-center border-b border-line px-4 py-3 active:bg-subtle ${strong ? "bg-subtle" : ""}`}
    >
      <Feather name={icon} size={20} color={onPress ? colors.ink : colors.muted} />
      <View className="ml-3 flex-1">
        <AppText size="small" weight={strong ? "semibold" : "medium"} tone={onPress ? "default" : "muted"}>
          {title}
        </AppText>
        <AppText size="caption" tone="muted" className="mt-0.5">
          {subtitle}
        </AppText>
      </View>
      {onPress ? <Feather name="chevron-right" size={18} color={colors.muted} /> : null}
    </Pressable>
  );
}

const DAY_ICONS = { done: "check-circle", open: "play-circle", tomorrow: "clock", no_video: "clock", locked: "lock" } as const;

function DayRow({ row }: { row: TrainingDay }) {
  const t = useT();
  const started = row.state === "open" && row.watchedSeconds > 0;
  const minutes = row.durationSeconds ? ` · ${t.training.minutes(Math.max(1, Math.round(row.durationSeconds / 60)))}` : "";
  const state = started ? t.training.continueDay : t.training.dayState[row.state];
  return (
    <Row
      icon={DAY_ICONS[row.state]}
      title={row.title && row.state !== "locked" ? `${t.training.day(row.day)}: ${row.title}` : t.training.day(row.day)}
      subtitle={`${state}${row.state === "open" || row.state === "done" ? minutes : ""}`}
      strong={row.state === "open"}
      onPress={
        row.state === "open" || row.state === "done"
          ? () => router.push({ pathname: "/training/day/[day]", params: { day: String(row.day) } })
          : undefined
      }
    />
  );
}

const TEST_ICONS = { passed: "award", open: "edit-3", tomorrow: "clock", limit: "clock", locked: "lock" } as const;

function TestRow({ test, last }: { test: TrainingTest; last: boolean }) {
  const t = useT();
  const score = test.last ? ` · ${t.training.score(test.last.score, test.last.total)}` : "";
  return (
    <Row
      icon={TEST_ICONS[test.state]}
      title={last ? t.training.finalTest : t.training.testAfter(test.no)}
      subtitle={`${t.training.testState[test.state]}${score}`}
      strong={test.state === "open"}
      onPress={
        test.state === "open" ? () => router.push({ pathname: "/training/test/[no]", params: { no: String(test.no) } }) : undefined
      }
    />
  );
}
