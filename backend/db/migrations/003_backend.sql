-- Changes the API needs on top of the base schema. Only adds things; no row is changed or deleted.
begin;

-- The phone app signs in with an OTP (no PIN).
alter table otp_requests drop constraint if exists otp_requests_purpose_check;
alter table otp_requests add constraint otp_requests_purpose_check check (purpose in ('login','register','reset_pin'));

-- A number that passed OTP holds a session before it has registered.
alter table sessions alter column account_id drop not null;
alter table sessions add column if not exists phone text;
alter table sessions drop constraint if exists sessions_owner_check;
alter table sessions add constraint sessions_owner_check check (account_id is not null or phone is not null);

alter table notifications add column if not exists type text;
alter table notifications add column if not exists title text;

-- Keeps the state when the district was typed by hand.
alter table people add column if not exists state_code text references states(code);

alter table consents drop constraint if exists consents_kind_check;
alter table consents add constraint consents_kind_check
  check (kind in ('privacy','volunteer_agreement','advocate_agreement','whatsapp_updates'));

alter table cases add column if not exists guardian_name text;
alter table cases add column if not exists alt_phone text;

-- Same rules as the test branch (also brings the production branch up to date).
alter table files drop constraint if exists files_storage_check;
alter table files add constraint files_storage_check check (storage in ('drive','neon'));
alter table id_documents drop constraint if exists id_documents_kind_check;
alter table id_documents add constraint id_documents_kind_check
  check (kind in ('bar_council_id','aadhaar','driving_licence','photo_id','photo','resume'));
create or replace function check_volunteer_approval() returns trigger language plpgsql set search_path = public as $$
begin
  if new.role = 'volunteer' and new.approval = 'approved' and old.approval <> 'approved' then
    if not exists (select 1 from id_documents where account_id = new.id and kind in ('aadhaar','driving_licence','photo_id') and file_id is not null)
       or not exists (select 1 from consents where account_id = new.id and kind = 'volunteer_agreement') then
      raise exception 'volunteer needs a photo ID and the signed agreement before approval';
    end if;
  end if;
  return new;
end $$;

-- Running numbers for donation receipts (RF/2026/12/0001) and ID cards (RF/VOL/0001).
create table if not exists receipt_counters (
  period text primary key,
  last_no int not null default 0
);
alter table receipt_counters enable row level security;
insert into receipt_counters (period, last_no)
select substring(receipt_no from '^RF/(\d{4}/\d{2})/'), max(substring(receipt_no from '/(\d+)$')::int)
from payments where receipt_no ~ '^RF/\d{4}/\d{2}/\d+$' group by 1
on conflict (period) do update set last_no = greatest(receipt_counters.last_no, excluded.last_no);

create sequence if not exists id_card_serial;
select setval('id_card_serial',
  greatest((select coalesce(max(substring(card_no from '(\d+)$')::int), 0) from id_cards), 0) + 1, false);

create index if not exists case_documents_case_idx on case_documents (case_id);
create index if not exists otp_requests_phone_purpose_idx on otp_requests (phone, purpose, created_at desc);
commit;
