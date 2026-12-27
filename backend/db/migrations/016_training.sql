-- Training: daily videos, tests, certificates, the ID card photo, and training languages for the states the foundation works in.
-- Adds tables and columns only; no saved row is changed or deleted.
begin;

alter table volunteer_profiles drop constraint if exists volunteer_profiles_training_language_check;
alter table volunteer_profiles add constraint volunteer_profiles_training_language_check
  check (training_language in ('hi','en','ur','pa','gu','mr','mai','bho','raj','bgc','hne','gbm'));
alter table trainee_profiles drop constraint if exists trainee_profiles_training_language_check;
alter table trainee_profiles add constraint trainee_profiles_training_language_check
  check (training_language in ('hi','en','ur','pa','gu','mr','mai','bho','raj','bgc','hne','gbm'));

-- A video is never edited. Replacing one switches the old row off, so progress keeps pointing at what was watched.
create table if not exists training_videos (
  id uuid primary key default gen_random_uuid(),
  role text not null check (role in ('volunteer','trainee')),
  day_no int not null check (day_no between 1 and 30),
  language text not null check (language in ('hi','en','ur','pa','gu','mr','mai','bho','raj','bgc','hne','gbm')),
  district_id int references districts(id),             -- null: for every district
  title text not null,
  youtube_id text not null check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  duration_seconds int not null check (duration_seconds between 10 and 14400),
  is_active boolean not null default true,
  created_by uuid references accounts(id),
  created_at timestamptz not null default now()
);
create unique index if not exists training_videos_one_active
  on training_videos (role, day_no, language, coalesce(district_id, 0)) where is_active;
alter table training_videos enable row level security;

create table if not exists training_questions (
  id uuid primary key default gen_random_uuid(),
  role text not null check (role in ('volunteer','trainee')),
  test_no int not null check (test_no between 1 and 30), -- the day this test comes after
  language text not null check (language in ('hi','en','ur','pa','gu','mr','mai','bho','raj','bgc','hne','gbm')),
  question text not null,
  options text[] not null check (cardinality(options) between 2 and 6),
  answer int not null check (answer >= 0 and answer < cardinality(options)),
  is_active boolean not null default true,
  created_by uuid references accounts(id),
  created_at timestamptz not null default now()
);
create index if not exists training_questions_test_idx on training_questions (role, test_no, language) where is_active;
alter table training_questions enable row level security;

alter table training_progress add column if not exists video_id uuid references training_videos(id);
alter table training_progress add column if not exists position_seconds double precision not null default 0;
alter table training_progress add column if not exists last_beat_at timestamptz;

create table if not exists training_attempts (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references accounts(id),
  test_no int not null,
  question_ids uuid[] not null,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  score int,
  passed boolean not null default false
);
create index if not exists training_attempts_account_idx on training_attempts (account_id, test_no);
create unique index if not exists training_attempts_one_open on training_attempts (account_id, test_no) where submitted_at is null;
alter table training_attempts enable row level security;

create sequence if not exists training_certificate_serial;
create table if not exists training_certificates (
  account_id uuid primary key references accounts(id),
  certificate_no text not null unique,
  issued_at timestamptz not null default now()
);
alter table training_certificates enable row level security;

-- The face photo printed on the ID card. Kept apart from id_documents so it never counts as an identity paper.
create table if not exists member_photos (
  account_id uuid primary key references accounts(id),
  file_id uuid not null references files(id),
  updated_at timestamptz not null default now()
);
alter table member_photos enable row level security;

commit;
