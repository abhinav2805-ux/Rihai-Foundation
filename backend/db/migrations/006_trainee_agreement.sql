-- Intern registration records the same kind of agreement as the other member roles.
alter table consents drop constraint if exists consents_kind_check;
alter table consents add constraint consents_kind_check
  check (kind in ('privacy','volunteer_agreement','advocate_agreement','trainee_agreement','whatsapp_updates'));
