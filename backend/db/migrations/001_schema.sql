-- ============================================================
-- Rihai Foundation app: database schema (PostgreSQL 15+ / Supabase)
-- Run order: 01_schema.sql, then 02_seed_geography.sql
-- Every old Google Sheet column has a place here (see the design doc).
-- ============================================================
begin;

-- ---------- 1. Places ----------
create table states (
  code text primary key check (code ~ '^[A-Z]{2}$'),
  name text not null unique,
  is_active boolean not null default false            -- the foundation works here now
);
create table districts (
  id int generated always as identity primary key,
  state_code text not null references states(code),
  code text not null check (code ~ '^[A-Z]{3}$'),     -- used in the case ID, unique inside a state
  name text not null,
  needs_advocates boolean not null default true,
  needs_volunteers boolean not null default true,
  unique (state_code, code),
  unique (state_code, name)
);
create table police_stations (
  id int generated always as identity primary key,
  district_id int not null references districts(id),
  name text not null,
  unique (district_id, name)
);

-- ---------- 2. People, logins, sessions ----------
-- One human = one row, found by mobile number.
create table people (
  id uuid primary key default gen_random_uuid(),
  phone text not null unique check (phone ~ '^[6-9][0-9]{9}$'),
  whatsapp text check (whatsapp ~ '^[6-9][0-9]{9}$'),
  full_name text not null,
  email text,
  gender text check (gender in ('female','male','other')),
  language text not null default 'en-hi',
  district_id int references districts(id),
  district_other text,                                -- typed by hand when not in the list
  do_not_contact boolean not null default false,      -- never message this number
  do_not_contact_reason text,
  is_test boolean not null default false,             -- left out of all counts
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
-- One login per person per role: the three member kinds stay separate.
create table accounts (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references people(id),
  role text not null check (role in ('client','advocate','volunteer','trainee','staff')),
  user_code text not null unique,                     -- old UserId, e.g. A2B55097E
  pin_hash text,
  pin_salt text,
  pin_algo text not null default 'argon2id' check (pin_algo in ('argon2id','sha256_legacy')),
  failed_attempts int not null default 0,
  locked_until timestamptz,
  phone_verified_at timestamptz,
  staff_level text check (staff_level in ('owner','case_manager','content')),
  approval text not null default 'pending' check (approval in ('not_needed','pending','approved','rejected','suspended')),
  approved_by uuid references accounts(id),
  approved_at timestamptz,
  team_note text,
  source text,                                        -- instagram, whatsapp, direct ...
  referred_by uuid references accounts(id),           -- who brought this member in
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (person_id, role),
  check ((role = 'staff') = (staff_level is not null)),
  check (referred_by <> id)
);
create index on accounts (role, approval) where deleted_at is null;
create index on accounts (referred_by);

create table sessions (
  token_hash text primary key,                        -- hash of the token, never the token
  account_id uuid not null references accounts(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '90 days'
);
create index on sessions (account_id);
create table otp_requests (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  purpose text not null check (purpose in ('register','reset_pin')),
  provider_session text,
  attempts int not null default 0,
  created_at timestamptz not null default now(),
  used_at timestamptz
);
create index on otp_requests (phone, created_at desc);

-- ---------- 3. Files, identity papers, consent ----------
create table files (
  id uuid primary key default gen_random_uuid(),
  storage text not null check (storage in ('drive','neon')),
  storage_key text not null,                          -- Drive file ID or bucket path, never a public link
  file_name text not null,
  mime_type text,
  size_bytes bigint,
  uploaded_by uuid references accounts(id),
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (storage, storage_key)
);
create table id_documents (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references accounts(id),
  kind text not null check (kind in ('bar_council_id','aadhaar','driving_licence','photo_id','photo','resume')),
  file_id uuid references files(id),
  received_note text,                                 -- e.g. "came on WhatsApp", when there is no file yet
  number_last4 text check (number_last4 ~ '^[0-9A-Z]{4}$'),  -- full Aadhaar number is never stored
  status text not null default 'pending' check (status in ('pending','accepted','rejected')),
  reviewed_by uuid references accounts(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  check (file_id is not null or received_note is not null)
);
create index on id_documents (account_id);
create table consents (
  id bigint generated always as identity primary key,
  account_id uuid not null references accounts(id),
  kind text not null check (kind in ('privacy','volunteer_agreement','advocate_agreement')),
  version text not null,
  agreed_at timestamptz not null default now(),
  unique (account_id, kind, version)
);

-- ---------- 4. Member profiles (one table per kind) ----------
create table advocate_profiles (
  account_id uuid primary key references accounts(id),
  panel_serial int generated always as identity unique, -- order of joining, for fair allotment
  bar_council_state text references states(code),
  enrollment_no text,
  batch_year int check (batch_year between 1950 and 2100),
  designation text,
  practice_areas text[] not null default '{}',
  courts text[] not null default '{}',                -- district, sessions, high_court, supreme_court
  max_open_cases int not null default 5 check (max_open_cases >= 0)
);
create unique index on advocate_profiles (bar_council_state, upper(enrollment_no)) where enrollment_no is not null;
create table volunteer_profiles (                     -- Seva Sathi (old Volunteers + Gigs tabs)
  account_id uuid primary key references accounts(id),
  occupation text,
  hours_per_week text,
  skills text[] not null default '{}',
  upi_id text,
  home_lat double precision check (home_lat between -90 and 90),
  home_lng double precision check (home_lng between -180 and 180),
  is_district_head boolean not null default false
);
create table trainee_profiles (                       -- law students (old Trainees tab + internship form)
  account_id uuid primary key references accounts(id),
  college text,
  course text,
  graduation_year int check (graduation_year between 2000 and 2100)
);
create table training_progress (                      -- volunteer training: one row per day
  account_id uuid not null references accounts(id),
  day_no int not null check (day_no between 1 and 30),
  watched_at timestamptz,
  answered_at timestamptz,
  score int,
  passed boolean not null default false,
  primary key (account_id, day_no)
);
create table id_cards (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references accounts(id),
  card_no text not null unique,
  issued_at timestamptz not null default now(),
  revoked_at timestamptz
);
create unique index on id_cards (account_id) where revoked_at is null;

-- ---------- 5. Enquiries (before a case is registered) ----------
create table leads (
  id uuid primary key default gen_random_uuid(),
  lead_no bigint generated always as identity unique,
  channel text not null check (channel in ('whatsapp','call','instagram','facebook','linkedin','website','google_form','other')),
  wants text not null check (wants in ('legal_help','advocate','volunteer','trainee','contact','other')),
  full_name text,
  phone text,
  whatsapp text,
  email text,
  district_id int references districts(id),
  state_text text,
  district_text text,
  message text,
  page text,
  details jsonb not null default '{}',                -- form-only answers (batch year, FIR, sections ...)
  status text not null default 'new' check (status in ('new','contacted','waiting_papers','registered','declined','closed')),
  decline_reason text,
  person_id uuid references people(id),               -- filled when the person registers
  handled_by uuid references accounts(id),
  next_follow_up date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index on leads (phone);
create index on leads (status, next_follow_up);

-- ---------- 6. Cases ----------
create table case_types (
  code text primary key,
  name_en text not null,
  name_hi text not null,
  grp text not null check (grp in ('criminal','civil_family')),
  is_sensitive boolean not null default false         -- victim identity must stay hidden
);
create table case_counters (
  district_id int not null references districts(id),
  yy text not null check (yy ~ '^[0-9]{2}$'),
  last_no int not null default 0,
  primary key (district_id, yy)
);
create table cases (
  id uuid primary key default gen_random_uuid(),
  case_code text not null unique,                     -- UP-MTH-26-0001, made by the database
  old_case_code text unique,
  client_account_id uuid not null references accounts(id),
  lead_id uuid references leads(id),
  contact_name text not null,
  contact_phone text not null check (contact_phone ~ '^[6-9][0-9]{9}$'),
  district_id int not null references districts(id),
  police_station_id int references police_stations(id),
  police_station_text text,                           -- as typed by the family
  case_type text not null references case_types(code),
  person_concerned text,
  relation text,
  in_custody boolean,
  jail_name text,
  fir_number text,
  fir_year int check (fir_year between 1950 and 2100),
  sections_text text,
  description text,
  trainee_summary text,                               -- names and numbers removed; the only text a trainee sees
  court_level text check (court_level in ('district','sessions','high_court','supreme_court','other')),
  court_name text,
  court_case_no text,
  cnr_number text,
  status text not null default 'New' check (status in
    ('New','Under review','Advocate assigned','In progress','Hearing scheduled','Bail granted','Closed','Declined')),
  close_reason text,
  source text,
  team_note text,
  docs_folder_key text,
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  location_source text,
  location_at timestamptz,
  is_test boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index on cases (district_id, status) where deleted_at is null;
create index on cases (client_account_id);
create table case_sections (                          -- BNS 318(4) etc., one per row, so it can be searched
  case_id uuid not null references cases(id) on delete cascade,
  act text not null,
  section text not null,
  primary key (case_id, act, section)
);
create table case_documents (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id),
  file_id uuid not null references files(id),
  category text not null default 'unsorted' check (category in
    ('unsorted','fir','chargesheet','court_order','bail_papers','medical','identity','other')),
  sorted_by uuid references accounts(id),
  created_at timestamptz not null default now(),
  unique (case_id, file_id)
);
-- Full history of who was given a case. Only one active holder per role.
create table case_assignments (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id),
  account_id uuid not null references accounts(id),
  role text not null check (role in ('advocate','volunteer','trainee')),
  status text not null default 'offered' check (status in ('offered','accepted','declined','completed','removed')),
  share_contact boolean not null default false,       -- may this person see the family's number?
  assigned_by uuid references accounts(id),
  note text,
  assigned_at timestamptz not null default now(),
  responded_at timestamptz,
  ended_at timestamptz
);
create unique index one_active_holder on case_assignments (case_id, role) where status in ('offered','accepted');
create index on case_assignments (account_id, status);
create table case_updates (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id),
  by_account_id uuid references accounts(id),
  type text not null check (type in ('hearing','order','bail','docs','general','closed')),
  hearing_date date,
  note text,
  status_after text,
  visible_to_family boolean not null default true,
  created_at timestamptz not null default now(),
  check (type <> 'hearing' or hearing_date is not null)
);
create index on case_updates (case_id, created_at desc);
create index on case_updates (hearing_date) where hearing_date is not null;
create table case_update_files (
  update_id uuid not null references case_updates(id) on delete cascade,
  file_id uuid not null references files(id),
  primary key (update_id, file_id)
);
create table case_reviews (                           -- the intern's written review (aakhya)
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id),
  trainee_account_id uuid not null references accounts(id),
  summary text,
  file_id uuid references files(id),
  status text not null default 'draft' check (status in ('draft','submitted','checked','returned')),
  checked_by uuid references accounts(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- 7. Home visits (old GigTasks tab) ----------
create table visits (
  id uuid primary key default gen_random_uuid(),
  visit_code text not null unique default 'T' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),
  case_id uuid not null references cases(id),
  volunteer_account_id uuid references accounts(id),
  status text not null default 'Open' check (status in ('Open','Accepted','On the way','Arrived','Done','On hold','Cancelled')),
  slot_start timestamptz,                             -- time chosen by the family
  slot_end timestamptz,
  area text,
  address text,
  distance_km numeric(6,2),
  travel_allowance numeric(8,2) check (travel_allowance >= 0),
  family_code text,                                   -- family tells this code at the door
  tracking_key text unique,
  women_only boolean not null default false,
  no_smartphone boolean not null default false,
  family_lat double precision, family_lng double precision,
  accepted_at timestamptz,
  started_at timestamptz,
  start_lat double precision, start_lng double precision,
  eta_min int,
  arrived_distance_m int,
  arrival_lat double precision, arrival_lng double precision,
  done_at timestamptz,
  selfie_file_id uuid references files(id),
  docs_count int,
  note text,
  hold_reason text,
  allowance_paid boolean not null default false,
  allowance_paid_on date,
  sos_at timestamptz,
  sos_lat double precision, sos_lng double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (slot_end is null or slot_end > slot_start)
);
create index on visits (volunteer_account_id, status);
create index on visits (case_id);

-- ---------- 8. Money ----------
create table payments (                               -- donations and the sahayata seva rashi, kept apart by purpose
  id uuid primary key default gen_random_uuid(),
  receipt_no text unique,
  donor_code text,                                    -- old DonorId
  purpose text not null check (purpose in ('donation','sahayata_seva_rashi')),
  person_id uuid references people(id),
  case_id uuid references cases(id),
  visit_id uuid references visits(id),
  payer_name text not null,
  payer_phone text,
  payer_email text,
  state_code text references states(code),
  amount numeric(12,2) not null check (amount > 0),
  method text not null default 'upi_qr' check (method in ('upi_qr','cashfree','bank_transfer','cheque')),
  utr text,
  gateway_order_id text unique,
  gateway_payment_id text unique,
  status text not null default 'pending' check (status in ('pending','verified','failed','refunded')),
  verified_by uuid references accounts(id),           -- empty when the gateway confirmed it
  verified_at timestamptz,
  team_note text,
  created_at timestamptz not null default now()
);
create unique index one_payment_per_utr on payments (upper(utr)) where utr is not null and status <> 'failed';

-- ---------- 9. Alerts, traffic, history ----------
create table push_tokens (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references accounts(id) on delete cascade,
  token text not null unique,
  device text,
  created_at timestamptz not null default now()
);
create table notifications (
  id uuid primary key default gen_random_uuid(),
  account_id uuid references accounts(id),            -- who it is for
  case_id uuid references cases(id),
  channel text not null check (channel in ('app','push','whatsapp','sms','email','telegram')),
  to_name text,
  to_phone text,
  message text not null,
  whatsapp_link text,
  status text not null default 'queued' check (status in ('queued','sent','failed')),
  sent_at timestamptz,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on notifications (account_id, created_at desc);
create index on notifications (status) where status = 'queued';
create table traffic_daily (                          -- totals only, no personal data
  day date not null,
  event text not null,
  source text not null default 'direct',
  total int not null default 0,
  primary key (day, event, source)
);
create table audit_log (                              -- who changed what; replaces the "Removed ..." tabs
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_account_id uuid,
  table_name text not null,
  row_id text not null,
  action text not null,
  old_data jsonb,
  new_data jsonb
);
create index on audit_log (table_name, row_id);

-- ---------- 10. Rules the database enforces by itself ----------
create function touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;

-- Case ID: state-district-year-serial. Two families pressing Submit together never get the same number.
create function make_case_code() returns trigger language plpgsql set search_path = public as $$
declare y text; n int; st text; di text;
begin
  select state_code, code into st, di from districts where id = new.district_id;
  if new.case_code is null then
    y := to_char(coalesce(new.created_at, now()) at time zone 'Asia/Kolkata', 'YY');
    insert into case_counters as c (district_id, yy, last_no) values (new.district_id, y, 1)
      on conflict (district_id, yy) do update set last_no = c.last_no + 1 returning last_no into n;
    new.case_code := st || '-' || di || '-' || y || '-' || lpad(n::text, greatest(4, length(n::text)), '0');
  elsif new.case_code ~ ('^' || st || '-' || di || '-[0-9]{2}-[0-9]+$') then   -- old case coming in with its own ID
    insert into case_counters as c (district_id, yy, last_no)
      values (new.district_id, split_part(new.case_code,'-',3), split_part(new.case_code,'-',4)::int)
      on conflict (district_id, yy) do update set last_no = greatest(c.last_no, excluded.last_no);
  end if;
  return new;
end $$;
create trigger case_code before insert on cases for each row execute function make_case_code();

-- A case goes only to an approved member of the matching kind.
create function check_assignment() returns trigger language plpgsql set search_path = public as $$
begin
  if new.status in ('offered','accepted') and not exists (select 1 from accounts a
      where a.id = new.account_id and a.role = new.role and a.approval = 'approved' and a.deleted_at is null) then
    raise exception 'member is not an approved %', new.role;
  end if;
  return new;
end $$;
create trigger assignment_ok before insert or update of account_id, role, status on case_assignments
  for each row execute function check_assignment();

-- A volunteer is approved only with a photo ID on file and the agreement ticked.
create function check_volunteer_approval() returns trigger language plpgsql set search_path = public as $$
begin
  if new.role = 'volunteer' and new.approval = 'approved' and old.approval <> 'approved' then
    if not exists (select 1 from id_documents where account_id = new.id and kind in ('aadhaar','driving_licence','photo_id') and file_id is not null)
       or not exists (select 1 from consents where account_id = new.id and kind = 'volunteer_agreement') then
      raise exception 'volunteer needs a photo ID and the signed agreement before approval';
    end if;
  end if;
  return new;
end $$;
create trigger volunteer_ok before update of approval on accounts for each row execute function check_volunteer_approval();

create function write_audit() returns trigger language plpgsql security definer set search_path = public as $$
declare o jsonb; n jsonb;
begin
  if tg_op <> 'INSERT' then o := to_jsonb(old) - '{pin_hash,pin_salt}'::text[]; end if;
  if tg_op <> 'DELETE' then n := to_jsonb(new) - '{pin_hash,pin_salt}'::text[]; end if;
  insert into audit_log (actor_account_id, table_name, row_id, action, old_data, new_data)
  values (nullif(current_setting('app.account_id', true), '')::uuid, tg_table_name,
          coalesce(n->>'id', o->>'id'), tg_op, o, n);
  return coalesce(new, old);
end $$;

do $$ declare t text; begin
  foreach t in array array['people','accounts','leads','cases','case_reviews','visits'] loop
    execute format('create trigger touch before update on %I for each row execute function touch_updated_at()', t);
  end loop;
  foreach t in array array['people','accounts','id_documents','leads','cases','case_assignments','visits','payments'] loop
    execute format('create trigger audit after insert or update or delete on %I for each row execute function write_audit()', t);
  end loop;
end $$;

-- ---------- 11. Ready-made screens ----------
-- Admin: one glance at where a case is from and who holds it.
create view admin_cases with (security_invoker = true) as
select c.case_code, s.name as state, d.name as district, c.case_type, c.status, c.contact_name, c.contact_phone,
  (select p.full_name from case_assignments a join accounts x on x.id=a.account_id join people p on p.id=x.person_id
    where a.case_id=c.id and a.role='advocate'  and a.status in ('offered','accepted')) as advocate,
  (select p.full_name from case_assignments a join accounts x on x.id=a.account_id join people p on p.id=x.person_id
    where a.case_id=c.id and a.role='volunteer' and a.status in ('offered','accepted')) as volunteer,
  (select p.full_name from case_assignments a join accounts x on x.id=a.account_id join people p on p.id=x.person_id
    where a.case_id=c.id and a.role='trainee'   and a.status in ('offered','accepted')) as trainee,
  (select min(u.hearing_date) from case_updates u where u.case_id=c.id
    and u.hearing_date >= (now() at time zone 'Asia/Kolkata')::date) as next_hearing,
  c.created_at
from cases c join districts d on d.id=c.district_id join states s on s.code=d.state_code
where c.deleted_at is null;

-- Admin: every district with its cases, advocates, volunteers and trainees.
create view district_board with (security_invoker = true) as
select s.name as state, d.name as district, d.code,
  (select count(*) from cases c where c.district_id=d.id and c.deleted_at is null and not c.is_test and c.status not in ('Closed','Declined')) as open_cases,
  count(a.id) filter (where a.role='advocate')  as advocates,
  count(a.id) filter (where a.role='volunteer') as volunteers,
  count(a.id) filter (where a.role='trainee')   as trainees
from districts d join states s on s.code=d.state_code
left join people p on p.district_id=d.id and p.deleted_at is null and not p.is_test
left join accounts a on a.person_id=p.id and a.approval='approved' and a.deleted_at is null
group by s.name, d.id;

-- What a member sees: only own cases, never the names of other members. The family's number shows only
-- when the team allows it. A trainee gets the cleaned summary, never a name, FIR number or phone.
create view member_cases with (security_invoker = true) as
select a.account_id, a.role, a.status as allotment, c.id as case_id, c.case_code, c.case_type, t.is_sensitive,
  d.name as district, c.status,
  case when a.role='trainee' then c.trainee_summary else c.description end as description,
  case when a.role<>'trainee' then c.police_station_text end as police_station,
  case when a.role<>'trainee' then c.fir_number end as fir_number,
  c.sections_text,
  case when a.role='advocate' or (a.role='volunteer' and not t.is_sensitive) then c.contact_name end as contact_name,
  case when a.role<>'trainee' and a.share_contact then c.contact_phone end as contact_phone
from case_assignments a join cases c on c.id=a.case_id join districts d on d.id=c.district_id
join case_types t on t.code=c.case_type
where a.status in ('offered','accepted') and c.deleted_at is null;

-- Website counters: approved, real entries only.
create view public_counts with (security_invoker = true) as
select (select count(*) from cases where deleted_at is null and not is_test) as cases,
  count(*) filter (where a.role='advocate')  as advocates,
  count(*) filter (where a.role='volunteer') as volunteers,
  count(*) filter (where a.role='trainee')   as trainees
from accounts a join people p on p.id=a.person_id
where a.approval='approved' and a.deleted_at is null and p.deleted_at is null and not p.is_test;

-- ---------- 12. Lock everything: the phone app can reach data only through our server ----------
do $$ declare t text; r text; begin
  for t in select tablename from pg_tables where schemaname='public' loop
    execute format('alter table %I enable row level security', t);
  end loop;
  foreach r in array array['anon','authenticated'] loop
    if exists (select 1 from pg_roles where rolname=r) then
      execute format('revoke all on all tables in schema public from %I', r);
      execute format('revoke all on all sequences in schema public from %I', r);
      execute format('alter default privileges in schema public revoke all on tables from %I', r);
    end if;
  end loop;
end $$;
revoke execute on all functions in schema public from public;

-- ---------- 13. Case types used by the app today ----------
insert into case_types (code,name_en,name_hi,grp,is_sensitive) values
('Bail','Bail','ज़मानत','criminal',false),
('FIR / Police','FIR / Police','FIR / पुलिस','criminal',false),
('Murder','Murder','हत्या','criminal',false),
('Attempt to murder','Attempt to murder','हत्या का प्रयास','criminal',false),
('Rape / Sexual offence','Rape / Sexual offence','बलात्कार / यौन अपराध','criminal',true),
('POCSO','POCSO (child sexual offence)','पॉक्सो (बच्चों से यौन अपराध)','criminal',true),
('NDPS / Drugs','NDPS / Drugs','एनडीपीएस / नशीले पदार्थ','criminal',false),
('Dowry death / Dowry','Dowry death / Dowry harassment','दहेज मृत्यु / दहेज उत्पीड़न','criminal',false),
('Domestic violence','Domestic violence','घरेलू हिंसा','criminal',false),
('Kidnapping','Kidnapping / Abduction','अपहरण','criminal',false),
('Theft / Robbery','Theft / Robbery / Dacoity','चोरी / लूट / डकैती','criminal',false),
('Cheating / Fraud','Cheating / Fraud','धोखाधड़ी','criminal',false),
('Cyber crime','Cyber crime / Digital arrest','साइबर क्राइम / डिजिटल अरेस्ट','criminal',false),
('Assault / Hurt','Assault / Hurt / Fight','मारपीट / चोट','criminal',false),
('Arms Act','Arms Act','आर्म्स एक्ट (हथियार)','criminal',false),
('Excise / Liquor','Excise / Liquor','आबकारी / शराब','criminal',false),
('Gangster / Goonda Act','Gangster / Goonda Act','गैंगस्टर / गुंडा एक्ट','criminal',false),
('SC/ST Act','SC/ST Act','एससी/एसटी एक्ट','criminal',false),
('Gambling','Gambling','जुआ','criminal',false),
('Cheque bounce','Cheque bounce (138 NI Act)','चेक बाउंस (धारा 138)','criminal',false),
('Other crime','Other crime','अन्य अपराध','criminal',false),
('Family / Dowry','Family / Divorce / Maintenance','परिवार / तलाक / भरण-पोषण','civil_family',false),
('Property','Property / Land','संपत्ति / ज़मीन','civil_family',false),
('Other','Other','अन्य','civil_family',false);
commit;
