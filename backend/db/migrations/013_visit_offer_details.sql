-- How far the Seva Sathi was when they offered to go (never where they were), and why they later could not go.
alter table visit_requests add column if not exists distance_km numeric(4,1);
alter table visit_requests add column if not exists note text;
