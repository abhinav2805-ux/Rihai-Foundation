# Rihai Foundation app: tasks

`[x]` done and tested `[~]` built, waiting for test `[ ]` not started

One subtask, one branch (see `AGENTS.md`). Mark `[x]` only after the owner says it works.

## 1. Family registration and PIN sign-in (`feature/auth-pin`)

- [~] Registration, PIN setup, PIN sign-in, forgot PIN (commit `3cb845c`, not pushed)
- [x] Family sign-in tested in the browser
- [ ] Test on a phone, including state and district in Edit profile and New case
- [ ] Code review after the branch is pushed

## 2. Advocate, Seva Sathi and intern registration

- [ ] Private file storage set up and one upload tested (needed for ID uploads). Skipped: `GET /api/health/ready` reports `fileStorage: false`. `backend/.env` has the access keys under `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`, but the server reads `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY`.
- [~] `feature/26-advocate-registration`: details, Bar Council ID upload, PIN (no minimum years of experience). The screen no longer says there is no minimum (`feature/33-advocate-copy`). Upload still needs private file storage.
- [~] `feature/27-sathi-registration`: fourth role choice, details, Aadhaar or driving licence upload, agreement tick, training language, PIN. Upload still needs the missing `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` in `backend/.env`.
- [~] `feature/05-intern-registration`: details, training language, PIN
- [~] `feature/06-approval-status`: "waiting for approval" screen. WhatsApp channel link skipped: the link was not provided.

## 3. Fixes in the family screens

- [~] Show the case type name, not its code (`feature/07-case-type-name`)
- [~] Remove "Advocate appointed" and "verified advocates" wording (`feature/08-advocate-wording`)
- [~] Police station required for criminal matters only (`feature/09-police-station`)
- [~] Rename the "Family" choice to case registration (`feature/10-case-registration-label`)
- [~] Help screen: call and WhatsApp buttons, with the numbers from `SUPPORT_PHONE` and `SUPPORT_WHATSAPP` (`feature/29-help-contact`). Buttons stay hidden until those values are set.
- [ ] Shrink photos before upload (limit is 5 MB). Skipped: this needs a new package, and packages are added only after approval.
- [~] Keep attached files in a saved draft (`feature/13-draft-files`). On the phone, chosen files are copied into app storage. In the browser, a reload cannot restore the files.
- [~] Setting to change WhatsApp updates (`feature/14-whatsapp-setting`)
- [~] Optional court name, case number, CNR and next date (`feature/15-court-fields`)
- [~] Next date uses a date picker showing DD-MM-YYYY (`feature/30-date-picker`)
- [~] Date picker fits a small screen, columns scroll, and only today or later can be chosen (`feature/31-date-picker-fit`)
- [ ] Rewrite the payments section of the terms. Skipped: the new wording was not provided.
- [~] Fix the lint error in `onboarding.tsx` (`feature/17-onboarding-lint`)
- [~] Use `mobile/assets/images/rihai-logo.png` everywhere the old logo appears, including app icon, splash and favicon (`feature/34-rihai-logo`). The app icon has a solid black background.
- [~] Log-out message must mention mobile number and PIN (`feature/19-logout-message`)
- [~] Remove "Voice recordings" from the privacy screen until that feature exists (`feature/20-privacy-voice`)
- [~] Retry and show a clear message when the server cannot reach the database (`feature/21-database-retry`)
- [~] First request after a short pause no longer fails while the next one works (`feature/32-database-idle`)

## 4. Team panel and alerts

- [ ] Alert the team for every new matter
- [ ] Leads and matters by district, with allotment by case ID
- [ ] ID checks and approvals
- [ ] WhatsApp queue and donations
- [ ] Counts of matters, advocates, volunteers and trainees

## 5. Screens for each role

- [~] Advocate: assigned matters, accept or decline, send updates (`feature/22-advocate-screens`)
- [~] Seva Sathi: assigned matters (`feature/23-sathi-screens`)
- [~] Intern: matters and review upload (`feature/24-intern-screens`). A written review can be submitted. A review file needs private file storage, which is still off.

## 6. Hindi

- [~] Translate the remaining screens (`feature/25-hindi`). Terms section bodies stay in English until the foundation supplies Hindi legal text.
- [~] Language switch on every screen except language selection (`feature/35-language-switch`). One tap changes Hindi and English and keeps typed, selected and uploaded values.
- [~] Compact role cards, pinned form buttons, language pill, and welcome layout on short screens (`feature/mobile-ui-polish`).

## 7. New features

- [ ] Phone notification with the foundation logo when a matter is assigned
- [ ] Training: Seva Sathi 15 days of video, certificate on day 16
- [ ] Training: interns 27 days, a test every 8th day
- [ ] A video cannot be skipped until 95% is watched; videos set by district
- [ ] Seva Sathi ID card, only after training
- [ ] Visit booking: hourly slots, at least 3 hours ahead, ending by 6 pm
- [ ] In-app calling and recording, with personal numbers hidden
- [ ] Voice input and section suggestions
- [ ] New look (Fibe-style colours, phoenix logo)

## 8. Before release

- [ ] PIN lock must not reveal that a number is registered
- [ ] Forgot PIN must take the same time for known and unknown numbers
- [ ] Account deletion in the app and on a web page
- [ ] Full privacy policy and final terms
- [ ] Retry and offline view for weak networks
- [ ] Test server without real people's records
- [ ] Server on HTTPS, Android package name, release build
- [ ] Deployment day, only when the owner says: run migrations, import the Sheet again, switch
