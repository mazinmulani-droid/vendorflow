# Onramp — Progress

Deadline: **30 Nov 2026, 11:59 PM IST**

| Phase | Name | Status |
|---|---|---|
| — | Planning & architecture | ✅ Done (29 Nov), approved |
| 0 | Project setup & first deploy | ✅ Done (29 Nov) — live now at https://onramp-vendors.vercel.app |
| 1 | Validation engine + unit tests | ✅ Done (29 Nov) |
| 2 | Data layer & intake API | ✅ Done (29 Nov) |
| 3 | Pipeline runner & streaming run API | ✅ Done and tested on the live site (29 Nov) |
| 4 | Submission form & live run view (happy path E2E) | ✅ Done (29 Nov) |
| 5 | Dashboard, run history, rules page | ✅ Done (29 Nov) |
| 6 | Edge cases, samples, seed, production acceptance | ✅ Done (29 Nov) — **build complete** |
| 7 | Polish, README, demo video | 🟨 Polish done and deployed. Demo video and submission still to do |

## Phase 0 exit checklist

- [x] Next.js app (App Router, JavaScript, Tailwind) runs locally
- [x] `npm test`, `npm run lint`, `npm run build` pass
- [x] `supabase/schema.sql` runs cleanly (twice) on a temporary local Postgres
- [x] Local Git repository with first commit
- [x] Supabase project created and `schema.sql` run
- [x] `.env.local` filled in and `npm run check:setup` passes
- [x] Private GitHub repository `mazinmulani-droid/vendorflow` created and code pushed
- [x] Vercel deployment loads and shows Database "Ready"

All Phase 0 items are complete. Phase 1 starts when the owner approves it.

## Log

### 29 Nov 2026 — Planning
- Read the full Candidate Guide (7 pages) and mapped every requirement (PROJECT_PLAN.md §1).
- Created plan, rules, acceptance tests, database schema, CLAUDE.md.

### 29 Nov 2026 — Phase 0 (local part)
Done:
- Scaffolded Next.js 16.4.6, React 19, Tailwind 4; added Supabase client and Vitest.
- Added the owner's `design.md` and applied it to a shell: header, footer, home page, two honest "not built yet" pages.
- Added `GET /api/health`, `npm run check:setup`, `.env.example`, README setup steps.
- Made `schema.sql` safe to re-run and added explicit table grants for the server role.

Test results:
- Vitest: 13 of 13 passed (3 files). ESLint: no problems. Production build: passed.
- Schema on temporary Postgres (PGlite, with stand-ins for Supabase roles and storage): both runs OK, server role can write, anonymous read blocked, bucket private.
- `check:setup` against a local stand-in: passes when everything exists, names a missing table, and fails clearly with no `.env.local`.
- Browser (local dev): home page loads, health shows "Not configured", links work, no console errors, no sideways scroll at 375px.

Changes from the plan:
- `NEXT_PUBLIC_SUPABASE_URL` renamed to `SUPABASE_URL` (only the server uses it).
- The template's Cache Components option is switched off to keep data loading simple.
- `lib/supabase/server.js` was created now (planned for Phase 2) because the health check needs it.
- Status colours: `design.md` forbids green/red, so outcomes will use labels, icons and indigo/navy tints.

### 29 Nov 2026 — Account setup (in progress)
- GitHub account for the project: `mazinmulani-droid`. Git remote `origin` points to `mazinmulani-droid/vendorflow`; GitHub reports "Repository not found", so nothing is pushed yet.
- The GitHub connector in Claude is signed in as a different account (`jay-sanajay`), so it is not used.
- `.env.local` created with random `ENCRYPTION_KEY` and `FINGERPRINT_SECRET`. `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are still empty (owner adds them).
- The built-in browser is not signed in to GitHub, Supabase or Vercel. The owner signs in; then the repository, Supabase project, schema and deployment can be done.

### 29 Nov 2026 — GitHub done
- The owner signed in to GitHub in the Browser pane. Created the private repository `mazinmulani-droid/vendorflow` and pushed `main`; verified the remote commit matches the local one. This replaces the "nothing is pushed yet" note above.
- Next: Supabase (owner signs in), keys in `.env.local`, `npm run check:setup`, then Vercel.

### 29 Nov 2026 — Supabase in progress
- Free organization created. New project form filled: name `vendorflow`, region Mumbai (`ap-south-1`), automatic API grants off (the schema grants access explicitly), automatic RLS on. Waiting for the owner to set the database password and create the project.
- Added `vercel.json` so server functions run in Mumbai (`bom1`), next to the database.
- Supabase announced maintenance on 30 Nov, 18:30–20:30 (as shown in its dashboard). Do not plan the demo recording or final checks in that window.

### 29 Nov 2026 — Supabase done
- Project `vendorflow` (Mumbai) created; `schema.sql` run in the SQL editor ("Success. No rows returned").
- The owner added the secret key. `npm run check:setup` against the real project: all PASS (4 tables, private bucket).
- Local app: `/api/health` returns `database: "ready"` and the home page shows "Ready"; no console errors.
- Next: Vercel deployment.

### 29 Nov 2026 — Deployed; Phase 0 complete
- Vercel project `vendorflow` (team `manish`, Hobby) imports the private GitHub repository. Every push to `main` now deploys to production.
- Live checks: `/`, `/submit`, `/rules`, `/api/health` return 200; unknown path 404; `POST /api/health` 405; health says `database: "ready"`; functions run in `bom1` (Mumbai).
- Browser: home page shows "Ready", no console errors, no sideways scroll at 375px.
- Scanned 9 public JavaScript/CSS files and the home page: no secret keys or secret setting names found.

### 29 Nov 2026 — Phase 1: validation engine
Done:
- `lib/validation/` (reference tables, identifier formats and GSTIN check digit, input tidying, name similarity, file-type detection).
- `lib/pipeline/` (check shape, one file per checking stage 1–7, `decide.js`, `follow-up.js`).
- `lib/samples/scenarios.js`: HP and E1–E6 with fresh synthetic identifiers on every build.

Test results:
- Vitest: 160 of 160 passed (12 files). ESLint: no problems. Production build: passed.
- Every rule ID in `docs/DECISION_RULES.md` matches the code (`tests/rules-sync.test.js`).
- All scenarios give the expected decision for several serial numbers.
- GSTIN check digit agrees with a separate implementation and a widely published sample.
- Nine deliberately broken rules in a scratch copy were each caught by the tests.

Found and fixed during testing:
- An empty form crashed the decision step instead of returning Pending.
- Email, phone and pincode messages began with a lower-case "it".

Changes from the plan:
- The check stages were built now (planned for Phase 3) so that every rule could be tested. One file per stage instead of one `stages.js`.
- New rule R-REQ-04: a GSTIN entered by a vendor who says they are unregistered is queried (otherwise it skipped all GSTIN checks).
- R-XF-05 reports an unknown bank code as SKIPPED rather than INFO.
- External checks have IDs R-EXT-01..03.

For Phase 2:
- The account fingerprint should be built from the bank code + account number, so a different branch IFSC cannot hide re-use.

### 29 Nov 2026 — Phase 2: data layer and intake API
Phase 1 was pushed to GitHub at the start of this phase.

Done:
- `lib/security/` (AES-256-GCM encryption, account fingerprint, masking).
- `lib/db/` (all database and storage calls; conversion between rows and app objects).
- `lib/intake/` (form reading with upload limits; saving with clean-up if a step fails).
- `POST /api/submissions`, `GET /api/submissions`, `GET /api/submissions/:id`.
- `npm run submit:sample` and `npm run inspect` helpers.

Test results:
- Vitest: 208 of 208 passed (16 files). ESLint: no problems. Production build: passed.
- All demo scenarios give the same decision after being saved and read back (in-memory database).
- Against the real Supabase project, through the local app: VF-00001 (HP) and VF-00002 (disguised file) saved; `inspect` passed every check (account encrypted, no plain number in any column, files stored, public file link refused, keyless database read refused).
- Refused uploads (.docx, 3 MB file, 4.5 MB total, non-form body) created no rows.

Problem found and fixed:
- A 3 MB file was accepted by the local dev server. The server had been running since before Phase 1 and held an old copy of `lib/constants.js`, so the size limits were `undefined`. Restarting it fixed this. The size checks now also refuse files if a limit is ever missing (test added).

Not done:
- Phase 2 has not been tested on the live Vercel site (not pushed).
- Test data left in Supabase: VF-00001 and VF-00002 (samples), VF-00003 and VF-00004 (blank, each with a 3 MB junk file from the problem above).

### 29 Nov 2026 — Phase 3: pipeline runner and streaming API
Phase 2 was pushed to GitHub at the start of this phase.

Done:
- `lib/pipeline/run-pipeline.js`: runs the nine stages, saves each before reporting it, then saves the decision and follow-up.
- `POST /api/submissions/:id/runs` streams one JSON line per event (NDJSON). `GET /api/submissions/:id` now includes run history.
- `npm run verify -- VF-00001` prints stages as they arrive.

Rules for failures and repeats:
- A failing stage is marked `error`; the run gets no decision. A submission that already had a decision keeps it.
- A second run is refused (409) while one is in progress; a run stuck for more than 60 s is closed as interrupted.
- A run completes even if the viewer disconnects.

Test results:
- Vitest: 253 of 253 passed (19 files). ESLint: no problems. Production build: passed.
- Real Supabase, local app: HP approved, disguised file pending (R-DOC-02), reused account rejected (R-DUP-02), repeat application rejected (R-DUP-01); lines arrived about 0.6 s apart with a 0.5 s pause; re-running the baseline vendor stayed approved; two simultaneous starts gave one run and one 409; a run finished after the viewer left; detail replies contained no secrets.

Improved during testing:
- The duplicate searches now run at the same time (stage time fell from about 500 ms to 150 ms).

Test data now in Supabase: VF-00001 to VF-00007. VF-00005 is the approved baseline vendor (Northwind). VF-00003 and VF-00004 are blank junk from the Phase 2 problem.

Known limitation:
- Two different submissions verified at exactly the same moment cannot see each other in the duplicate checks.

### 29 Nov 2026 — Phase 3: live testing
- Pushed and deployed. All eight demo scenarios gave the expected decision on the live site (VF-00008 to VF-00015).
- Streaming: stages arrive one at a time. A few early runs delivered some lines 3–5 s late, in a burst; the server's own timestamps were evenly spaced, so the delay was in delivery. A local network drop (`EHOSTUNREACH`) happened in the same period. In 28 later alternating runs (compressed and uncompressed) no line was more than 1.1 s late.
- Tried `Content-Encoding: identity` and a binary content type to stop compression. Vercel compressed both anyway, and compression was not shown to be the cause, so both changes were reverted.
- Refusals: `.docx` (400) and a 3 MB file (413) refused by the app; a request over 4.5 MB refused by Vercel itself with a plain-text 413. No rows created.
- Live replies contained no encrypted values or storage paths; `inspect` passed for a live-created submission.

For Phase 4:
- The form must check the 4 MB total in the browser and cope with a non-JSON 413.
- The run view must cope with lines arriving late or the connection dropping: reload the saved run from `GET /api/submissions/:id`.

Test data: VF-00001 to VF-00015 (VF-00008 has many repeat runs from the timing tests).

### 29 Nov 2026 — Phase 4: form and live run screen
Done:
- `/submit`: form (company, tax, bank, documents) with one-click demo scenarios and browser-side upload limits.
- `/submissions/:id`: live nine-stage run, decision with reasons, vendor message draft, procurement notes, submitted details, documents.
- `GET /api/documents/:id/url`: 60-second view links.
- If the live stream stalls or drops, the screen reads the saved run instead (`lib/client/follow-run.js`).
- Sample documents are now readable one-page PDFs marked as synthetic.

Test results:
- Vitest: 279 of 279 passed (22 files). ESLint: no problems. Production build: passed.
- Browser, local app, real Supabase: HP ran to Approved (VF-00016); document view link opened the PDF; E1 ran to Pending with exactly two numbered corrections (VF-00017).
- 375 px width: no sideways scrolling on the form or submission page.

### 29 Nov 2026 — Phase 5: dashboard, history, rules page
Phase 4 was deployed first; the happy path ran to Approved on the live site (VF-00018) with no console errors.

Done:
- `/`: totals by outcome (click to filter), search, submissions with masked identifiers and next action, recent runs (`GET /api/runs`).
- Run history on the submission page, with any earlier run viewable.
- `/rules`: every rule in plain language, kept in step with the rules document by a test.
- Removed the Phase 0 placeholder components.

Test results:
- Vitest: 286 of 286 passed (23 files). ESLint: no problems. Production build: passed.
- Browser, local app: dashboard filter and search work; a re-run added run 3 and run 1 could still be opened; rules page lists all 33 rules; no sideways scrolling at 375 px on the rules page and dashboard; no full PAN visible on the dashboard.

### 29 Nov 2026 — Phase 6: demo data and live acceptance
Done:
- `public/samples/` documents (including the disguised file), `npm run samples`.
- `npm run seed` ensures the approved baseline vendor exists; `--reset --yes-delete-everything` clears all data (not run; tested only on a stand-in).
- A warning on the form if E3 or E6 is loaded while the baseline is missing.
- `npm run acceptance` runs the acceptance tests against any address.

Test results:
- Vitest: 292 of 292 passed (24 files). ESLint: no problems. Production build: passed.
- Live acceptance script: 36 of 36 passed (first run had 5 false failures from a script bug, since fixed).
- All eight scenarios submitted through the live form gave the expected decision.
- Anonymous database role: permission denied. 375 px: no sideways scrolling.
- Fixed: header buttons overflowed by a few pixels on windows narrower than any phone.
- Forced a failure locally (wrong encryption key): the screen showed which stage failed and no decision; VF-00001 kept its Approved status.

Before recording the demo:
- The database is full of test submissions. Reset it (needs the owner's go-ahead):
  `npm run seed -- https://vendorflow-lemon.vercel.app --reset --yes-delete-everything`
- Avoid 30 Nov 18:30–20:30 (Supabase maintenance).

### 29 Nov 2026 — UI redesign (frontend only)
The requested `/frontend-design` skill was not installed or available, so the redesign followed `design.md` directly.

Changed (only `app/` pages, global styles and `components/`; no API, `lib/`, database or script changes):
- Header with active-page underline (stays in view on wide screens), three-column footer, shared page header, skip link, 404 page.
- Dashboard: large totals without cards, search with icon, clear filter, 10 rows at a time, clickable rows, shorter recent-runs list, loading placeholders.
- Submission page: stage timeline on the left, decision (or progress) beside it; only results needing attention are open; progress bar counts finished stages.
- Form: titled sections beside the fields, submit bar fixed to the bottom of the window, tidier sample and document pickers.
- Rules page: numbered outcome ladder and a stage index.

Test results:
- Vitest: 292 of 292 passed. ESLint: no problems. Production build: passed.
- Browser (local app): dashboard filter, search, show more and row click; two full live runs (E3 on desktop, E1 on a phone width); document link; earlier run and failed run views; rules anchors; 404; no sideways scrolling at 320, 375, 800 and 1280 px; no console or server errors; no shadows or radius over 4 px on the dashboard.
- Fixed during testing: content could stay invisible in a background tab; the phone submit bar was hidden while choosing a sample; a failed run counted its failed stage as finished.
- The redesign is committed locally and not deployed. It has not been tested on the live site, or in Safari or Firefox.

### 29 Nov 2026 — Interactive features (frontend only)
Researched interaction guidance first (feedback over decoration, field-level validation, announced changes, reduced motion, command menu). The sources were secondary articles.

Added:
- Home: "Try the rules live" (real rule code in the browser) and a clickable nine-stage explorer.
- Command menu (Cmd/Ctrl+K): pages, demo loading, submission search.
- Form: live hints for PAN, GSTIN, IFSC and account confirmation; name-match gauge.
- Run screen: elapsed time, timeline filling as stages finish, progress in the tab title, notice when finished.
- Dashboard: rolling totals, refresh every 20 s while visible, "updated … ago", highlight for new submissions.

Test results:
- Vitest: 321 of 321 passed (25 files). ESLint: no problems. Production build: passed. No API, rule, database or script files changed.
- Browser (local app): every feature above exercised, including a full E4a run and an automatic refresh that highlighted a new submission; no sideways scrolling at 320, 375 and 1280 px; no console or server errors.
- Fixed during testing: phone header took three rows; vendor references were cut off in the phone command menu.
- Not tested: live site, Safari, Firefox, a screen reader, reduced-motion mode.
- Note: each open dashboard now requests the list every 20 s.

### 29 Nov 2026 — Final polish, cleanup and full review
UI polish (frontend only, within `design.md`):
- Page headers sit on a faint "ledger" grid with a soft violet wash in one corner (hairlines and tints, no blur or shadow).
- Home header shows key figures (9 stages, 33 rules, every decision explained); dashboard has an outcome-mix bar with a legend.
- Sections ease in as they scroll into view (never hidden; off under reduced motion); decision card has an accent line in the outcome's tone.
- After saving, the form says "VF-… is saved. Opening the verification run…" so a slow connection does not look broken.

Cleanup: removed an unused duplicate `.claude/launch.json` from the project and all temporary scratch files. No unused modules were found. Tests, scripts and sample files are kept: they are used.

Review of Phases 0–6 (all deployed to https://vendorflow-lemon.vercel.app):
- Vitest: 323 of 323 passed (25 files). ESLint: no problems. Production build: passed. `check:setup`: all PASS.
- Live acceptance script: 36 of 36 passed.
- All eight scenarios submitted through the live form: HP Approved, E1 Pending (R-FMT-05, R-DOC-01; two numbered corrections), E2 Rejected (R-XF-01), E3 Rejected (R-DUP-02; vague vendor message), E4a Pending (R-NM-04; gauge 47%), E4b Approved (proprietor note), E5 Pending (R-DOC-02), E6 Rejected (already onboarded as VF-00005). No console errors.
- No sideways scrolling at 375 and 1280 px.

Issue found during live testing:
- Twice the form took over 10 s to open the run page after saving. Measured cause: this computer's network (vercel.com itself took up to 60 s; ping rose from ~45 ms to ~900 ms), not the app. One submission (VF-00066) was saved but never verified because the test moved on. Mitigation: the saved message above.

### 29 Nov 2026 — New logo
- Chosen concept: stacked chevrons (layers of review narrowing to one indigo decision), in lavender, amethyst and indigo from `design.md`.
- `components/Logo.js` pairs the mark with the "VendorFlow" wordmark (Inter Tight 600, tightened tracking), used in the header and footer; the chevrons settle slightly on hover.
- Favicon `app/icon.svg`: white chevrons on indigo. Standalone files: `public/brand/vendorflow-mark.svg`, `vendorflow-icon.svg`, `vendorflow-logo.svg`.
- Tests 323 of 323, lint and build passed. Checked in the browser at 320, 375, 900 and 1280 px and the favicon at 64, 32 and 16 px; no console errors. No other components changed.
- Deployed 29 Nov: logo in header and footer, new favicon and brand files served on the live site; pages and health check OK; no console errors.

### 29 Nov 2026 — Renamed to Onramp, new Merge logo
- The owner renamed the product from VendorFlow to Onramp and chose the "Merge" logo from five concepts: a side road merging into the main road, a new vendor joining the approved list. Earlier entries use the old name.
- Name check: a company at onramp.ai sells vendor onboarding software (logo: striped triangle and capital letters). The owner kept the name for this demo; the new logo is deliberately different.
- Changed: logo, favicon, brand files (`public/brand/onramp-*.svg`), hover motion (the arrow moves forward), page titles, rules page text, sample PDFs, package name and documents.
- Not changed: folder, GitHub repository and live address (still `vendorflow`), `VF-` reference codes (a database default), rules and backend behaviour.
- Tests 323 of 323, lint and build passed. Checked locally at 320, 375 and 1280 px and the favicon at 64, 32 and 16 px.
- Deployed 29 Nov: the live site shows the new name, logo, tab icon and sample files; pages and health check OK; no console errors.
- Dates of the two entries above corrected from 30 Nov to 29 Nov.

### 29 Nov 2026 — New web address
- Added `onramp-vendors.vercel.app` to the Vercel project's Production (`onramp.vercel.app` is taken). Submit this link: https://onramp-vendors.vercel.app
- The old `vendorflow-lemon.vercel.app` stays connected, with no redirect, so earlier links keep working.
- Both addresses: dashboard, form, rules page, health check, run list and a sample file all returned 200.

## Open decisions
- Also rename the folder, GitHub repository and `VF-` codes?
- Reset the demo data before recording? (Permanently deletes all test submissions and files; the baseline vendor is then recreated.)

## Known issues
- The Browser pane could not copy to the system clipboard; the owner copied the Supabase key from Chrome.
- `npm install` warns that ESLint 9 (chosen by the Next.js template) is no longer supported. No effect on the app.
