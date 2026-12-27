import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";

import { confirmAction } from "@/components/team/confirm";
import { QuestionForm } from "@/components/team/training-question-form";
import { VideoForm } from "@/components/team/training-video-form";
import { AppText } from "@/components/ui/app-text";
import { TextButton } from "@/components/ui/button";
import { ErrorText, ListState, Notice, SectionLabel } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { UnderlineTabs } from "@/components/ui/selection";
import { languageOf } from "@/constants/languages";
import { errorText, useT } from "@/i18n";
import { getTeamTraining, removeTrainingItem, type TeamTraining, type TrainingRole } from "@/services/training";

type Part = "videos" | "questions" | "members";

/** The team adds the daily videos and test questions here, and sees how far each member is. */
export default function TeamTrainingScreen() {
  const t = useT();
  const [role, setRole] = useState<TrainingRole>("volunteer");
  const [part, setPart] = useState<Part>("videos");
  const [data, setData] = useState<TeamTraining | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    setData(null);
    let live = true;
    getTeamTraining(role).then(
      (next) => live && setData(next),
      (cause) => live && setError(cause)
    );
    return () => {
      live = false;
    };
  }, [role]);
  useEffect(load, [load]);

  async function remove(kind: "videos" | "questions", id: string) {
    if (!(await confirmAction(t.team.removeHolder, t.teamTraining.removeAsk, t.team.confirm, t.common.cancel))) return;
    setActionError(null);
    try {
      setData(await removeTrainingItem(kind, id));
    } catch (cause) {
      setActionError(errorText(t, cause));
    }
  }

  const everywhere = new Set(data?.videos.filter((item) => !item.district).map((item) => item.day));
  const missing = data ? Array.from({ length: data.days }, (_, at) => at + 1).filter((day) => !everywhere.has(day)) : [];

  return (
    <Screen header={<BackHeader />} wide>
      <AppText size="title" accessibilityRole="header">
        {t.training.title}
      </AppText>
      <UnderlineTabs
        tabs={[
          { key: "volunteer", label: t.team.roleVolunteer },
          { key: "trainee", label: t.team.roleTrainee },
        ]}
        active={role}
        onChange={setRole}
      />
      <UnderlineTabs
        tabs={[
          { key: "videos", label: t.teamTraining.videos },
          { key: "questions", label: t.teamTraining.questions },
          { key: "members", label: t.teamTraining.members },
        ]}
        active={part}
        onChange={setPart}
      />
      <View className="h-5" />
      <ErrorText message={actionError} />
      <ListState isLoading={!data && !error} error={error ? errorText(t, error) : null} onRetry={load}>
        {data && part === "videos" ? (
          <>
            {missing.length ? <Notice icon="alert-circle" text={t.teamTraining.missingDays(missing.join(", "))} boxed /> : null}
            <SectionLabel>{t.teamTraining.addVideo}</SectionLabel>
            <VideoForm key={role} data={data} firstMissing={missing[0]} onSaved={setData} />
            <SectionLabel>{t.teamTraining.videos}</SectionLabel>
            {data.videos.length === 0 ? <Empty text={t.team.emptyList} /> : null}
            {data.videos.map((item) => (
              <Item
                key={item.id}
                title={`${t.training.day(item.day)}: ${item.title}`}
                subtitle={`${languageOf(item.language).name} · ${item.district ?? t.teamTraining.allDistricts} · ${t.training.minutes(Math.max(1, Math.round(item.durationSeconds / 60)))}`}
                onRemove={() => void remove("videos", item.id)}
              />
            ))}
          </>
        ) : null}
        {data && part === "questions" ? (
          <>
            <Notice icon="info" text={t.teamTraining.questionRule(data.minQuestions)} boxed />
            <SectionLabel>{t.teamTraining.addQuestion}</SectionLabel>
            <QuestionForm key={role} data={data} onSaved={setData} />
            <SectionLabel>{t.teamTraining.questions}</SectionLabel>
            {data.questions.length === 0 ? <Empty text={t.team.emptyList} /> : null}
            {data.questions.map((item) => (
              <Item
                key={item.id}
                title={item.question}
                subtitle={`${t.training.testAfter(item.testNo)} · ${languageOf(item.language).name} · ✓ ${item.options[item.answer]}`}
                onRemove={() => void remove("questions", item.id)}
              />
            ))}
          </>
        ) : null}
        {data && part === "members" ? (
          <>
            {data.members.length === 0 ? <Empty text={t.team.emptyList} /> : null}
            {data.members.map((item) => (
              <Item
                key={item.id}
                title={item.name}
                subtitle={[
                  item.district,
                  item.language ? languageOf(item.language).name : null,
                  t.training.progress(item.daysDone, data.days),
                  t.teamTraining.testsPassed(item.testsPassed, data.tests.length),
                  item.certified ? t.teamTraining.certified : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              />
            ))}
          </>
        ) : null}
      </ListState>
    </Screen>
  );
}

const Empty = ({ text }: { text: string }) => (
  <AppText size="small" tone="muted">
    {text}
  </AppText>
);

function Item({ title, subtitle, onRemove }: { title: string; subtitle: string; onRemove?: () => void }) {
  const t = useT();
  return (
    <View className="flex-row items-center border-b border-line py-3">
      <View className="flex-1 pr-3">
        <AppText size="small" weight="medium">
          {title}
        </AppText>
        <AppText size="caption" tone="muted" className="mt-0.5">
          {subtitle}
        </AppText>
      </View>
      {onRemove ? <TextButton label={t.team.removeHolder} onPress={onRemove} /> : null}
    </View>
  );
}
