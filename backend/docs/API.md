# Rihai Foundation backend: setup and API

## Setup (first time)

1. Install Node.js 20 or newer, then in the `backend` folder run `npm install`.
2. Open `backend/.env` and fill in the blank values (table below). **This file holds passwords: never commit it, send it on chat, or put any of these values in the mobile or web app.**
3. Run `npm run migrate`. It adds the few columns and tables this API needs. It does not delete or change existing rows. **Use the Neon `test` branch first.**
4. Run `npm run make-admin -- <your mobile number> "Your Name"` to create the team login.
5. Run `npm run dev`. The API is at `http://localhost:5000/api`. For a server: `npm run build`, then `npm start`.

| Value in `.env` | Where to get it | Without it |
| --- | --- | --- |
| `DATABASE_URL` | Neon console → project `rihai-app` → choose the branch (`test` first) → Connect → copy the connection string | The server does not start |
| `SMS_PROVIDER` | `messagecentral` or `2factor` | `messagecentral` is used |
| `MESSAGECENTRAL_CUSTOMER_ID` | Message Central console home page | No OTP with `messagecentral` |
| `MESSAGECENTRAL_AUTH_TOKEN` | Message Central console. It can expire | Set the password instead |
| `MESSAGECENTRAL_PASSWORD`, `MESSAGECENTRAL_EMAIL` | The Message Central account. The server then renews the token by itself | An expired token stops OTP until you paste a new one |
| `TWOFACTOR_API_KEY` | Your 2Factor account (same key the live website uses) | No OTP, so no sign-in or registration |
| `TWOFACTOR_TEMPLATE` | Your approved OTP template name in 2Factor | 2Factor may deliver the code as a voice call instead of SMS |
| `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_BUCKET`, `S3_REGION` | Neon console → same branch → Object Storage: create a bucket and an access credential | File uploads and downloads answer 503 |
| `FILE_STORAGE` = `drive` with the `GOOGLE_OAUTH_*` values and `GOOGLE_DRIVE_FOLDER_ID` | Optional. New uploads go to Google Drive instead. See [DRIVE.md](DRIVE.md) | File uploads answer 503 |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY` | Optional. A Google Cloud service account with the Drive API on; share the foundation's upload folder with its email (view only) | Documents uploaded on the old system cannot be opened |
| `SUPPORT_PHONE`, `SUPPORT_WHATSAPP` | The foundation's published help numbers, 10-digit Indian mobiles | The help screen shows no call or WhatsApp button |
| `CORS_ORIGINS` | Your website address(es), comma separated, in production | Any website may call the API from a browser |
| `TRUST_PROXY` | `1` when hosted behind Render, Railway, Nginx and similar | All visitors may share one rate limit |
| `TEAM_SESSION_DAYS` | Optional. How many days a team login lasts | 7 days |

Check the setup: `GET /api/health/ready` shows true/false for database, OTP, file storage and Drive.

## Testing in Postman

1. Import `docs/rihai-backend.postman_collection.json`.
2. Open the collection → Variables, and fill in real mobile numbers you control, names, a `pin` (4-6 digits, see PIN rules below), a `staffPin` (6 digits), a `utr` and a future `hearingDate` (YYYY-MM-DD). Each role needs its own number: one number holds one role.
3. Run the requests top to bottom. **Real SMS messages are sent** and cost 2Factor credit. After each "Send OTP", type the code into the `otp` variable.
4. Tokens, case numbers and ids are saved into the variables for you.
5. Test against the Neon `test` branch, so test entries never reach real records or the website counters.

Voice OTP works only with 2Factor. To test it, send `"voice": true` to `/auth/otp/send` and check that the spoken code verifies.

## Rules for every endpoint

- JSON in and out. File uploads use `multipart/form-data`.
- Signed-in requests send `Authorization: Bearer <token>`. A token lasts 90 days.
- Errors look like `{"message": "...", "code": "..."}`. Show `message`; use `code` in logic.

| Code | Meaning |
| --- | --- |
| `req` (422) | A field is missing or wrong (`field` names it) |
| `auth` (401) | Sign in again |
| `wrong` (401) | Wrong mobile number or PIN. Also for an unknown number, another role and an account without a PIN, so signing in does not show which numbers are registered (**Send OTP** for a sign-up does) |
| `locked` (429), `suspended` (403) | 5 wrong PINs lock the account for 15 minutes. Suspended is only told to someone who knows the PIN (or the SMS code) |
| `pin_format`, `pin_weak` (422), `pin_exists` (409) | PIN rules (below) not met / a PIN is already set |
| `not_registered` (403) | A signed-in number that has not registered tried a member-only route |
| `otp_wrong`, `otp_limit` (429), `otp_fail` | OTP problems. 60 s between codes with Message Central, whose codes expire after 60 s by default (30 s with 2Factor), 3 per 15 minutes, 10 per day, 5 tries per code |
| `other_role` (409) | The mobile number is already registered in another role, here or in the old Sheet. One number has one role, the team login included. Returned by registration, **Create profile**, **Verify OTP** (sign in) and the team's **Register a matter**. Numbers that had several roles before this rule keep them |
| `exists`, `dup_utr`, `vol_id`, `closed`, `not_approved`, `too_many` | Rule conflicts |
| `big`, `bad_file` | File over 5 MB, or not a photo/PDF |
| `storage_off`, `otp_off`, `drive_off` (503) | That service is not set in `.env` |
| `upload_failed` (502) | The file could not be saved |
| `rate_limit` (429), `server` (500) | Too many requests / server problem |

**PIN rules** (one check, `src/utils/pin.ts`, used by every route that sets a PIN): 4 to 6 digits; not the same digit throughout (0000); not a straight run up or down (1234, 4321, 987654). Team (staff) PINs are exactly 6 digits. Where an SMS code is involved, the PIN is checked first, so a weak PIN does not use up the code.

## Using it from the apps

- **Phone app:** `EXPO_PUBLIC_API_URL=http://<your computer's IP>:5000/api`. A new family verifies the number by SMS once and creates a PIN at the end of registration; after that it signs in with mobile number and PIN (`POST /auth/login`, role `client`). Forgot PIN uses `reset_pin`. Profile, case list, notifications and locations use the paths the app already calls. The app does not yet submit a new matter; wire that screen to `POST /api/cases`.
- **Live website:** it still talks to Google Apps Script. Nothing changes for current users until the website is pointed at this API.

## Before switching real users

1. Run the migration on the `production` branch and bring a fresh copy of the sheet data (the `test` copy will be out of date).
2. Host the server with HTTPS, set `CORS_ORIGINS` and `TRUST_PROXY`.
3. Rate limits are kept in the server's memory, so run one server instance or move them to a shared store.

## 1. Health and lists

No login needed. Run these first: `/health/ready` shows what is configured.

### Server is up
`GET /api/health` · login: - · success 200

Returns: `{status, service}`

### What is configured
`GET /api/health/ready` · login: - · success 200

Returns: `{database, otp, fileStorage, oldDriveFiles}` (true/false) and `storageProvider` (`neon` or `drive`). 503 if the database does not answer

### States
`GET /api/locations/states` · login: - · success 200

Returns: `[{code, name}]`

### Districts of a state
`GET /api/locations/districts?state=Uttar Pradesh` · login: - · success 200

Fields: `state` (name or code)

Returns: `["Agra", ...]`

### Police stations
`GET /api/locations/police-stations?state=Uttar Pradesh&district=Mathura` · login: - · success 200

Fields: `state`, `district`

Returns: `[name]` (empty until stations are added to the database)

### Case types
`GET /api/case-types` · login: - · success 200

Returns: `[{code, nameEn, nameHi, group, isSensitive}]`. Send `code` as `caseType`

## 2. Family: phone app sign-in and profile

New family: set `familyPhone`, send the code, put it in the `otp` variable, verify, then create the profile with a `pin`. Returning family: **Log in with PIN** (section 4), no SMS. Every sign-in answers with the same shape: `{token, phone, user, profile, hasPin}`.

### Send OTP (sign in)
`POST /api/auth/otp/send` · login: - · success 200

```json
{
  "phone": "{{familyPhone}}",
  "purpose": "login"
}
```

Fields: `phone`; `purpose` = `login` (default) / `register` / `reset_pin`; `role`, required for `register` and `reset_pin`; `voice` true for a call

The account is looked up before any SMS. For `register`, and for `login` (families only), a number that already has a PIN in that role gets 409 `exists`, and a number in another role gets 409 `other_role`. The old Sheet is checked too. An account without a PIN still gets the code

Returns: `{message, resendAfterSeconds}`. Wait that many seconds before asking again

### Verify OTP
`POST /api/auth/otp/verify` · login: - · success 200

```json
{
  "phone": "{{familyPhone}}",
  "code": "{{otp}}"
}
```

Fields: `phone`, `code`

Returns: `{token, phone, user, profile, hasPin}`. `profile` is null until the number is registered; `hasPin` false means the app must ask for a PIN (**Set first PIN**)

### Create profile
`POST /api/profile` · login: Family · success 201

```json
{
  "fullName": "{{familyName}}",
  "state": "Uttar Pradesh",
  "district": "Mathura",
  "pin": "{{pin}}",
  "consent": {
    "termsVersion": "1.0",
    "privacyAccepted": true,
    "whatsappUpdates": true
  }
}
```

Fields: `fullName`, `state`, `district` (from the lists), `pin` (PIN rules), `consent{termsVersion, privacyAccepted, whatsappUpdates}`

Returns: `{profile: {fullName, state, district}, hasPin}`. The PIN is stored with argon2id. An existing PIN is never replaced here; a deleted account being restored takes the new PIN. The same token keeps working

### Get profile
`GET /api/profile` · login: Family · success 200

Returns: `{fullName, state, district}`; 404 if not registered

### Update profile
`PUT /api/profile` · login: Family · success 200

```json
{
  "fullName": "{{familyName}}",
  "state": "Uttar Pradesh",
  "district": "Mathura"
}
```

Fields: `fullName`, `state`, `district`

Returns: `{fullName, state, district}`

### Get WhatsApp updates setting
`GET /api/profile/whatsapp` · login: Family · success 200

Returns: `{whatsappUpdates}`

### Change WhatsApp updates
`PUT /api/profile/whatsapp` · login: Family · success 200

```json
{
  "whatsappUpdates": true
}
```

Fields: `whatsappUpdates`

Returns: `{whatsappUpdates}`. Turning this off stops new WhatsApp messages for that family. In-app updates still appear

### Who am I
`GET /api/auth/me` · login: Family · success 200

Returns: `{phone, user, profile, hasPin}`. `user` has role, approval, name, state, district, admin, hasId, card. For an advocate, Seva Sathi or intern, `profile` is `{fullName, state, district}` from that account. The app calls this on start to refresh the saved session

### Set first PIN
`POST /api/auth/pin` · login: Family · success 200

```json
{
  "pin": "{{pin}}"
}
```

Fields: `pin` (PIN rules)

Returns: `{message, hasPin}`. Only for a family member who has no PIN yet (registered before PINs existed). 409 `pin_exists` if a PIN is already set: change it with Forgot PIN

## 3. Family: matters and notifications

Uses `familyToken`. In **Register a matter**, choose your own files in the `documents` rows (or switch the rows off).

### Register a matter
`POST /api/cases` · login: Family · success 201

Form-data: `caseType`, `personInCustody`, `relation`, `state`, `district`, `policeStation`, `firNumber`, `sections`, `description`, `inCustody`, `documents` (file)

Fields: Required: `caseType`, `personInCustody`, `state`, `district` (from the list), `description`. `policeStation` is required only when the case type group is `criminal`. Optional: `relation`, `firNumber`, `sections`, `courtName`, `courtCaseNo`, `cnrNumber`, `nextDate` (YYYY-MM-DD, today or later), `inCustody` (yes/no/not_sure), `jailName`, `guardianName`, `alternatePhone`, `source`, `documents` (up to 5 JPG/PNG/WEBP/HEIC/PDF, 5 MB each). Form-data, or JSON when there are no files

Returns: `{id, caseId}`. Pressing Submit twice within 2 minutes returns the same case.

### My matters
`GET /api/cases` · login: Family · success 200

Returns: `[{id, reference, title, beneficiaryName, submittedAt, status, statusLabel, ..., nextHearing, advocate}]`. `status` = submitted / under_review / advocate_appointed / closed

### One matter
`GET /api/cases/{{caseId}}` · login: Family · success 200

Returns: `{caseInfo, advocate, nextHearing, updates[], documents[]}`. `caseInfo` includes `caseType` (the code) and `caseTypeName` / `caseTypeNameHi`. `{{caseId}}` may be the case number or the id

### Add documents to a matter
`POST /api/cases/{{caseId}}/documents` · login: Family · success 201

Form-data: `files` (file)

Fields: `files` (up to 5 at a time, 20 per case)

Returns: The case's documents

### Open a document
`GET /api/files/{{fileId}}` · login: Family · success 200

Returns: The file itself. 404 if you may not see it

### Notifications
`GET /api/notifications` · login: Family · success 200

Returns: `[{id, type, title, message, createdAt, read, caseId}]`

### Mark one as read
`POST /api/notifications/{{notificationId}}/read` · login: Family · success 200

Returns: `{message}`

### Mark all as read
`POST /api/notifications/read-all` · login: Family · success 200

Returns: `{message}`

## 3a. Home visits

Uses `familyToken`. The team may also call `GET /api/cases/:ref/visit` with `staffToken`.

### Visit slots
`GET /api/visit-slots` · login: Family · success 200

Returns: `{slots, rules}`. `slots` are ISO times that can still be chosen. `rules` are the visit constants.

### Ask for a visit before registering a matter
`POST /api/visits` · login: Family · success 201

JSON: `lat`, `lng`, `accuracy`, `house`, `area`, `landmark`, `pinCode`, `slotStart`

Returns: `{id}`. 409 `visit_open` if such a visit is already open, `slot_gone` if the time can no longer be chosen. The Seva Sathi helps to register the matter during the visit.

### The open visit with no matter yet
`GET /api/visits/current` · login: Family · success 200

Returns: `{visit}`, the same fields as "One visit", or `{visit: null}`.

### One visit
`GET /api/visits/{{visitId}}` · login: Family · success 200

Returns: `{id, caseId, status, askAgain, slotStart, slotEnd, house, area, landmark, pinCode, address, sathiName, holdReason, familyLat, familyLng, steps, position, code, codeState}`. `caseId` is null until the matter is registered. `askAgain` is true when the visit was cancelled, or its time passed with nobody chosen. `position` is `{lat, lng, at}` only while the Seva Sathi is on the way. `code` is given to the family alone, only after arrival; `codeState` is `valid`, `expired` or `locked`. Nobody receives a phone number.

### Cancel a visit
`POST /api/visits/{{visitId}}/cancel` · login: Family · success 200

JSON: `{reason}`. Allowed until the Seva Sathi is on the way. A registered matter stays registered.

### A new code
`POST /api/visits/{{visitId}}/new-code` · login: Family · success 200

Returns `{made: true}`. Only while the Seva Sathi is at the door and the code is not yet verified. The old code stops working.

### Ask for a visit on a matter that already exists
`POST /api/cases/{{caseId}}/visit` · login: Family · success 201

JSON: `lat`, `lng`, `accuracy`, `house`, `area`, `landmark`, `pinCode`, `slotStart`

Returns: `{id}`. 409 `closed` if the matter is closed, `visit_open` if it already has a visit, `slot_gone` if the time can no longer be chosen. A visit whose time passed with nobody chosen is cancelled and replaced.

### The latest visit of a matter
`GET /api/cases/{{caseId}}/visit` · login: Family or team · success 200

Returns: the same fields as "One visit". 404 if the matter has no visit.

## 4. Website: register, log in, forgot PIN

Website flow: OTP (`purpose: register`) then register with a PIN; later log in with PIN. Each request saves the matching token.

### Verify OTP (registration and Forgot PIN)
`POST /api/auth/otp/verify` · login: - · success 200

```json
{ "phone": "{{advocatePhone}}", "code": "{{otp}}", "purpose": "register" }
```

Returns: `{proof, validMinutes}`. Send `proof` as `otpProof` in `/auth/register` within 60 minutes, for the same number. For Forgot PIN use `purpose` `reset_pin` and send it to `/auth/pin/reset`. A proof works once; a failed registration does not use it up. The apps use this, so a long form cannot outlive the SMS code. Sending the code itself as `otp` still works.

### Send OTP (register advocate)
`POST /api/auth/otp/send` · login: - · success 200

```json
{
  "phone": "{{advocatePhone}}",
  "purpose": "register",
  "role": "advocate"
}
```

Returns: `{message, resendAfterSeconds}`. 409 `exists` or `other_role` and no SMS when the number already has an account

### Register advocate
`POST /api/auth/register` · login: - · success 201

Form-data: `role`, `name`, `phone`, `state`, `district`, `pin`, `otp`, `agree`, `barState`, `enrollment`, `batchYear`, `idCard` (file)

Fields: Common fields plus `idCard` (Bar Council ID photo or PDF) and `agree` = true, both **required**. `barState`, `enrollment` and `batchYear` are optional. There is no minimum years of experience. The SMS code is checked before the file is stored, and it stays valid for a retry from the same phone until it expires if the upload or save fails.

Returns: `{token, user}`. Starts as `pending` until the team approves

### Send OTP (register volunteer)
`POST /api/auth/otp/send` · login: - · success 200

```json
{
  "phone": "{{volunteerPhone}}",
  "purpose": "register",
  "role": "volunteer"
}
```

Returns: `{message, resendAfterSeconds}`. 409 `exists` or `other_role` and no SMS when the number already has an account

### Register volunteer
`POST /api/auth/register` · login: - · success 201

Form-data: `role`, `name`, `phone`, `lat`, `lng`, `state`, `districtNames`, `pin`, `otp`, `agree`, `trainingLanguage`, `idKind`, `occupation`, `skills`, `hours`, `idCard` (file)

The app sends the phone's place (`lat`, `lng`) and no address. `state` and `districtNames` (`a; b`) are what the phone calls that place, used only to fill in the district for the team; both may be missing. `state` and `district` without a place are still accepted.

Fields: Common fields plus `agree` = true, `trainingLanguage` (`hi` or `en`), `idKind` (`aadhaar` or `driving_licence`) and `idCard` (Aadhaar or licence photo), all **required**; `occupation`, `skills` (`a; b`), `hours`. The SMS code is checked before the file is stored, and it stays valid for a retry from the same phone until it expires if the upload or save fails.

Returns: `{token, user}`. Starts as `pending` until the team approves

### Send OTP (register trainee)
`POST /api/auth/otp/send` · login: - · success 200

```json
{
  "phone": "{{traineePhone}}",
  "purpose": "register",
  "role": "trainee"
}
```

Returns: `{message, resendAfterSeconds}`. 409 `exists` or `other_role` and no SMS when the number already has an account

### Register trainee
`POST /api/auth/register` · login: - · success 201

```json
{
  "role": "trainee",
  "name": "{{traineeName}}",
  "phone": "{{traineePhone}}",
  "state": "Uttar Pradesh",
  "district": "Mathura",
  "pin": "{{pin}}",
  "otp": "{{otp}}",
  "college": "{{college}}",
  "course": "LLB",
  "trainingLanguage": "hi",
  "agree": true
}
```

Fields: `role`, `name`, `phone`, `state`, `district`, `pin` (PIN rules), `otp`, `source`; trainee also needs `college`, `course`, `trainingLanguage` (`hi` or `en`) and `agree` = true

Returns: `{token, phone, user, profile, hasPin}`. Starts as `pending` until the team approves

### Send OTP (forgot PIN)
`POST /api/auth/otp/send` · login: - · success 200

```json
{
  "phone": "{{familyPhone}}",
  "purpose": "reset_pin",
  "role": "client"
}
```

Returns: `{message, resendAfterSeconds}`. A number without an account in this `role` gets the same answer (and the same limits), but no SMS is sent

### Set new PIN
`POST /api/auth/pin/reset` · login: - · success 200

```json
{
  "role": "client",
  "phone": "{{familyPhone}}",
  "pin": "{{pin}}",
  "otp": "{{otp}}"
}
```

Fields: `role`, `phone`, `pin` (PIN rules), `otp`

Returns: `{message, token, phone, user, profile, hasPin}`: signed in with the new PIN. The old PIN stops working and every other session is signed out. An unknown number fails exactly like a wrong code (`otp_wrong`)

### Log in with PIN (family)
`POST /api/auth/login` · login: - · success 200

```json
{
  "role": "client",
  "phone": "{{familyPhone}}",
  "pin": "{{pin}}"
}
```

Fields: `role` (client/advocate/volunteer/trainee/staff), `phone`, `pin`

Returns: `{token, phone, user, profile, hasPin}`. An unknown number, another role, no PIN and a wrong PIN all give the same 401 `wrong` "Wrong mobile number or PIN". 5 wrong PINs lock for 15 minutes (429 `locked`)

## 5. Public website

No login.

### Website counters
`GET /api/public/stats` · login: - · success 200

Returns: `{cases, advocates, volunteers, trainees, families}`

### Help contacts
`GET /api/public/support` · login: - · success 200

Returns: `{phone, whatsapp}`. Each value is a 10-digit number from `SUPPORT_PHONE` or `SUPPORT_WHATSAPP`, or `null` when that setting is blank or not a valid mobile number

### Count a visit or click
`POST /api/public/track` · login: - · success 204

```json
{
  "event": "formopen",
  "src": "qr"
}
```

Fields: `event` (small letters, numbers, _), `src`

Returns: nothing (204)

### Contact form
`POST /api/public/leads` · login: - · success 201

```json
{
  "firstName": "{{familyName}}",
  "phone": "{{familyPhone}}",
  "message": "{{contactMessage}}",
  "page": "/contact"
}
```

Fields: `firstName`, `phone`; optional `lastName`, `email`, `message`, `page`

Returns: `{message}`

### Record a donation
`POST /api/public/donations` · login: - · success 201

```json
{
  "name": "{{donorName}}",
  "phone": "{{familyPhone}}",
  "state": "Uttar Pradesh",
  "amount": 251,
  "utr": "{{utr}}"
}
```

Fields: `name`, `phone`, `state`, `amount` (min 251), `utr` (12-22 letters/numbers), optional `email`

Returns: `{receipt}` with `receiptNo` like RF/2026/12/0001, `verified: false` until the team checks the bank. Repeated UTR gives 409 `dup_utr`

### Find a receipt
`GET /api/public/donations/receipt?receiptNo={{receiptNo}}&phone={{familyPhone}}` · login: - · success 200

Fields: `receiptNo`, `phone`

Returns: `{receipt}`

## 6. Team panel (staff)

First create your staff account once: `npm run make-admin -- <your number> "Your Name"`. Then set a 6-digit PIN with the first three requests.

### Send OTP (staff PIN)
`POST /api/auth/otp/send` · login: - · success 200

```json
{
  "phone": "{{staffPhone}}",
  "purpose": "reset_pin",
  "role": "staff"
}
```

Returns: `{message}`

### Set staff PIN (6 digits)
`POST /api/auth/pin/reset` · login: - · success 200

```json
{
  "role": "staff",
  "phone": "{{staffPhone}}",
  "pin": "{{staffPin}}",
  "otp": "{{otp}}"
}
```

Returns: `{message, token, phone, user, profile, hasPin}` (signed in). Exactly 6 digits, not a repeated digit or a straight run

### Staff log in
`POST /api/auth/login` · login: - · success 200

```json
{
  "role": "staff",
  "phone": "{{staffPhone}}",
  "pin": "{{staffPin}}"
}
```

Returns: `{token, phone, user, profile, hasPin}`

### Dashboard numbers
`GET /api/admin/stats` · login: Staff · success 200

Returns: `{totals, byStatus, bySource, districts, months, traffic}`. `totals` also has `newCases`, `casesWithoutSathi`, `newLeads`, `followUpsDue`, `pendingPayments`, `queuedMessages`. Test, deleted and closed records are left out of those new counts

### All cases
`GET /api/admin/cases?page=1&limit=50` · login: Staff · success 200

Fields: optional `status`, `districtId`, `state`, `district`, `unassigned=true`, `missing` (`advocate`, `volunteer` or `trainee`), `q`, `page`, `limit`

Returns: Cases with `assigned` and `totalCount`

### One case
`GET /api/admin/cases/{{caseId}}` · login: Staff · success 200

Returns: The staff case detail, plus relation, custody, jail, guardian, alternate phone, court level, close reason, test flag, `caseInfo.sensitive` from the matter type, current holder per role, past holders, and the latest intern review with its file

### Register a case for a family
`POST /api/admin/cases` · login: Staff · success 201

```json
{
  "name": "{{otherFamilyName}}",
  "phone": "{{otherFamilyPhone}}",
  "caseType": "{{caseType}}",
  "personInCustody": "{{personName}}",
  "state": "Uttar Pradesh",
  "district": "Mathura",
  "policeStation": "Kotwali",
  "description": "{{caseDescription}}",
  "source": "phone_call"
}
```

Fields: Same fields as Register a matter, plus `name`, `phone`, optional `leadId`. Accepts `documents` as form-data

Returns: `{id, caseId}`. The family can later register on the same number and see it. With `leadId`, the case is linked to that enquiry and the enquiry is marked registered, in the same save. If that mobile number already belongs to a person, their name and district stay as they are. A number that belongs to an advocate, Seva Sathi, intern or team member gets 409 `other_role`

### Members
`GET /api/admin/members?approval=pending` · login: Staff · success 200

Fields: optional `role`, `approval`, `districtId`, `state`, `district`, `sort` (`newest` or `fewest_cases`), `q`, `page`, `limit`

Returns: Members with `hasId`, `activeCases`, `idStatus` (`missing`, `waiting`, `accepted` or `rejected`). When no `role` is given, only advocates, Seva Sathis and interns are returned. Families are not in this list

### One member
`GET /api/admin/members/{{volunteerId}}` · login: Staff · success 200

Returns: `{user, profile, documents, consents, openCases}` in camelCase. `user` includes `teamNote` and `createdAt`. Documents include `fileName` and `fileType`. Open an ID photo with `/files/{fileId}`

### Add a member ID
`POST /api/admin/members/{{volunteerId}}/documents` · login: Staff · success 201

Fields: form-data `idCard` and `kind` (`bar_council_id`, `aadhaar`, `driving_licence`, `photo_id` or `college_id`). The kind must fit the role

Returns: The member, same as One member

### Check an ID document
`POST /api/admin/id-documents/{{documentId}}/review` · login: Staff · success 200

```json
{
  "status": "accepted"
}
```

Fields: `status` accepted/rejected, optional `last4`. `accepted` is refused when the document has no file (`id_required`)

Returns: `{id, status}`

### Approve advocate
`POST /api/admin/members/{{advocateId}}/approval` · login: Staff · success 200

```json
{
  "approval": "approved"
}
```

Fields: `approval` = approved/pending/rejected/suspended, optional `note`

Returns: `{user}`. Approval needs an accepted ID of the right kind (else 409 `id_required`). A Seva Sathi also needs the agreement (else 409 `agreement_required`). Reject and suspend need a note. Suspended members are signed out

### Approve volunteer
`POST /api/admin/members/{{volunteerId}}/approval` · login: Staff · success 200

```json
{
  "approval": "approved"
}
```

Fields: `approval` = approved/pending/rejected/suspended, optional `note`

Returns: `{user}`. Approval needs an accepted ID of the right kind (else 409 `id_required`). A Seva Sathi also needs the agreement (else 409 `agreement_required`). Reject and suspend need a note. Suspended members are signed out

### Approve trainee
`POST /api/admin/members/{{traineeId}}/approval` · login: Staff · success 200

```json
{
  "approval": "approved"
}
```

Fields: `approval` = approved/pending/rejected/suspended, optional `note`

Returns: `{user}`. Approval needs an accepted college ID (else 409 `id_required`). Reject and suspend need a note. Suspended members are signed out

### Issue Seva Sathi ID card
`POST /api/admin/members/{{volunteerId}}/id-card` · login: Staff · success 201

Returns: `{card: {idNo, issued, validTill}}`

### Change case details
`PATCH /api/admin/cases/{{caseId}}` · login: Staff · success 200

```json
{
  "status": "Under review",
  "teamNote": "Papers received",
  "traineeSummary": "Summary without names or numbers"
}
```

Fields: `status` (New, Under review, In progress, Hearing scheduled, Bail granted, Closed, Declined), `teamNote`, `traineeSummary`, `courtLevel`, `courtName`, `courtCaseNo`, `cnrNumber`, `closeReason`, `isTest`. `Advocate assigned` cannot be set by hand. Closed and Declined need `closeReason`. A summary with an Indian mobile number is refused (`summary_private`). An empty summary is refused while an intern holds the matter (`summary_required`)

Returns: The changed case

### Assign advocate / Seva Sathi / trainee
`PUT /api/admin/cases/{{caseId}}/assignment` · login: Staff · success 200

```json
{
  "advocateId": "{{advocateId}}",
  "volunteerId": "{{volunteerId}}",
  "traineeId": "{{traineeId}}",
  "shareContact": true
}
```

Fields: Send only what changes; `null` removes. A request touches only the roles it contains. `shareContact` = share phone numbers between family and advocate. No allotment on a Closed or Declined case (`case_closed`). An intern needs a summary (`summary_required`)

Returns: The case with `assigned`

### Check an intern review
`POST /api/admin/case-reviews/{{reviewId}}` · login: Staff · success 200

```json
{
  "status": "checked"
}
```

Fields: `status` = `checked` or `returned`. `note` is required when returning. A returned review notifies the intern with the case ID and the note only

Returns: `{id, status, note}`

### Home visits
`GET /api/admin/visits?view=waiting` · login: Team · success 200

`view`: `waiting` (nobody chosen yet), `confirmed`, `missed` (the time passed with nobody chosen), `hold`, `help` (a Seva Sathi asked for help), `done`. Also `page`, `limit`.

Returns: a list of `{id, caseId, status, slotStart, slotEnd, area, district, state, sensitive, sathiName, offers, totalCount}`.

### One home visit
`GET /api/admin/visits/{{visitId}}` · login: Team · success 200

Returns: the same with `caseRef, address, landmark, familyName, familyPhone, sathiId, sathiPhone, distanceKm, acceptedAt, startedAt, arrivedDistanceM, codeVerifiedAt, doneAt, papers, holdReason, note, missed, created, arrivalNote, alert, refusals` and `offers`: `[{id, name, phone, district, km, offeredAt, openCases}]`. Never the code.

### Nearest Seva Sathis for a visit
`GET /api/admin/visits/{{visitId}}/sathis` · login: Team · success 200

Returns up to 50 approved Seva Sathis: `[{id, name, km, locatedAt, openCases}]`, nearest first by where their phone last was. `km` is null when it was never read. The place itself is not returned.

### Confirm a Seva Sathi for a visit
`POST /api/admin/visits/{{visitId}}/confirm` · login: Team · success 200

JSON: `{accountId}`. Any approved Seva Sathi, whether they offered or not. A registered matter is allotted to the same person, with the family's number hidden. 409 `visit_expired`, `visit_locked`, `not_approved`, `case_closed`.

### A request for help was handled
`POST /api/admin/visits/{{visitId}}/help-handled` · login: Team · success 200

### Hold, resume or cancel a visit
`POST /api/admin/visits/{{visitId}}/hold` and `/cancel` with `{reason}`, `/resume` without a body · login: Team · success 200

Returns: the visit. The family and the Seva Sathi are told. Closing a matter cancels its visit. Rejecting or suspending a Seva Sathi frees their visits.

### Website enquiries
`GET /api/admin/leads?status=new` · login: Staff · success 200

Fields: optional `status`, `wants`, `state`, `district`, `due=true`, `q`, `page`, `limit`

Returns: Enquiries

### One enquiry
`GET /api/admin/leads/{{leadId}}` · login: Staff · success 200

Returns: The enquiry, with message, channel, follow-up date and decline reason

### Add an enquiry
`POST /api/admin/leads` · login: Staff · success 201

```json
{
  "channel": "call",
  "wants": "legal_help",
  "name": "{{otherFamilyName}}",
  "phone": "{{otherFamilyPhone}}",
  "message": "Called for help",
  "state": "Uttar Pradesh",
  "district": "Mathura"
}
```

Fields: `channel`, `wants`, optional `name`, `phone`, `message`, `state`, `district`

Returns: The new enquiry

### Update an enquiry
`PATCH /api/admin/leads/{{leadId}}` · login: Staff · success 200

```json
{
  "status": "contacted"
}
```

Fields: `status` (new, contacted, waiting_papers, registered, declined, closed), `declineReason` (required for declined), `nextFollowUp` (`YYYY-MM-DD`, or `null` to clear the date)

Returns: The enquiry

### Donations
`GET /api/admin/payments?status=pending` · login: Staff · success 200

Fields: optional `status`, `page`, `limit`

Returns: Payments

### Verify a donation
`POST /api/admin/payments/{{paymentId}}/verify` · login: Staff · success 200

```json
{
  "status": "verified"
}
```

Fields: `status` verified/failed/refunded, `note` required for failed and refunded. Allowed steps: pending to verified or failed, verified to refunded. Any other step is 409 `bad_state`. Check the UTR in the bank statement first

Returns: `{id, receiptNo, status}`

### WhatsApp messages to send
`GET /api/admin/outbox?status=queued` · login: Staff · success 200

Fields: optional `status`, `page`, `limit`

Returns: Messages with `totalCount`. People now marked `do_not_contact` are left out. Open the link, send from the foundation's WhatsApp, then mark sent

### Mark a message sent
`POST /api/admin/outbox/{{outboxId}}/sent` · login: Staff · success 200

Returns: `{id, status}`

### Mark a message not sent
`POST /api/admin/outbox/{{outboxId}}/failed` · login: Staff · success 200

Returns: `{id, status}`. Use this when the message was not sent

## 7. Advocate, Seva Sathi, trainee

Run after the team has approved and assigned them.

### My assigned cases
`GET /api/member/cases` · login: Advocate · success 200

Returns: `{pending, cases[]}`. Each case includes `allotment` (`offered` or `accepted`). A trainee gets only the cleaned summary; a Seva Sathi gets no name on sensitive matters. The list does not include another member's name

### Visits near a Seva Sathi
`POST /api/member/visits/nearby` · login: Seva Sathi (approved) · success 200

JSON: `lat`, `lng`, optional `km` (1 to 10, 4 if left out)

Returns: `{visits, rules}`. Each visit: `{id, caseId, km, slotStart, slotEnd, offered}`. `caseId` is null when no matter is registered yet. `km` is rounded to half a kilometre. No name, number, address or place. Sensitive matters are never listed. The place is the phone's own, read when the list opens; only the latest one is kept, for the team's nearest list. 409 `not_approved`.

### Offer to go, or take the offer back
`POST /api/member/visits/{{visitId}}/offer` · login: Seva Sathi (approved) · success 200

JSON: `lat`, `lng`. Only the rounded distance is saved, for the team. Returns: `{offered: true}`. 409 `visit_taken`, `visit_far`.

`POST /api/member/visits/{{visitId}}/withdraw` returns `{offered: false}`.

### My home visits
`GET /api/member/visits` and `GET /api/member/visits/{{visitId}}` · login: Seva Sathi (approved) · success 200

Returns: `{id, caseId, status, slotStart, slotEnd, address, landmark, lat, lng, familyName, leaveFrom, codeVerified, matterRegistered, positionEveryMs}`. Only visits the team confirmed for this person. Never a phone number or the code; no name on a sensitive matter.

### Leave, send position, arrive
`POST /api/member/visits/{{visitId}}/leave` · from 90 minutes before the visit. 409 `visit_early`, `visit_locked`.

`POST /api/member/visits/{{visitId}}/position` with `lat`, `lng` · every 10 seconds, only on the way. Only the latest is kept.

`POST /api/member/visits/{{visitId}}/arrive` with `lat`, `lng`, optional `reason` · Returns `{arrived, metres}`. Further than 150 m without a reason: `arrived` is false and nothing changes. Arriving makes the family's code.

### Check the family's code
`POST /api/member/visits/{{visitId}}/code` · login: Seva Sathi · success 200

JSON: `{code}` (6 digits). Returns `{verified: true}`, or `{verified: false, state, triesLeft}` with `state` `valid`, `locked` (5 wrong tries) or `expired` (15 minutes). No reply ever holds the code.

### Papers and details during a visit
Only after the family's code is right, and until the visit is finished. The matter must be registered (409 `matter_needed`): when the family registers one during the visit, it is linked by itself.

`GET /api/member/visits/{{visitId}}/papers` · Returns `{documents, details}`. `documents` are only those this Seva Sathi added.

`POST /api/member/visits/{{visitId}}/papers` · form-data `files` (up to 5 JPG/PNG/WEBP/HEIC/PDF, 5 MB each) · success 201

`PATCH /api/member/visits/{{visitId}}/details` · JSON, any of `policeStation`, `firNumber`, `sections`, `courtName`, `courtCaseNo`, `cnrNumber`, `nextDate`, `description`. An empty value is ignored, so nothing saved can be emptied.

### Finish a visit
`POST /api/member/visits/{{visitId}}/finish` · login: Seva Sathi · success 200

JSON: `{reason}`, needed only when no paper was added (422 `papers_reason`). After this the Seva Sathi can add or change nothing, and no longer gets the address.

### Cannot go, or need help
`POST /api/member/visits/{{visitId}}/cannot-go` with `{reason}` · until arrival. The visit goes back to the list.

`POST /api/member/visits/{{visitId}}/help` with optional `lat`, `lng` · shows on the team's home until handled.

### Accept or decline a matter
`POST /api/member/cases/{{caseId}}/response` · login: Advocate · success 200

```json
{
  "status": "accepted"
}
```

Fields: `status` = accepted or declined. Only while the allotment is `offered`

Returns: `{status}`

### Open an assigned case
`GET /api/cases/{{caseId}}` · login: Advocate · success 200

Returns: Same shape as the family view, limited by role. Includes `allotment`. A Seva Sathi and an intern get `advocate: null`

### Send a case update
`POST /api/cases/{{caseId}}/updates` · login: Advocate · success 201

Form-data: `type`, `hearingDate`, `note`, `files` (file)

Fields: `type` = hearing/order/bail/docs/general/closed; `hearingDate` (YYYY-MM-DD, required for hearing); otherwise a `note` or `files`. Staff may send `visibleToFamily=false`. An advocate must have accepted the matter first. Staff cannot send `closed` here; close the matter with `PATCH /admin/cases/:ref` and a `closeReason`

Returns: `{id, status}`. The family is notified and a WhatsApp message waits in the outbox

### Get my review
`GET /api/member/cases/{{caseId}}/review` · login: Intern · success 200

Returns: `{id, summary, status}` or empty fields if none yet

### Submit a review
`POST /api/member/cases/{{caseId}}/review` · login: Intern · success 201

Form-data: `summary`, optional `review` (file)

Fields: `summary` (no names or phone numbers). A file needs private storage

Returns: `{id, status}`

### Accept the Seva Sathi agreement
`POST /api/member/agreement` · login: Seva Sathi · success 200

JSON: `{agree: true}`. Returns `{agreed: true}`. For a Seva Sathi who came from the old app without it: `user.agreed` in `/auth/me` is false until then, and the team cannot approve them.

### Upload or replace my ID
`POST /api/member/id-document` · login: Seva Sathi · success 201

Form-data: `agree`, `idCard` (file)

Fields: `idCard`; Seva Sathi `agree`; advocate `enrollment`

Returns: `{user}`

### Verify a Seva Sathi card (QR)
`GET /api/public/id-cards/verify?cardNo={{cardNo}}` · login: - · success 200

Returns: `{found, card: {name, district, state, valid, validTill}}`

### Open an older Google Drive document
`GET /api/cases/{{caseId}}/drive-documents/{{driveFileId}}` · login: Advocate · success 200

Returns: The file. Only for cases registered before this backend, with the Google service account set (their ids start with `drive_` in `documents`; use the part after it)

### Log out
`POST /api/auth/logout` · login: Family · success 200

Returns: `{message}`

When the server cannot reach the database, including the first request after a short pause, it retries the connection and then answers 503 `{code: "database", message: "The server cannot reach the database. Please try again."}` The health check and send-code request use the same retry.

## Account deletion (required by Google Play)

- `POST /api/account/deletion-request` (signed in): records the request in the team's enquiries. Nothing is deleted automatically. Answers `202 { "requested": true }`.
- `GET|POST /account-deletion` (public web page, outside `/api`): the same request for someone without the app.

## Training, certificate and ID card

The plan (days, tests, pass mark, tries a day) is in `backend/src/config/training.ts`. Languages: hi, en, ur, pa, gu, mr, mai, bho, raj, bgc, hne, gbm. `trainingLanguage` in `/auth/register` takes the same codes.

Seva Sathi or intern (also while waiting for approval):

- `GET /api/member/training`: every day and test with its state, and `certificate` and `card` once the training is complete **and** the member is approved. Both are given automatically, once.
- `GET /api/member/training/days/:day`: today's video, or one already finished. Otherwise 409 `training_locked`.
- `POST /api/member/training/days/:day/progress` `{position}`: send every 15 seconds while the video plays. The answer `{watchedSeconds, done}` is the place the server accepts. It moves no faster than the clock, so skipping gains nothing. `done` at 95%.
- `POST /api/member/training/tests/:no/start`: `{attemptId, questions}` without the answers. 409 `test_not_ready` until one language has 5 questions, 409 `test_limit` after 3 tries in a day.
- `POST /api/member/training/attempts/:id` `{answers: {questionId: optionIndex}}`: `{score, total, passed, training}`.
- `GET|POST /api/member/photo`: the photo printed on the ID card (form-data file `photo`).

Team:

- `GET /api/admin/training?role=volunteer|trainee`
- `POST /api/admin/training/videos` `{role, day, language, title, link, durationSeconds, state?, district?}`: replaces the video already set for that day, language and district.
- `POST /api/admin/training/questions` `{role, testNo, language, question, options, answer}`: `answer` counts from 0.
- `POST /api/admin/training/videos/:id/remove`, `POST /api/admin/training/questions/:id/remove`: switched off, never deleted.

Public page outside `/api`: `GET /verify/RF-VOL-0001` or `/verify/RF-CERT-VOL-00001`, opened by the QR code.
