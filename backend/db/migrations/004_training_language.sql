-- Training language chosen at registration by a Seva Sathi or an intern. Adds a column only; no row is changed.
begin;

alter table volunteer_profiles add column if not exists training_language text
  check (training_language in ('hi', 'en'));
alter table trainee_profiles add column if not exists training_language text
  check (training_language in ('hi', 'en'));

commit;
