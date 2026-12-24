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
