-- Interns need a college ID before approval. Other ID kinds stay as they are.
alter table id_documents drop constraint if exists id_documents_kind_check;
alter table id_documents add constraint id_documents_kind_check
  check (kind in ('bar_council_id','aadhaar','driving_licence','photo_id','photo','resume','college_id'));

-- Nobody is approved without an accepted document of the right kind.
create or replace function check_volunteer_approval() returns trigger language plpgsql set search_path = public as $$
begin
  if new.approval = 'approved' and old.approval is distinct from 'approved' then
    if new.role = 'advocate' and not exists (
      select 1 from id_documents where account_id = new.id and kind = 'bar_council_id' and file_id is not null and status = 'accepted'
    ) then
      raise exception 'advocate needs an accepted Bar Council ID before approval';
    end if;
    if new.role = 'volunteer' then
      if not exists (
        select 1 from id_documents where account_id = new.id and kind in ('aadhaar','driving_licence','photo_id') and file_id is not null and status = 'accepted'
      ) then
        raise exception 'volunteer needs a photo ID and the signed agreement before approval';
      end if;
      if not exists (select 1 from consents where account_id = new.id and kind = 'volunteer_agreement') then
        raise exception 'volunteer needs a photo ID and the signed agreement before approval';
      end if;
    end if;
    if new.role = 'trainee' and not exists (
      select 1 from id_documents where account_id = new.id and kind = 'college_id' and file_id is not null and status = 'accepted'
    ) then
      raise exception 'intern needs an accepted college ID before approval';
    end if;
  end if;
  return new;
end $$;
