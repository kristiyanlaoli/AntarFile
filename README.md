# Antarfile v2 — Google Drive
Minimal website hosted by Vercel, using your personal Drive. No Blob or database. Password login retained. Files are tagged with appProperties, stored in My Drive, listed automatically. Google Drive link becomes accessible to anyone with the link on first download; people who receive the link can bypass site login. Delete permanently removes the file. Existing Blob files are NOT migrated.

## 1. Google Cloud (one time)
1. https://console.cloud.google.com/ — create a project, enable Google Drive API.
2. Google Auth Platform: Branding, Audience (External), Data Access: add `https://www.googleapis.com/auth/drive.file`. Use your own account. Publish to Production if appropriate; Testing refresh tokens expire after 7 days. If testing, add your own email to test users.
3. Clients > Create client > Desktop app. Download JSON as `credentials.json` (do not commit).
4. On your PC, Node.js >=20.9, run `npm run google:setup -- credentials.json`. Open the printed URL, authorize your own Google account. The script creates `.google-env.local` with three secrets. Never share them.

## 2. Vercel
Replace the old project source with this folder (keep your existing Vercel project/domain). `npm install`, then `npx vercel` and link to existing project. In Settings > Environment Variables, set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN` from `.google-env.local`; retain `SITE_PASSWORD` (choose strong password) and `SESSION_SECRET` (random long secret). Set Production/Preview as needed. Deploy `npx vercel --prod`. Blob variables no longer used. Disconnect Blob only after backing up existing files.

Local test: copy `.env.example` to `.env.local`, fill all five values, `npm run dev`.

## 3. Notes
- Uploads use direct browser PUT to a Google resumable session; progress shown, no file data routed through Vercel. This version uses one PUT per file, not automatic chunk retry or resume after closing browser. Keep tab open. CORS/live upload must be tested with your actual deployment.
- 15 GB consumer storage shared across Drive, Gmail, Photos; actual free space controls size. Google may impose bandwidth/download limits or show a confirmation page for large/unscannable files.
- Drive scope `drive.file` limits access to files created/authorized by this app; only files tagged by Antarfile appear. No full Drive access needed. Anyone-with-link sharing is set only when Download is first clicked. Do not use for sensitive files if link sharing is unacceptable.
- OAuth tokens stay server side. Only a file-specific upload session URL is returned. Password is shared among users; anyone logged in can upload/delete. No brute-force rate limiter in this version; use a strong password and trusted users only.
- If OAuth returns invalid_grant, check Testing status and renew refresh token. If browser upload fails with CORS, check browser network and Vercel logs; direct Google integration has not been live-tested here.
