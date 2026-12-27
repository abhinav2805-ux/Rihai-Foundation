import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, View } from "react-native";

import { HtmlFrame, type HtmlFrameHandle } from "@/components/html-frame";
import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { ErrorText, ListState, Notice } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { errorText, useT } from "@/i18n";
import { getTrainingDay, reportWatching, type TrainingVideo } from "@/services/training";
import { videoPage } from "@/utils/video-page";

/** The server credits time only between reports, so they have to be regular. */
const REPORT_MS = 15_000;
/** Near the end the answer matters at once, so the member is not left waiting on a finished video. */
const LAST_REPORT_MS = 4_000;
const NEAR_END = 0.95;
/** The player and the server never agree to the second. Go back only for a real difference. */
const ALLOWED_AHEAD = 20;

export default function TrainingDayScreen() {
  const t = useT();
  const day = Number(useLocalSearchParams<{ day: string }>().day);
  const [video, setVideo] = useState<TrainingVideo | null>(null);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    setError(null);
    getTrainingDay(day).then(setVideo, setError);
  }, [day]);
  useEffect(load, [load]);

  return (
    <Screen header={<BackHeader />}>
      <AppText size="caption" tone="muted">
        {t.training.day(day)}
      </AppText>
      <ListState isLoading={!video && !error} error={error && !video ? errorText(t, error) : null} onRetry={load}>
        {video ? <Player key={video.youtubeId} video={video} /> : null}
      </ListState>
    </Screen>
  );
}

function Player({ video }: { video: TrainingVideo }) {
  const t = useT();
  const frame = useRef<HtmlFrameHandle>(null);
  const [at, setAt] = useState(video.watchedSeconds);
  const [done, setDone] = useState(video.done);
  const [failed, setFailed] = useState(false);
  const [offline, setOffline] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const place = useRef(video.watchedSeconds);
  const finished = useRef(video.done);
  const reported = useRef(0);
  const sending = useRef(false);

  // The page opens where the member stopped. Later moves go through messages.
  const html = useMemo(
    () => ({ attempt, page: videoPage(video.youtubeId, video.done ? 0 : place.current, video.done) }),
    [attempt, video.youtubeId, video.done]
  );

  async function report() {
    if (finished.current || sending.current) return;
    sending.current = true;
    reported.current = Date.now();
    const sent = place.current;
    try {
      const saved = await reportWatching(video.day, sent);
      setOffline(false);
      if (saved.done) {
        finished.current = true;
        setDone(true);
      } else if (sent - saved.watchedSeconds > ALLOWED_AHEAD) {
        // Some time was not counted, for example without internet. That part is watched again.
        place.current = saved.watchedSeconds;
        setAt(saved.watchedSeconds);
        frame.current?.send({ type: "goto", at: saved.watchedSeconds });
      }
    } catch {
      setOffline(true);
    } finally {
      sending.current = false;
    }
  }

  useEffect(() => {
    const watch = AppState.addEventListener("change", (state) => {
      if (state !== "active") frame.current?.send({ type: "pause" });
    });
    return () => watch.remove();
  }, []);

  function hear(message: { type: string } & Record<string, unknown>) {
    if (message.type === "failed") {
      setFailed(true);
      return;
    }
    if (typeof message.at !== "number") return;
    place.current = message.at;
    setAt(message.at);
    if (message.type === "playing" || message.type === "ended") void report();
    else if (message.type === "time") {
      const nearEnd = message.at >= video.durationSeconds * NEAR_END;
      const wait = nearEnd ? LAST_REPORT_MS : REPORT_MS;
      if ((message.playing || nearEnd) && Date.now() - reported.current >= wait) void report();
    }
  }

  const share = done ? 100 : Math.min(99, Math.floor((at / video.durationSeconds) * 100));

  return (
    <View>
      <AppText size="title" accessibilityRole="header" className="mb-4 mt-1">
        {video.title}
      </AppText>
      <View className="overflow-hidden rounded-xl bg-black" style={{ aspectRatio: 16 / 9 }}>
        {failed ? (
          <View className="flex-1 items-center justify-center bg-subtle p-4">
            <AppText size="small" className="text-center">
              {t.training.videoFailed}
            </AppText>
            <TextButton
              label={t.common.tryAgain}
              icon="refresh-cw"
              onPress={() => {
                setFailed(false);
                setAttempt(attempt + 1);
              }}
            />
          </View>
        ) : (
          <HtmlFrame key={html.attempt} ref={frame} html={html.page} onMessage={hear} onFail={() => setFailed(true)} />
        )}
      </View>
      <View className="mt-4 h-2 overflow-hidden rounded-full bg-line">
        <View className="h-2 rounded-full bg-ink" style={{ width: `${share}%` }} />
      </View>
      <AppText size="small" weight="medium" className="my-3">
        {t.training.watched(share)}
      </AppText>
      <ErrorText message={offline && !done ? t.training.notCounting : null} />
      {done ? (
        <>
          <Notice icon="check-circle" text={t.training.dayDone} boxed />
          <Button label={t.training.backToList} className="mt-4" onPress={() => (router.canGoBack() ? router.back() : router.replace("/training"))} />
        </>
      ) : (
        <Notice icon="info" text={t.training.watchRule} />
      )}
      <AppText size="micro" tone="muted" className="mt-8 text-center">
        {t.training.notLawyer}
      </AppText>
    </View>
  );
}
