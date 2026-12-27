import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ErrorText, ListState, Notice, PageIntro } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { RadioDot } from "@/components/ui/selection";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { startTest, submitTest, type TestPaper, type TestResult } from "@/services/training";

const toList = () => (router.canGoBack() ? router.back() : router.replace("/training"));

export default function TrainingTestScreen() {
  const t = useT();
  const no = Number(useLocalSearchParams<{ no: string }>().no);
  const [paper, setPaper] = useState<TestPaper | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<TestResult | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [error, setError] = useState<string | null>(null);
  const { run, busy } = useSubmit();

  const load = useCallback(() => {
    setLoadError(null);
    startTest(no).then(setPaper, setLoadError);
  }, [no]);
  useEffect(load, [load]);

  function send() {
    if (!paper) return;
    run(async () => {
      setError(null);
      try {
        setResult(await submitTest(paper.attemptId, answers));
      } catch (cause) {
        setError(errorText(t, cause));
      }
    });
  }

  if (result) {
    return (
      <Screen header={<BackHeader onBack={toList} />} footer={<Button label={t.training.backToList} onPress={toList} />}>
        <PageIntro
          title={result.passed ? t.training.passedTitle : t.training.failedTitle}
          subtitle={t.training.score(result.score, result.total)}
        />
        <Notice
          icon={result.passed ? "award" : "refresh-cw"}
          text={result.passed ? (result.training.complete ? t.training.passedAll : t.training.passedPart) : t.training.failedBody(result.training.passPercent)}
          boxed
        />
      </Screen>
    );
  }

  const left = paper ? paper.questions.filter((item) => answers[item.id] === undefined).length : 0;

  return (
    <Screen
      header={<BackHeader onBack={toList} />}
      footer={
        paper ? (
          <>
            <ErrorText message={error} />
            <Button label={left ? t.training.questionsLeft(left) : t.training.submitTest} disabled={left > 0} loading={busy} onPress={send} />
          </>
        ) : undefined
      }
    >
      <PageIntro title={t.training.test} subtitle={t.training.testHint} />
      <ListState isLoading={!paper && !loadError} error={loadError && !paper ? errorText(t, loadError) : null} onRetry={load}>
        {paper?.questions.map((item, at) => (
          <View key={item.id} className="mb-6" accessibilityRole="radiogroup">
            <AppText weight="semibold" className="mb-3">
              {at + 1}. {item.question}
            </AppText>
            {item.options.map((option, index) => {
              const chosen = answers[item.id] === index;
              return (
                <Pressable
                  key={index}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: chosen }}
                  onPress={() => setAnswers((old) => ({ ...old, [item.id]: index }))}
                  className={`mb-2 min-h-[52px] flex-row items-center rounded-lg border px-4 py-3 ${chosen ? "border-ink bg-subtle" : "border-line bg-white"}`}
                >
                  <AppText size="small" className="flex-1 pr-3">
                    {option}
                  </AppText>
                  <RadioDot selected={chosen} />
                </Pressable>
              );
            })}
          </View>
        ))}
      </ListState>
    </Screen>
  );
}
