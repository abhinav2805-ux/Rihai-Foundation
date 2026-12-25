-- Registration and Forgot PIN check the SMS code on the code screen, then send this proof with the form.
alter table otp_requests add column if not exists proof_hash text;
alter table otp_requests add column if not exists verified_at timestamptz;
