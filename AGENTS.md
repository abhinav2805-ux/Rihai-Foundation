# Rihai Foundation app: rules for AI agents

Follow these rules in every task in this project.

## Project

- `mobile/`: the app (Expo, React Native, TypeScript, expo-router, NativeWind).
- `backend/`: the API (Express, TypeScript, PostgreSQL on Neon).
- `design/`: screen designs.
- Check versions in `package.json` and read the docs for those versions before using a library API.
- The live website and app (rihaifoundation.com/app, which saves to a Google Sheet) is a separate system. Do not change it or connect this project to it.
- This new app is deployed only when the owner says it is ready.

## How to work

- Build one page or feature at a time.
- Read the existing code first. Then list the subtasks and your plan, and wait for approval.
- Change only what the current subtask needs.
- Ask before adding or upgrading a package.
- Say clearly what you tested and what you did not test.
- Never run `npm run reset-project`.

## Git

1. Never commit, merge or push to `main`.
2. Each subtask gets its own branch, made from the previous subtask's branch.
3. Name branches `feature/NN-short-name`, starting at `02`. The first one starts from `feature/auth-pin`.
4. When a subtask is finished, run the typechecks, commit only that subtask's files, and explain how to test it.
   - Backend: `cd backend && npm run typecheck`
   - App: `cd mobile && npx tsc --noEmit`
5. After committing a subtask, continue to the next one on a new branch without waiting.
6. If something from an earlier subtask is wrong, fix it on the latest branch with a new commit. Do not rewrite old commits.
7. Add files by name. Do not use `git add .`
8. Do not push unless asked.

## Code

- Nothing hardcoded. Screen text goes in `mobile/src/i18n/en.ts` and `hi.ts`, always both. Lists come from the server. Settings come from `.env`. Fixed values go in constants files.
- No mock, fake or dummy data.
- Every screen handles loading, error and empty states.
- The server validates all input. Checks in the app are only for convenience.
- When the API changes, update `backend/docs/API.md` and the Postman collection.
- Change the database only with a new migration. Never edit a migration that has already run.

## Security and data

- The Neon `test` branch holds real people's records. Use only your own test accounts. Never print, log or copy personal data.
- Never put passwords, keys or connection strings in code, chat or commits. `.env` files are never committed.
- Never store or log a PIN or an SMS code. The session token is kept only in SecureStore.
- The OTP bypass is for local development only. Never commit it.
- Ask before deleting any data.

## Product rules

- There are four kinds of registration: family (to register a case), advocate, Seva Sathi (field volunteer) and intern (law student).
- Keep advocates, Seva Sathis and interns completely separate. They register separately and are not introduced to one another.
- Everyone sets their own PIN. Forgot PIN works by SMS to their own mobile. The team never sends PINs.
- A Seva Sathi must upload an Aadhaar card or driving licence.
- Case IDs look like `UP-MTH-26-0001` (state, district, year, serial). No "RF" prefix, and no advocate, Seva Sathi or intern name next to the ID.
- The foundation does not appoint or fix a lawyer. It can only arrange a discussion with an advocate. Do not write anything that says otherwise.
- Do not mention 80G or 12A anywhere until the foundation has received them.
