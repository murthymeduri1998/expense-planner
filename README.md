# Expense Planner V4
- IndexedDB is the primary local database.
- Google Sheets is the shared cloud sync layer.
- Merge-first sync; sync never clears local logs.
- Permanent transaction IDs and server-side upsert.
- First connection reads cloud before merging.
- Each device stores a connection ID/device ID locally.
- Settings shows connection state and allows removing it.
- Automatic sync every 2 minutes while open.
- Manual Sync Now and CSV export.

## Google Apps Script
Create/open a Google Sheet -> Extensions -> Apps Script -> replace code with Code.gs -> run setup once -> Deploy as Web app -> Execute as Me -> Who has access: Anyone -> copy /exec URL.

## GitHub Pages
Upload index.html, styles.css, app.js, manifest.json, icon.svg. Enable Settings -> Pages -> Deploy from branch -> main -> /(root).

Important: this remains a personal prototype. A public multi-user product should use authenticated accounts and a proper backend.
