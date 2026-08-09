# Expense Planner V1 — Google Sheets edition

## Architecture
GitHub Pages hosts the PWA. Google Apps Script provides a small API. A private Google Sheet stores transactions. The iPhone keeps a local copy for offline use.

## Files
- `index.html`, `styles.css`, `app.js`, `manifest.json`, `icon.svg` — PWA
- `Code.gs` — Google Apps Script API backend

## Google Sheet setup
1. Create a Google Sheet in your Google Drive.
2. Open Extensions → Apps Script.
3. Replace the default code with `Code.gs`.
4. Save.
5. Run `setup()` once and authorize it.
6. Deploy → New deployment → Web app.
7. Execute as: Me.
8. Who has access: Anyone.
9. Copy the `/exec` URL.
10. In the PWA tap the top-right menu → Cloud sync → paste the URL → Save & sync.

### Important
For a personal prototype, this is practical. The Web App endpoint is intentionally simple. Before using it for sensitive financial data or sharing it with other users, add proper authentication/authorization and stricter validation.

## GitHub Pages
Create a repository, upload the PWA files (not `Code.gs` if you prefer keeping backend separate), then:
Settings → Pages → Deploy from branch → main → /(root) → Save.

Open the generated HTTPS URL in Safari → Share → Add to Home Screen.

## Current behavior
- Local copy is saved immediately.
- If a Google Apps Script URL is configured, new transactions are pushed to the Sheet.
- Sync can pull transactions back to the phone.
