-- Home visit details, live position and code, and Seva Sathi offers. Existing rows stay as they are.
alter table visits add column if not exists house text;
alter table visits add column if not exists landmark text;
alter table visits add column if not exists pin_code text;
alter table visits add column if not exists location_accuracy double precision;
alter table visits add column if not exists code_verified_at timestamptz;

alter table visits drop constraint if exists visits_pin_code_check;
alter table visits add constraint visits_pin_code_check
  check (pin_code is null or pin_code ~ '^[0-9]{6}$');

create unique index if not exists visits_one_open_per_case
  on visits (case_id)
  where status in ('Open', 'Accepted', 'On the way', 'Arrived', 'On hold');

-- Latest position and the door code. No audit trigger: visits already copies every change into audit_log.
create table if not exists visit_live (
  visit_id uuid primary key references visits(id),
  lat double precision,
  lng double precision,
  position_at timestamptz,
  code text,
  code_expires_at timestamptz,
  wrong_tries int not null default 0 check (wrong_tries >= 0)
);
alter table visit_live enable row level security;

create table if not exists visit_requests (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references visits(id),
  account_id uuid not null references accounts(id),
  status text not null default 'asked' check (status in ('asked', 'chosen', 'not_chosen', 'withdrawn')),
  created_at timestamptz not null default now(),
  unique (visit_id, account_id)
);
alter table visit_requests enable row level security;
create index if not exists visit_requests_visit_idx on visit_requests (visit_id);
