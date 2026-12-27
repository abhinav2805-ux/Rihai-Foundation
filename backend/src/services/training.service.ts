import { one, query, transaction, type Db } from "../config/db";
import { COURSES, LANGUAGES, TRAINING, type TrainingRole } from "../config/training";
import { courseState, creditedPosition, isPass, isWatched, youtubeId } from "../rules/training";
import { conflict, forbidden, invalid, notFoundError } from "../utils/errors";
import { resolvePlace } from "./location.service";
import type { Auth } from "./session.service";
import { readFile, removeFiles, saveFileRow, uploadFiles } from "./storage.service";
import { getUser } from "./user.service";

const INDIA_DAY = (column: string) => `to_char(${column} at time zone 'Asia/Kolkata', 'YYYY-MM-DD')`;

function memberOf(auth: Auth): { id: string; role: TrainingRole } {
  if (auth.role !== "volunteer" && auth.role !== "trainee") throw forbidden("Training is for Seva Sathis and interns");
  if (auth.approval === "rejected") throw forbidden("This registration was not approved");
  return { id: auth.accountId!, role: auth.role };
}

type Video = { id: string; day_no: number; title: string; youtube_id: string; duration_seconds: number };

/** One video for each day: the member's district first, then their language, then Hindi, then whatever there is. */
const videosFor = (id: string, role: TrainingRole) =>
  query<Video>(
    `with me as (
       select p.district_id, coalesce(v.training_language, t.training_language, 'hi') as language
       from accounts a join people p on p.id = a.person_id
       left join volunteer_profiles v on v.account_id = a.id left join trainee_profiles t on t.account_id = a.id
       where a.id = $1)
     select distinct on (x.day_no) x.id, x.day_no, x.title, x.youtube_id, x.duration_seconds
     from training_videos x cross join me
     where x.role = $2 and x.is_active and (x.district_id is null or x.district_id = me.district_id)
     order by x.day_no, (x.language = me.language) desc, (x.language = 'hi') desc, (x.district_id is not null) desc, x.created_at desc`,
    [id, role]
  );

async function load(auth: Auth) {
  const member = memberOf(auth);
  const course = COURSES[member.role];
  const [videos, progress, attempts, now] = await Promise.all([
    videosFor(member.id, member.role),
    query<{ day_no: number; position_seconds: number; finished: string | null; video_id: string | null }>(
      `select day_no, position_seconds, video_id, ${INDIA_DAY("watched_at")} as finished from training_progress where account_id = $1`,
      [member.id]
    ),
    query<{ test_no: number; passed: boolean; score: number; total: number; day: string }>(
      `select test_no, passed, score, cardinality(question_ids) as total, ${INDIA_DAY("submitted_at")} as day
       from training_attempts where account_id = $1 and submitted_at is not null order by submitted_at`,
      [member.id]
    ),
    one<{ today: string }>(`select ${INDIA_DAY("now()")} as today`),
  ]);
  const byDay = new Map(videos.map((video) => [video.day_no, video]));
  const triesToday = new Map<number, number>();
  for (const row of attempts) if (row.day === now!.today) triesToday.set(row.test_no, (triesToday.get(row.test_no) ?? 0) + 1);
  const state = courseState(course, {
    finished: new Map(progress.filter((row) => row.finished).map((row) => [row.day_no, row.finished!])),
    passed: new Set(attempts.filter((row) => row.passed).map((row) => row.test_no)),
    triesToday,
    hasVideo: (day) => byDay.has(day),
    today: now!.today,
  });
  return { member, course, byDay, progress: new Map(progress.map((row) => [row.day_no, row])), attempts, state };
}

/** Certificate for both roles and the ID card for a Seva Sathi. Given once, when the training is complete and the person is approved. */
async function giveAwards(auth: Auth, role: TrainingRole) {
  await transaction(auth.accountId, async (db) => {
    const person = await db.query<{ approval: string }>("select approval from accounts where id = $1 and deleted_at is null for update", [auth.accountId]);
    if (person.rows[0]?.approval !== "approved") return;
    await db.query(
      `insert into training_certificates (account_id, certificate_no)
       select $1, $2 || lpad(nextval('training_certificate_serial')::text, 5, '0')
       where not exists (select 1 from training_certificates where account_id = $1)`,
      [auth.accountId, role === "volunteer" ? "RF/CERT/VOL/" : "RF/CERT/INT/"]
    );
    if (role !== "volunteer") return;
    await db.query(
      `insert into id_cards (account_id, card_no)
       select $1, 'RF/VOL/' || lpad(n::text, greatest(4, length(n::text)), '0') from (select nextval('id_card_serial') as n
         where not exists (select 1 from id_cards where account_id = $1 and revoked_at is null)) s`,
      [auth.accountId]
    );
  });
}

export async function getTraining(auth: Auth) {
  const { member, byDay, progress, attempts, state } = await load(auth);
  if (state.complete) await giveAwards(auth, member.role);
  const [user, certificate, photo] = await Promise.all([
    getUser(member.id),
    one<{ no: string; issued: string }>(
      `select certificate_no as no, to_char(issued_at at time zone 'Asia/Kolkata', 'DD-MM-YYYY') as issued from training_certificates where account_id = $1`,
      [member.id]
    ),
    one("select 1 from member_photos where account_id = $1", [member.id]),
  ]);
  return {
    role: member.role,
    approved: user!.approved,
    name: user!.name,
    district: user!.district,
    state: user!.state,
    days: state.days.map(({ day, state: now }) => ({
      day,
      state: now,
      title: byDay.get(day)?.title ?? null,
      durationSeconds: byDay.get(day)?.duration_seconds ?? null,
      watchedSeconds: Math.floor(progress.get(day)?.position_seconds ?? 0),
    })),
    tests: state.tests.map(({ no, state: now }) => {
      const last = attempts.filter((row) => row.test_no === no).at(-1);
      return { no, state: now, last: last ? { score: last.score, total: last.total, passed: last.passed } : null };
    }),
    passPercent: TRAINING.passPercent,
    complete: state.complete,
    certificate: user!.approved ? certificate : null,
    card: user!.card,
    hasPhoto: !!photo,
  };
}

export async function getDay(auth: Auth, day: number) {
  const { byDay, progress, state } = await load(auth);
  const now = state.days.find((row) => row.day === day);
  const saved = progress.get(day);
  // A finished day keeps the video that was watched, even after the team replaced it.
  const video =
    now?.state === "done" && saved?.video_id
      ? await one<Video>("select id, day_no, title, youtube_id, duration_seconds from training_videos where id = $1", [saved.video_id])
      : byDay.get(day);
  if (!now || !video || (now.state !== "open" && now.state !== "done")) throw conflict("training_locked", "This day is not open yet");
  // A replaced video starts from the beginning.
  const same = saved?.video_id === video.id;
  return {
    day,
    done: now.state === "done",
    title: video.title,
    youtubeId: video.youtube_id,
    durationSeconds: video.duration_seconds,
    watchedSeconds: same ? Math.floor(saved!.position_seconds) : 0,
  };
}

/** The app reports its place in the video. The answer is the place the server accepts; the app goes back to it if needed. */
export async function reportWatching(auth: Auth, day: number, reported: number) {
  const { member, byDay, state } = await load(auth);
  const now = state.days.find((row) => row.day === day);
  const video = byDay.get(day);
  if (now?.state === "done") return { watchedSeconds: reported, done: true };
  if (!video || now?.state !== "open") throw conflict("training_locked", "This day is not open yet");
  return transaction(member.id, async (db) => {
    await db.query("insert into training_progress (account_id, day_no, video_id) values ($1, $2, $3) on conflict do nothing", [member.id, day, video.id]);
    const { rows } = await db.query<{ position_seconds: number; video_id: string | null; since: number | null }>(
      `select position_seconds, video_id, extract(epoch from now() - last_beat_at)::float8 as since
       from training_progress where account_id = $1 and day_no = $2 for update`,
      [member.id, day]
    );
    const row = rows[0]!;
    const same = row.video_id === video.id;
    const place = creditedPosition({
      saved: same ? row.position_seconds : 0,
      reported,
      secondsSinceBeat: same ? row.since : null,
      duration: video.duration_seconds,
    });
    const done = isWatched(place, video.duration_seconds);
    await db.query(
      `update training_progress set position_seconds = $3, video_id = $4, last_beat_at = now(),
         watched_at = case when $5 then coalesce(watched_at, now()) else watched_at end
       where account_id = $1 and day_no = $2`,
      [member.id, day, place, video.id, done]
    );
    return { watchedSeconds: Math.floor(place), done };
  });
}

type Question = { id: string; question: string; options: string[] };

async function pickQuestions(db: Db, member: { id: string; role: TrainingRole }, no: number) {
  const { rows } = await db.query<{ language: string }>(
    `select q.language from training_questions q,
       (select coalesce(v.training_language, t.training_language, 'hi') as language from accounts a
        left join volunteer_profiles v on v.account_id = a.id left join trainee_profiles t on t.account_id = a.id where a.id = $1) me
     where q.role = $2 and q.test_no = $3 and q.is_active
     group by q.language, me.language having count(*) >= $4
     order by (q.language = me.language) desc, (q.language = 'hi') desc, q.language limit 1`,
    [member.id, member.role, no, TRAINING.minQuestions]
  );
  if (!rows[0]) throw conflict("test_not_ready", "The questions for this test are not ready yet");
  const picked = await db.query<{ id: string }>(
    `select id from training_questions where role = $1 and test_no = $2 and language = $3 and is_active order by random() limit $4`,
    [member.role, no, rows[0].language, TRAINING.questionsPerTest]
  );
  return picked.rows.map((row) => row.id);
}

export async function startTest(auth: Auth, no: number) {
  const { member, state } = await load(auth);
  const now = state.tests.find((row) => row.no === no)?.state;
  if (now === "limit") throw conflict("test_limit", "No more tries today. Try again tomorrow");
  if (now !== "open") throw conflict("training_locked", "This test is not open yet");
  return transaction(member.id, async (db) => {
    await db.query("select 1 from accounts where id = $1 for update", [member.id]);
    // Leaving a test and coming back shows the same questions.
    let attempt = (
      await db.query<{ id: string; question_ids: string[] }>(
        "select id, question_ids from training_attempts where account_id = $1 and test_no = $2 and submitted_at is null",
        [member.id, no]
      )
    ).rows[0];
    attempt ??= (
      await db.query<{ id: string; question_ids: string[] }>(
        "insert into training_attempts (account_id, test_no, question_ids) values ($1, $2, $3) returning id, question_ids",
        [member.id, no, await pickQuestions(db, member, no)]
      )
    ).rows[0]!;
    const { rows } = await db.query<Question>("select id, question, options from training_questions where id = any($1::uuid[])", [attempt.question_ids]);
    const order = new Map(attempt.question_ids.map((id, at) => [id, at]));
    // The right answers never leave the server.
    return { attemptId: attempt.id, no, questions: rows.sort((a, b) => order.get(a.id)! - order.get(b.id)!) };
  });
}

export async function submitTest(auth: Auth, attemptId: string, answers: Record<string, number>) {
  const { member, state } = await load(auth);
  const result = await transaction(member.id, async (db) => {
    const { rows } = await db.query<{ test_no: number; question_ids: string[]; submitted_at: Date | null }>(
      "select test_no, question_ids, submitted_at from training_attempts where id = $1 and account_id = $2 for update",
      [attemptId, member.id]
    );
    const attempt = rows[0];
    if (!attempt) throw notFoundError("Test not found");
    if (attempt.submitted_at) throw conflict("bad_state", "This test was already handed in");
    if (state.tests.find((row) => row.no === attempt.test_no)?.state !== "open") throw conflict("training_locked", "This test is not open");
    if (attempt.question_ids.some((id) => answers[id] === undefined)) throw invalid("Answer every question", "answers_missing");
    const key = await db.query<{ id: string; answer: number }>("select id, answer from training_questions where id = any($1::uuid[])", [attempt.question_ids]);
    const total = attempt.question_ids.length;
    const score = key.rows.filter((row) => answers[row.id] === row.answer).length;
    const passed = isPass(score, total);
    await db.query("update training_attempts set submitted_at = now(), score = $2, passed = $3 where id = $1", [attemptId, score, passed]);
    return { score, total, passed };
  });
  return { ...result, training: await getTraining(auth) };
}

// ---------- The photo on the ID card ----------

export async function savePhoto(auth: Auth, file: Express.Multer.File | undefined) {
  const member = memberOf(auth);
  if (!file) throw invalid("Add a photo", "req");
  const stored = await uploadFiles([file], "member-photos", `Photo - ${member.role} - ${auth.phone}`);
  if (!["image/jpeg", "image/png", "image/webp"].includes(stored[0]!.mime)) {
    await removeFiles(stored);
    throw invalid("Use a JPG or PNG photo", "bad_file");
  }
  try {
    await transaction(member.id, async (db) => {
      const fileId = await saveFileRow(db, stored[0]!, member.id);
      await db.query(
        `insert into member_photos (account_id, file_id) values ($1, $2)
         on conflict (account_id) do update set file_id = excluded.file_id, updated_at = now()`,
        [member.id, fileId]
      );
    });
  } catch (error) {
    await removeFiles(stored);
    throw error;
  }
  return { saved: true };
}

/** As a data address, because the card is drawn inside a page that has no session. */
export async function getPhoto(auth: Auth) {
  const member = memberOf(auth);
  const file = await one<{ storage: string; storage_key: string; mime_type: string }>(
    "select f.storage, f.storage_key, f.mime_type from member_photos m join files f on f.id = m.file_id where m.account_id = $1",
    [member.id]
  );
  if (!file) return { photo: null };
  return { photo: `data:${file.mime_type};base64,${(await readFile(file.storage, file.storage_key)).toString("base64")}` };
}

// ---------- Team ----------

export async function teamTraining(role: TrainingRole) {
  const [videos, questions, members] = await Promise.all([
    query(
      `select v.id, v.day_no as day, v.language, d.name as district, v.title, v.youtube_id as "youtubeId", v.duration_seconds as "durationSeconds"
       from training_videos v left join districts d on d.id = v.district_id
       where v.role = $1 and v.is_active order by v.day_no, v.language, d.name nulls first`,
      [role]
    ),
    query(
      `select id, test_no as "testNo", language, question, options, answer from training_questions
       where role = $1 and is_active order by test_no, language, created_at`,
      [role]
    ),
    query(
      `select a.id, p.full_name as name, coalesce(d.name, p.district_other) as district,
              coalesce(v.training_language, t.training_language) as language,
              (select count(*) from training_progress g where g.account_id = a.id and g.watched_at is not null) as "daysDone",
              (select count(distinct test_no) from training_attempts x where x.account_id = a.id and x.passed) as "testsPassed",
              exists (select 1 from training_certificates c where c.account_id = a.id) as certified
       from accounts a join people p on p.id = a.person_id left join districts d on d.id = p.district_id
       left join volunteer_profiles v on v.account_id = a.id left join trainee_profiles t on t.account_id = a.id
       where a.role = $1 and a.deleted_at is null and p.deleted_at is null and a.approval in ('pending','approved')
       order by "daysDone" desc, p.full_name limit 200`,
      [role]
    ),
  ]);
  const { days, tests } = COURSES[role];
  return { role, days, tests, minQuestions: TRAINING.minQuestions, languages: LANGUAGES, videos, questions, members };
}

export async function addVideo(
  staffId: string,
  input: { role: TrainingRole; day: number; language: string; title: string; link: string; durationSeconds: number; state?: string; district?: string }
) {
  if (input.day > COURSES[input.role].days) throw invalid("This training does not have that many days");
  const id = youtubeId(input.link);
  if (!id) throw invalid("Paste a YouTube video link", "video_link");
  let districtId: number | null = null;
  if (input.state && input.district) {
    districtId = (await resolvePlace(input.state, input.district)).districtId;
    if (!districtId) throw invalid("Choose a district from the list");
  }
  await transaction(staffId, async (db) => {
    await db.query(
      `update training_videos set is_active = false
       where role = $1 and day_no = $2 and language = $3 and coalesce(district_id, 0) = coalesce($4::int, 0) and is_active`,
      [input.role, input.day, input.language, districtId]
    );
    await db.query(
      `insert into training_videos (role, day_no, language, district_id, title, youtube_id, duration_seconds, created_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [input.role, input.day, input.language, districtId, input.title, id, Math.round(input.durationSeconds), staffId]
    );
  });
  return teamTraining(input.role);
}

export async function addQuestion(
  staffId: string,
  input: { role: TrainingRole; testNo: number; language: string; question: string; options: string[]; answer: number }
) {
  if (!COURSES[input.role].tests.includes(input.testNo)) throw invalid("This training has no such test");
  if (input.answer >= input.options.length) throw invalid("Mark the right answer");
  await transaction(staffId, (db) =>
    db.query(
      "insert into training_questions (role, test_no, language, question, options, answer, created_by) values ($1, $2, $3, $4, $5, $6, $7)",
      [input.role, input.testNo, input.language, input.question, input.options, input.answer, staffId]
    )
  );
  return teamTraining(input.role);
}

/** Switched off, not deleted, so past progress and tests stay correct. */
export async function removeItem(staffId: string, kind: "videos" | "questions", id: string) {
  const table = kind === "videos" ? "training_videos" : "training_questions";
  const { rows } = await transaction(staffId, (db) =>
    db.query<{ role: TrainingRole }>(`update ${table} set is_active = false where id = $1 and is_active returning role`, [id])
  );
  if (!rows[0]) throw notFoundError("Not found");
  return teamTraining(rows[0].role);
}

/** Opened from the QR code of a card or certificate. */
export const verifyCertificate = (no: string) =>
  one<{ name: string; district: string | null; state: string | null; valid: boolean; issued: string; role: TrainingRole }>(
    `select p.full_name as name, d.name as district, s.name as state, a.role,
            (a.approval = 'approved' and a.deleted_at is null) as valid,
            to_char(c.issued_at at time zone 'Asia/Kolkata', 'DD-MM-YYYY') as issued
     from training_certificates c join accounts a on a.id = c.account_id join people p on p.id = a.person_id
     left join districts d on d.id = p.district_id left join states s on s.code = d.state_code
     where upper(c.certificate_no) = upper($1)`,
    [no]
  );
