# Performance & Accessibility Report — 2026-10-27

**Method.** Production build (`next build` + `next start`) on a developer laptop, Chrome headless, Lighthouse (latest via `npx`),
against the real API and the Docker MySQL. Mobile = Lighthouse default (simulated slow 4G, 4x CPU slowdown); desktop = `--preset=desktop`.
Mobile runs are the **median of 3** (single runs varied by up to ±10 points); desktop is a single run.
Accessibility is additionally covered by axe-core (WCAG 2.0/2.1/2.2 A+AA rules) in Playwright (`frontend/e2e/a11y.spec.ts`).

## Final scores

| Page | Mobile perf | Desktop perf | Accessibility | Best practices | SEO |
| --- | --- | --- | --- | --- | --- |
| `/` | 87 | 100 | 100 | 100 | 100 |
| `/properties` | 83 | 99 | 100 | 100 | 100 |
| `/properties/<detail>` | 87 | 100 | 100 | 100 | 100 |
| `/contact` | 87 | 100 | 100 | 100 | 100 |
| `/blog` | 87 | 100 | 100 | 100 | 100 |

Mobile LCP (simulated) 3.1–3.5 s, TBT 235–345 ms, CLS ≤ 0.014. Desktop LCP 0.7–0.9 s, TBT ≤ 110 ms, CLS ≈ 0.
**The 90+ target is met for Accessibility, Best Practices and SEO on every page and for desktop performance, but NOT for mobile performance (83–87).**

Why mobile is below 90: Lighthouse's simulated throttling is deliberately pessimistic. For `/contact` the *observed* (unthrottled-model)
LCP is ≈ 1.5 s (10 ms server response + ~1.45 s render), but the simulated figure is 3.1 s. Remaining cost is the shared React/Next
runtime parse and hydration under a 4x CPU slowdown (≈ 100 kB of shared JS). No single heavy resource remains. Further gains would need
architectural changes (fewer client components, dropping framer-motion from the public shell, partial prerendering) and are not done.
These are lab scores from one machine; real-user performance on the VPS (with HTTP/2, gzip, CDN-less static caching) must be measured
after deployment (e.g. PageSpeed Insights on the live URL, Search Console Core Web Vitals after real traffic).

## What the audits found and what was fixed

| Finding | Fix |
| --- | --- |
| Property cards: link accessible name ("View …") did not contain its visible text (WCAG 2.5.3) | Removed the `aria-label`; the name now comes from the card content |
| Error text, destructive badges: red `#ef4444` ≈ 3.8:1 (fails 4.5:1) | `--destructive` darkened to `hsl(0 72% 45%)` ≈ 5.6:1 |
| Gold text on light backgrounds ≈ 4.1:1 | `gold.dark` darkened to `#7A5C28` ≈ 6.2:1 (it is only used as text) |
| Listing page jumped from `h1` to `h3` card headings | `PropertyCard` takes `headingLevel` (2 under a page h1, 3 under a section h2) |
| Console 404 on every page | Added `app/icon.svg` favicon |
| `/properties`, `/blog` meta description streamed into `<body>` for ordinary browsers (Next.js streaming metadata) | Static metadata for listing pages; `htmlLimitedBots: /.*/` so `<head>` metadata is served to every client; test added |
| Filtered/paginated listing URLs relied on a `<meta robots>` that streamed late | `X-Robots-Tag: noindex, follow` via `src/middleware.ts` for any `/properties` or `/blog` URL with query parameters |
| Home hero invisible until JS hydrated (JS entrance animation) delaying first paint | Hero uses a CSS animation (respects `prefers-reduced-motion`); below-the-fold reveals still use framer-motion |
| framer-motion fully in the initial bundle | `LazyMotion` + `m` components; home first-load JS 158 kB → 134 kB; mobile home score 67 → 87 |

Before/after (mobile, single run): home 67 → 88, `/properties` 88 → 85 (noise; median 83), accessibility 99–100 → 100, best practices 96 → 100.

## axe-core coverage (all pass, 0 violations)

Home, listings, listing with filters, property detail, blog index, contact, staff login, mobile menu open, contact form with validation
errors showing, and all nine admin screens (dashboard, properties, new property, leads, appointments, blog, new article, master data, staff).

## Not covered / manual follow-up

Automated tools find roughly a third of accessibility problems. Still to do by a person: keyboard-only walkthrough of every flow, screen-reader
pass (NVDA/VoiceOver), zoom to 200–400%, text-spacing and reduced-motion checks, focus order in the gallery, lead detail, appointments and
property editor screens with data loaded, article/property pages with real photos (alt text quality), and Urdu/RTL content if added later.
Also not measured: Firefox/Safari, slow real devices, TTFB under production load, the admin panel's Lighthouse scores, and any page that
requires seeded data not present here (city landing pages do not exist).
