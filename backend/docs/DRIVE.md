# Uploads in Google Drive

New ID cards and case documents are saved in the foundation's Google Drive. The database keeps the
file ID and the view link (`files.storage = 'drive'`, `files.drive_url`). Files saved earlier in Neon
Object Storage stay there and still open.

## One-time setup

1. In [Google Cloud Console](https://console.cloud.google.com), signed in with the foundation's Google
   account, create a project and enable **Google Drive API**.
2. Under **Google Auth Platform** (OAuth consent screen): audience **External**, then **Publish app**
   so the status is "In production". In "Testing" the sign-in stops working after 7 days.
3. **Clients → Create client → Desktop app**, then **Download JSON**. Do not commit or send this file.
4. In `backend/`:

```
npm run drive:setup -- "C:\path\to\client_secret_xxx.json"
npm run migrate
npm run dev
```

Sign in with the same Google account and press Allow. `GET /api/health/ready` should show
`"fileStorage": true` and `"storageProvider": "drive"`. Then delete the downloaded JSON file.

## Notes

- The app can see only the files and folders it created (scope `drive.file`).
- Files are private. Share the folder **Rihai App Uploads - TEST** only with team members who verify
  documents. Never use "Anyone with the link": these are ID cards and case papers.
- To go back, set `FILE_STORAGE=neon` in `.env`.

## Keeping the old app's Sheet in step

While both apps are in use, the backend can share members with the old Google Sheet:

1. In the same Google Cloud project, enable **Google Sheets API**.
2. Run `npm run drive:setup` again and press Allow. This now also asks to read and edit Google Sheets.
3. In `.env` set `SHEET_ID=` to the ID in the Sheet's address, then restart `npm run dev`.

A sign-up or new PIN in the new app is written to the Sheet, and a member who signed up in the old app
is copied over at their first sign-in. PINs are stored only as hashes. A PIN changed in the old app
after that copy is not picked up: use **Forgot PIN** in the new app.
Their matters are copied each time a family signs in. This goes one way: a matter registered in the new app
is not added to the Sheet.
This writes to whichever Sheet `SHEET_ID` names, including the live one.
Until OTP is set up, a PIN already in the Sheet is never changed; new members are still added.

## Bringing everyone over from the old app

```
npm run import:sheet              shows what would be copied, saves nothing
npm run import:sheet -- --save    copies it
```

- It uses the database in `DATABASE_URL` and prints its host first. Check it before saving.
- It can run again and again. Only what is missing is added; nothing already in the new app is changed,
  and the Sheet is only read.
- Members keep their mobile number, PIN, approval, ID photo and sign-up date. Matters keep their number, date,
  status, updates and the link to their papers.
- If the new app has already given a matter's number to another matter, it gets a new number and the old one
  is kept in `old_case_code`.
- People who already had several roles keep them. A second role taken in the old app from 26 December 2026 is not copied.
- The report has counts and row codes only. Rows left out are listed with the reason.
- Papers of old matters open only when `GOOGLE_SERVICE_ACCOUNT_EMAIL` and `GOOGLE_PRIVATE_KEY` are set.
