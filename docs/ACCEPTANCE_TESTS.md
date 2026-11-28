# VendorFlow — Acceptance Tests

Two layers:

1. **Automated (Vitest)** — the scenario fixtures below run through the real pipeline code with an in-memory database. Command: `npm test`.
2. **Manual, on the deployed Vercel URL** — the same scenarios run through the real UI, real API, real Supabase. Phase 6 is not done until every box below is ticked in production.

Baseline data (from `scripts/seed-demo.mjs`): **Northwind Office Supplies Pvt Ltd**, status approved, with a known bank account and PAN. Scenarios E3 and E6 depend on it.

---

## Last results: 29 Nov 2026, live site (https://vendorflow-lemon.vercel.app)

All rows below passed.

| How it was checked | Covers |
|---|---|
| `npm run acceptance -- <address>`: 36 of 36 passed | AT-HP (except the notice), AT-E1 to E6, X1, X2, X3 (no key), X4, X5, X6, X7, X10 |
| Browser on the live site | All eight scenarios submitted through the form; the "local checks only" notice; 375 px width (X11) |
| Supabase SQL editor, `set role anon` | X3: permission denied |
| Automated tests and build on the development machine | X8 (simulated failures), X9 |
| Browser, local app started with a wrong encryption key | X8: the screen showed the error, no decision, and the earlier Approved status was kept |

The first live run of the script reported 5 failures caused by a mistake in the script (it counted the deciding results twice). After correcting the script, all 36 passed.

---

## AT-HP — Happy path: Aarav Precision Tools Pvt Ltd

**Input:** private limited company in Maharashtra; valid PAN (4th char C, 5th char A); GST registered with a GSTIN whose state code is 27, embedded PAN matches, check digit valid; IFSC `HDFC0…` with bank "HDFC Bank"; account holder "Aarav Precision Tools Private Limited"; PAN card, GST certificate, cancelled cheque all real PDFs.

| # | Expected | ✓ |
|---|---|---|
| 1 | Stages 1–6 all `passed`; Stage 7 `skipped` listing PAN / GSTN / penny-drop |✅ |
| 2 | Decision **Approved**, next action "Ready for external verification & ERP setup" |✅ |
| 3 | "Passed all local checks. External … not integrated" notice visible |✅ |
| 4 | Follow-up draft is a confirmation, no correction list |✅ |
| 5 | Live view: stages appear one at a time, each with its own measured duration |✅ |
| 6 | Dashboard shows the new row with status Approved; stats count increases by 1 |✅ |
| 7 | Account number shown only as `XXXXXX` + last 4 anywhere in the UI |✅ |
| 8 | Supabase: 1 `submissions` row (no plain account number), 3 `documents`, 1 `runs`, 9 `run_stages` |✅ |

## AT-E1 — Incomplete & mistyped submission

**Input:** as HP but one GSTIN character changed (so the check digit fails) and no cancelled cheque uploaded.

| # | Expected | ✓ |
|---|---|---|
| 1 | R-FMT-05 = FIX ("looks like a typo"); R-DOC-01 = FIX (cancelled cheque missing) |✅ |
| 2 | Checks needing a valid GSTIN (R-XF-01, R-XF-04) are `skipped` with reason — not passed, not failed |✅ |
| 3 | Decision **Pending**, next action "Awaiting vendor corrections" |✅ |
| 4 | Follow-up email has exactly 2 numbered items (GSTIN re-check, upload cancelled cheque) and the VF reference code |✅ |

## AT-E2 — GSTIN belongs to a different taxpayer

**Input:** valid PAN and a format-valid GSTIN (check digit OK) whose embedded PAN is a different PAN.

| # | Expected | ✓ |
|---|---|---|
| 1 | R-FMT-03/04/05 pass (the GSTIN is well-formed) |✅ |
| 2 | R-XF-01 = BLOCK |✅ |
| 3 | Decision **Rejected**; deciding rule shown is R-XF-01 |✅ |
| 4 | Vendor message says the GSTIN doesn't correspond to the PAN provided and invites a corrected application |✅ |

## AT-E3 — Bank account reused by another vendor

**Input:** new company with its own valid PAN, but the same IFSC + account number as seeded Northwind.

| # | Expected | ✓ |
|---|---|---|
| 1 | R-DUP-02 = BLOCK; internal note names Northwind's VF reference |✅ |
| 2 | Decision **Rejected** |✅ |
| 3 | Vendor-facing message is generic — does **not** mention Northwind or "another vendor" |✅ |
| 4 | Neither account number is shown in full anywhere |✅ |

## AT-E4a — Company bank account in a different name

**Input:** "Zenith Components Pvt Ltd", account holder "Zenith Trading Co", everything else valid.

| # | Expected | ✓ |
|---|---|---|
| 1 | Name similarity < 0.70 → R-NM-04 (FIX + REVIEW); similarity score shown |✅ |
| 2 | Decision **Pending**, next action "Awaiting vendor corrections" |✅ |
| 3 | Follow-up asks for a bank letter / cancelled cheque printed with the legal name |✅ |

## AT-E4b — Sole proprietor with personal account

**Input:** "Meera Textiles" (sole proprietorship, PAN 4th char P, 5th char = first letter of proprietor's surname), proprietor "Meera Kulkarni", account holder "Meera Kulkarni".

| # | Expected | ✓ |
|---|---|---|
| 1 | R-NM-03 = INFO with explanation (not FIX) |✅ |
| 2 | Decision **Approved** with the note visible in internal notes |✅ |

## AT-E5 (bonus) — Disguised document

**Input:** as HP, but `cancelled_cheque.pdf` is a renamed text file.

| # | Expected | ✓ |
|---|---|---|
| 1 | Document list shows declared "PDF", detected "unknown" |✅ |
| 2 | R-DOC-02 = FIX → Decision **Pending**; follow-up asks to re-upload a valid file |✅ |

## AT-E6 (bonus) — Already onboarded

**Input:** Northwind's PAN submitted again.

| # | Expected | ✓ |
|---|---|---|
| 1 | R-DUP-01 = BLOCK citing Northwind's VF reference → **Rejected** |✅ |

---

## Cross-cutting checks

| # | Test | Expected | ✓ |
|---|---|---|---|
| X1 | Re-run verification on any submission | New run with `run_number` + 1 appears in run history; old run still viewable |✅ |
| X2 | Open a document via "View" | Opens via signed URL; the same URL fails after 60 s |✅ |
| X3 | Fetch `<supabase-url>/rest/v1/submissions` with the anon key | Returns empty / denied (RLS) |✅ |
| X4 | Open a storage file path directly (public URL) | Denied (private bucket) |✅ |
| X5 | Upload a 3 MB file, more than 4 MB in total, or a `.docx` | Refused at upload with a clear message; nothing saved |✅ |
| X6 | Submit an almost empty form | Accepted; pipeline returns **Pending** listing every missing field |✅ |
| X7 | Lowercase/space-padded PAN `  aapca1234k` | Normalised and validated, not rejected for case |✅ |
| X8 | Simulated pipeline failure (bad env in local test) | Run marked `error`; UI shows the error; no decision shown |✅ |
| X9 | `npm run build` | Succeeds with no errors |✅ |
| X10 | Deployed URL in a private browser window | Dashboard, form, detail and rules pages all load |✅ |
| X11 | View on a phone-width screen | Usable, no horizontal scroll |✅ |
