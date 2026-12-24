-- The Google Drive view link of a file, for the team to open while verifying.
alter table files add column if not exists drive_url text;
