# Expense Planner V4.1

## What changed
- The Apps Script endpoint is built into the frontend.
- Users no longer enter the Apps Script URL on every device.
- The first device connects a Google Sheet.
- The backend stores that shared Sheet ID.
- Other devices automatically discover the same connection.
- Devices are registered with last-seen timestamps.
- Sync is merge-first and does not clear existing transactions.
- Removing a device disconnects only that device; cloud data stays intact.

## Apps Script endpoint
https://script.google.com/macros/s/AKfycby00swQ-oSPEPW4aWnyL-jf_suo_XQaSGCZ50T0KgAePXx8a4V95iSUO9VRO0NymqEopQ/exec

## Deployment
1. Replace the existing Apps Script `Code.gs` with the V4.1 `Code.gs`.
2. Deploy as Web app.
3. Execute as the Google account that owns/has access to the Expense Planner Sheet.
4. Who has access: Anyone.
5. Authorize Google Sheets access when prompted.
6. Keep the `/exec` URL unchanged if possible.

## GitHub
Upload the frontend files only:
- index.html
- styles.css
- app.js
- manifest.json
- icon.svg
- README.md

Keep `Code.gs` in Google Apps Script, not GitHub.
