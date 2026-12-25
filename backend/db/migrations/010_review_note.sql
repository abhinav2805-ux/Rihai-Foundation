-- The team can return an intern review with a note.
alter table case_reviews add column if not exists note text;
