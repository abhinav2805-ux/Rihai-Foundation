import { TRAINING, type Course } from "../config/training";

/** Pure training rules, with no database, so they can be tested alone. Days are India dates as YYYY-MM-DD. */

export type DayState = "done" | "open" | "tomorrow" | "no_video" | "locked";
export type TestState = "passed" | "open" | "tomorrow" | "limit" | "locked";

export type Watched = {
  /** Day number to the India date it was finished on. */
  finished: ReadonlyMap<number, string>;
  passed: ReadonlySet<number>;
  /** Failed or passed tries handed in today, by test. */
  triesToday: ReadonlyMap<number, number>;
  hasVideo: (day: number) => boolean;
  today: string;
};

export function courseState(course: Course, w: Watched) {
  const days: { day: number; state: DayState }[] = [];
  const tests: { no: number; state: TestState }[] = [];
  let reached = true; // everything before this point is complete
  for (let day = 1; day <= course.days; day++) {
    const before = w.finished.get(day - 1);
    let state: DayState = "locked";
    if (w.finished.has(day)) state = "done";
    else if (reached) state = before === w.today ? "tomorrow" : w.hasVideo(day) ? "open" : "no_video";
    if (state !== "done") reached = false;
    days.push({ day, state });

    if (!course.tests.includes(day)) continue;
    let test: TestState = "locked";
    if (w.passed.has(day)) test = "passed";
    else if (reached) {
      if (course.testNextDay && w.finished.get(day) === w.today) test = "tomorrow";
      else test = (w.triesToday.get(day) ?? 0) >= TRAINING.attemptsPerDay ? "limit" : "open";
    }
    if (test !== "passed") reached = false;
    tests.push({ no: day, state: test });
  }
  return { days, tests, complete: reached };
}

/**
 * How far into the video the server believes this person is. The place can only move forward as fast as the clock did
 * since the last report, so jumping ahead or sending a made-up time gains nothing.
 */
export function creditedPosition(input: { saved: number; reported: number; secondsSinceBeat: number | null; duration: number }) {
  const { saved, reported, secondsSinceBeat, duration } = input;
  if (secondsSinceBeat === null) return saved;
  const allowed = Math.min(Math.max(secondsSinceBeat, 0), TRAINING.maxBeatSeconds) + TRAINING.beatGraceSeconds;
  return Math.min(duration, saved + Math.min(Math.max(reported - saved, 0), allowed));
}

export const isWatched = (position: number, duration: number) => position >= duration * TRAINING.watchShare;

export const isPass = (score: number, total: number) => total > 0 && (score / total) * 100 >= TRAINING.passPercent;

/** The 11-character id from any usual YouTube address, or null. */
export function youtubeId(text: string): string | null {
  const value = text.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m)\./, "");
  const id =
    host === "youtu.be"
      ? url.pathname.slice(1).split("/")[0]
      : host === "youtube.com" || host === "youtube-nocookie.com"
        ? (url.searchParams.get("v") ?? url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1])
        : null;
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}
