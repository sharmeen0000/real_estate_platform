# Verification log — 2026-10-27

Environment: Docker MySQL (`apexestates_mysql`, host port 3307, `realestate_db`), backend on :5000, `next start` on :3000. XAMPP/3306 untouched. No migrations applied, no seed re-run.
Method: scripted API run + manual browser checks in the in-app browser. Test data is prefixed "QA" (one property, 4 leads, 1 appointment); the QA property was archived afterwards.

| # | Check | Result | Evidence |
| --- | --- | --- | --- |
| 1 | Homepage renders at :3000 with DB data | ✅ | Featured listings, categories, cities from API |
| 2 | Admin login OK; wrong password errors | ✅ | UI shows "Invalid email or password"; correct login → /admin |
| 3 | Dashboard shows real metrics | ✅ | Counts, lead pipeline, recent activity from MySQL |
| 4 | Create draft property | ✅ (API) | Draft not visible publicly (404) |
| 5 | Image upload/preview/save | ✅ | Fake file rejected; real JPEG → 3 WebP sizes; thumbnails load in admin UI |
| 6 | Publish → public | ✅ | Publish blocked without image; after upload, public detail 200 |
| 7 | Search/filter finds it | ✅ (API) | Price filter returned the QA property |
| 8 | Detail page images/price/info | ✅ | Title, PKR 5.5 Crore, 4 bd/3 ba, gallery, status badge |
| 9 | Inquiry + success confirmation | ✅ | UI: validation on empty form; success with reference LD-327516; duplicate within 10 min handled; invalid payload → field errors |
| 10 | Lead visible in admin | ✅ | Appears in Leads, auto-assigned to listing agent |
| 11 | Assign, status, notes | ✅ (API) | Admin assigned; agent changed status and logged call; agent assign/archive → 403 |
| 12 | Appointment request → admin | ✅ (API) | Created; past date rejected; admin confirmed |
| 13 | Logout blocks admin | ✅ | UI Sign out → /admin/login; /admin/leads redirects; refresh after logout rejected; API 401 without token |
| 14 | Mobile (375px) | ✅ with fix | Home page overflowed (552px) → fixed with `grid-cols-1`; no overflow on home, listings, detail, contact, login; mobile menu opens |
| 15 | Refresh / backend-down recovery | ✅ | Reload keeps session (cookie refresh); backend down → listings show error, login shows "Cannot reach the server"; recovers when backend returns |

## Not covered
Admin panel pages at mobile width, lead-detail and appointments screens clicked through in the UI (exercised via API), 4, 7, 11, 12 done via API rather than UI clicks, cross-browser, Lighthouse/accessibility audit, automated test suite.
