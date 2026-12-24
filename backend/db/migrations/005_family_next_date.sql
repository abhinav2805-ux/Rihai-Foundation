-- The family may give the next court date when they register a matter.
alter table cases add column if not exists next_date date;
