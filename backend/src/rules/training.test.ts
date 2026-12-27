import assert from "node:assert/strict";
import test from "node:test";
import { COURSES } from "../config/training";
import { courseState, creditedPosition, isPass, isWatched, youtubeId, type Watched } from "./training";

const at = (over: Partial<Watched>): Watched => ({
  finished: new Map(),
  passed: new Set(),
  triesToday: new Map(),
  hasVideo: () => true,
  today: "2027-01-10",
  ...over,
});
const upTo = (days: number, last = "2027-01-09") => new Map(Array.from({ length: days }, (_, i) => [i + 1, i + 1 === days ? last : "2027-01-01"]));

test("only the first day is open at the start", () => {
  const { days, tests } = courseState(COURSES.volunteer, at({}));
  assert.equal(days[0]!.state, "open");
  assert.equal(days[1]!.state, "locked");
  assert.equal(tests[0]!.state, "locked");
});

test("one video a day", () => {
  assert.equal(courseState(COURSES.volunteer, at({ finished: upTo(3, "2027-01-10") })).days[3]!.state, "tomorrow");
  assert.equal(courseState(COURSES.volunteer, at({ finished: upTo(3) })).days[3]!.state, "open");
});

test("a day without a video waits and keeps later days closed", () => {
  const { days } = courseState(COURSES.volunteer, at({ hasVideo: (d) => d !== 1 }));
  assert.equal(days[0]!.state, "no_video");
  assert.equal(days[1]!.state, "locked");
});

test("Seva Sathi test comes the day after day 20, and passing it completes the training", () => {
  assert.equal(courseState(COURSES.volunteer, at({ finished: upTo(20, "2027-01-10") })).tests[0]!.state, "tomorrow");
  const open = courseState(COURSES.volunteer, at({ finished: upTo(20) }));
  assert.equal(open.tests[0]!.state, "open");
  assert.equal(open.complete, false);
  assert.equal(courseState(COURSES.volunteer, at({ finished: upTo(20), passed: new Set([20]) })).complete, true);
});

test("an intern cannot go past day 8 without passing its test", () => {
  const failed = courseState(COURSES.trainee, at({ finished: upTo(8) }));
  assert.equal(failed.tests[0]!.state, "open");
  assert.equal(failed.days[8]!.state, "locked");
  assert.equal(courseState(COURSES.trainee, at({ finished: upTo(8), passed: new Set([8]) })).days[8]!.state, "open");
  assert.equal(courseState(COURSES.trainee, at({ finished: upTo(8), triesToday: new Map([[8, 3]]) })).tests[0]!.state, "limit");
});

test("a video cannot be skipped", () => {
  const jump = creditedPosition({ saved: 0, reported: 1500, secondsSinceBeat: 15, duration: 1500 });
  assert.equal(jump, 17);
  assert.equal(creditedPosition({ saved: 0, reported: 1500, secondsSinceBeat: null, duration: 1500 }), 0);
  assert.equal(creditedPosition({ saved: 100, reported: 1500, secondsSinceBeat: 86_400, duration: 1500 }), 162);
  assert.equal(creditedPosition({ saved: 100, reported: 40, secondsSinceBeat: 15, duration: 1500 }), 100);
  assert.equal(isWatched(1424, 1500), false);
  assert.equal(isWatched(1425, 1500), true);
});

test("pass mark", () => {
  assert.equal(isPass(6, 10), true);
  assert.equal(isPass(5, 10), false);
  assert.equal(isPass(0, 0), false);
});

test("YouTube addresses", () => {
  const id = "dQw4w9WgXcQ";
  for (const url of [id, `https://youtu.be/${id}?t=3`, `https://www.youtube.com/watch?v=${id}&list=x`, `https://m.youtube.com/shorts/${id}`])
    assert.equal(youtubeId(url), id);
  assert.equal(youtubeId("https://example.com/watch?v=" + id), null);
  assert.equal(youtubeId("hello"), null);
});
