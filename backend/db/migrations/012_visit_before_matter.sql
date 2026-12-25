-- A family may ask for a home visit before any matter is registered. The Seva Sathi then helps to register it.
-- Existing rows stay as they are.
alter table visits alter column case_id drop not null;

-- Set only when the visit was asked for before the matter existed. It stays set after the matter is linked.
alter table visits add column if not exists family_account_id uuid references accounts(id);

alter table visits drop constraint if exists visits_owner_check;
alter table visits add constraint visits_owner_check
  check (case_id is not null or family_account_id is not null);

create unique index if not exists visits_one_open_before_matter
  on visits (family_account_id)
  where case_id is null and status in ('Open', 'Accepted', 'On the way', 'Arrived', 'On hold');
