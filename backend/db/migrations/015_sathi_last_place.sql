-- Where a Seva Sathi's phone last was, so waiting visits can be matched to the nearest person.
-- Only the latest place is kept. This table has no audit trigger, so older places are not stored anywhere.
alter table volunteer_profiles add column if not exists last_lat double precision check (last_lat between -90 and 90);
alter table volunteer_profiles add column if not exists last_lng double precision check (last_lng between -180 and 180);
alter table volunteer_profiles add column if not exists last_located_at timestamptz;
