-- Why a Seva Sathi said they had arrived while the phone showed them further away.
alter table visits add column if not exists arrival_note text;

-- A Seva Sathi asked for help during a visit. No audit trigger, because it holds a position.
create table if not exists visit_alerts (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references visits(id),
  account_id uuid not null references accounts(id),
  lat double precision,
  lng double precision,
  created_at timestamptz not null default now(),
  handled_at timestamptz,
  handled_by uuid references accounts(id)
);
alter table visit_alerts enable row level security;
create unique index if not exists visit_alerts_one_open on visit_alerts (visit_id) where handled_at is null;
