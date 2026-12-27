import { useState } from "react";
import { View } from "react-native";

import { HtmlFrame } from "@/components/html-frame";
import { LocationFields } from "@/components/location-fields";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/display";
import { SelectField, TextField } from "@/components/ui/fields";
import { LANGUAGE_OPTIONS } from "@/constants/languages";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { addTrainingVideo, type TeamTraining } from "@/services/training";
import { videoPage } from "@/utils/video-page";
import { youtubeId } from "@/utils/youtube";

export function VideoForm({
  data,
  firstMissing,
  onSaved,
}: {
  data: TeamTraining;
  firstMissing?: number;
  onSaved: (next: TeamTraining) => void;
}) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [day, setDay] = useState(String(firstMissing ?? 1));
  const [language, setLanguage] = useState("hi");
  const [title, setTitle] = useState("");
  const [link, setLink] = useState("");
  const [place, setPlace] = useState({ state: "", district: "" });
  // The player tells how long the video is, so nobody has to type it.
  const [found, setFound] = useState<{ id: string; seconds: number } | null>(null);
  const [badVideo, setBadVideo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const id = youtubeId(link);
  const seconds = found && found.id === id ? found.seconds : 0;
  const halfPlace = !!place.state && !place.district;

  function save() {
    run(async () => {
      setError(null);
      try {
        const next = await addTrainingVideo({
          role: data.role,
          day: Number(day),
          language,
          title: title.trim(),
          link: link.trim(),
          durationSeconds: seconds,
          ...(place.district ? place : {}),
        });
        setTitle("");
        setLink("");
        setDay(String(Math.min(data.days, Number(day) + 1)));
        onSaved(next);
      } catch (cause) {
        setError(errorText(t, cause));
      }
    });
  }

  return (
    <View>
      <SelectField
        label={t.teamTraining.dayLabel}
        required
        value={day}
        placeholder={t.teamTraining.dayLabel}
        options={Array.from({ length: data.days }, (_, at) => ({ value: String(at + 1), label: t.training.day(at + 1) }))}
        onChange={setDay}
      />
      <SelectField
        label={t.intern.trainingLanguage}
        required
        value={language}
        placeholder={t.intern.trainingLanguage}
        options={LANGUAGE_OPTIONS}
        onChange={setLanguage}
      />
      <TextField label={t.teamTraining.videoTitle} required maxLength={150} value={title} onChangeText={setTitle} />
      <TextField
        label={t.teamTraining.videoLink}
        required
        value={link}
        onChangeText={setLink}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        error={link.trim() && !id ? t.teamTraining.badLink : undefined}
        helper={seconds ? t.training.minutes(Math.max(1, Math.round(seconds / 60))) : t.teamTraining.linkHint}
      />
      {id ? (
        <View className="mb-5 overflow-hidden rounded-lg bg-black" style={{ aspectRatio: 16 / 9, maxWidth: 480 }}>
          <HtmlFrame
            key={id}
            html={videoPage(id, 0, true)}
            onMessage={(message) => {
              if (typeof message.duration === "number" && message.duration > 0) setFound({ id, seconds: message.duration });
              if (message.type === "failed") setBadVideo(id);
            }}
          />
        </View>
      ) : null}
      {id && badVideo === id ? <ErrorText message={t.teamTraining.videoBlocked} /> : null}
      <AppText size="small" tone="secondary" className="mb-3">
        {t.teamTraining.districtHint}
      </AppText>
      <LocationFields optional state={place.state} district={place.district} onChange={setPlace} />
      <ErrorText message={error} />
      <Button label={t.teamTraining.addVideo} icon="plus" loading={busy} disabled={!title.trim() || !id || !seconds || halfPlace} onPress={save} />
    </View>
  );
}
