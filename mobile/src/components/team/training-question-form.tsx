import { useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/display";
import { SelectField, TextField } from "@/components/ui/fields";
import { LANGUAGE_OPTIONS } from "@/constants/languages";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { addTrainingQuestion, type TeamTraining } from "@/services/training";

const EMPTY = ["", "", "", ""];

export function QuestionForm({ data, onSaved }: { data: TeamTraining; onSaved: (next: TeamTraining) => void }) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [testNo, setTestNo] = useState(String(data.tests[0]));
  const [language, setLanguage] = useState("hi");
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(EMPTY);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState<string | null>(null);

  const written = options.map((text, at) => ({ text: text.trim(), at })).filter((item) => item.text);
  const right = written.findIndex((item) => String(item.at) === answer);

  function save() {
    run(async () => {
      setError(null);
      try {
        const next = await addTrainingQuestion({
          role: data.role,
          testNo: Number(testNo),
          language,
          question: question.trim(),
          options: written.map((item) => item.text),
          answer: right,
        });
        setQuestion("");
        setOptions(EMPTY);
        setAnswer("");
        onSaved(next);
      } catch (cause) {
        setError(errorText(t, cause));
      }
    });
  }

  return (
    <View>
      {data.tests.length > 1 ? (
        <SelectField
          label={t.training.test}
          required
          value={testNo}
          placeholder={t.training.test}
          options={data.tests.map((no) => ({ value: String(no), label: t.training.testAfter(no) }))}
          onChange={setTestNo}
        />
      ) : null}
      <SelectField
        label={t.intern.trainingLanguage}
        required
        value={language}
        placeholder={t.intern.trainingLanguage}
        options={LANGUAGE_OPTIONS}
        onChange={setLanguage}
      />
      <TextField voice label={t.teamTraining.question} required multiline maxLength={500} value={question} onChangeText={setQuestion} />
      {options.map((text, at) => (
        <TextField
          key={at}
          label={t.teamTraining.option(at + 1)}
          required={at < 2}
          optional={at >= 2}
          maxLength={200}
          value={text}
          onChangeText={(next) => setOptions(options.map((old, index) => (index === at ? next : old)))}
        />
      ))}
      <SelectField
        label={t.teamTraining.rightAnswer}
        required
        value={right < 0 ? "" : answer}
        placeholder={t.teamTraining.rightAnswer}
        options={written.map((item) => ({ value: String(item.at), label: item.text }))}
        onChange={setAnswer}
      />
      <ErrorText message={error} />
      <Button
        label={t.teamTraining.addQuestion}
        icon="plus"
        loading={busy}
        disabled={!question.trim() || written.length < 2 || right < 0}
        onPress={save}
      />
    </View>
  );
}
