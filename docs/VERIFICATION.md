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

---

# Playwright E2E — 2026-10-27

Run: `npm run test:e2e` (frontend workspace). Uses installed Chrome, real Next.js + Express + Docker MySQL (3307). 43 tests, 1 worker, **43 passed (1.3 min)**.
Isolation: each role runs in its own browser context with a per-run `x-test-client-ip` header (accepted only outside production) so rate limits never collide; all data is prefixed "E2E"; the created property is archived by the test itself. Leads/appointments created by tests remain (labelled E2E) because the API has no hard delete.

**Specs**
- `main-flow.spec.ts` (17 serial steps): admin login → reload keeps session → create draft via UI → publish blocked without image → upload image (preview/cover) → fake image rejected → publish → visitor finds via price filter → detail data/JSON-LD/image → inquiry (validation + reference) → viewing request → CRM lead assigned to agent → agent works lead (role-aware nav, cannot reassign) → admin confirms viewing → mark Sold shows publicly → archive removes it (404) → logout and route protection.
- `resilience.spec.ts` (26): home/search, empty state, noindex on filters, 404 page, sitemap/robots, broken-image fallback, network-failure on inquiry, duplicate submissions, wrong password, 5 protected-route redirects, no tokens in web storage + httpOnly cookie, backend outage on login with recovery, concurrent refresh, API 401s, 375px overflow on 6 pages, mobile nav, mobile admin sidebar.

**Product bugs found by the suite and fixed**
1. `api.post` sent no access token → every admin POST from the UI (create property/blog/master data/staff, log a lead note) failed with 401. Earlier manual checks missed it because they used the API directly.
2. Detail pages stayed publicly visible after archive/unpublish: Next caches only 200 responses, so a cached 200 was served indefinitely once the API returned 404. Detail fetches now bypass the data cache (`serverGet(..., { fresh: true })`).
3. Image fallback never appeared for images that failed before React hydrated; Media now checks on mount.
4. Toasts (top-right) covered admin header buttons such as Publish; moved to bottom-right.
5. No UI to change availability (Sold/Rented); added to the property editor.
Also: CORS now allows `X-Test-Client-IP` outside production only.

**Not covered**: Firefox/Safari, Lighthouse/axe accessibility audit, admin pages other than those in the flow at mobile width, file-upload size limit, email delivery (dev mode logs only).
