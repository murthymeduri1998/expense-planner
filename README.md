# Expense Planner V2

## What changed
- Real working hamburger menu / side drawer
- Dashboard redesigned for mobile
- Bottom navigation with working views
- Separate Transactions, Budget Planner, Reports and Settings pages
- Google Sheets connection moved to Settings
- Local storage + Google Sheets sync
- Duplicate transaction protection in Apps Script
- CSV export
- Budget editing
- Category budget editing
- Alerts
- Cleaner expense-entry screen
- PWA metadata

## GitHub Pages
Upload only:
index.html
styles.css
app.js
manifest.json
icon.svg

Then GitHub -> Settings -> Pages -> Deploy from branch -> main -> /(root).

## Google Sheets
Keep Code.gs in Apps Script:
1. Create a Google Sheet.
2. Extensions -> Apps Script.
3. Paste Code.gs.
4. Run setup once and authorize.
5. Deploy -> New deployment -> Web app.
6. Execute as: Me.
7. Who has access: Anyone.
8. Copy the /exec URL.
9. In the app: Settings -> Google Sheets sync -> Configure.

Important: this is still a personal prototype. Before using it for highly sensitive financial information or sharing it with other users, add authentication/authorization and stronger server-side validation.
