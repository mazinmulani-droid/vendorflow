# Onramp — Project Plan

**Automated Vendor Onboarding Platform** · Zamp AI Solutions Analyst case study · PS-2 (Vendor onboarding — from submission to approval)

Status: **Approved 29 Nov 2026.** Progress is tracked in `PROGRESS.md`. Visual design follows `design.md`.

---

## 1. What the guide actually requires

I read the whole Candidate Guide (7 pages). Every requirement that affects what we build is listed below, with how Onramp meets it.

| # | Requirement (from the guide) | How Onramp meets it |
|---|---|---|
| G1 | "A working automated process — live and runnable", "not a mockup or a dashboard that simulates one" | Real Next.js API routes run a verification pipeline against data stored in Supabase. Every stage result comes from code that actually ran. |
| G2 | Accepts real input (a form submission, JSON…), runs your logic, produces a real output | Vendor form with document uploads → pipeline → Approved / Pending / Rejected decision + follow-up message, all saved to the database. |
| G3 | PS-2: output is **approved, pending, or rejected, with the reasoning visible** | Decision card lists every rule that fired, its result, and which rule decided the outcome. Rules are documented in `docs/DECISION_RULES.md` and shown in-app on `/rules`. |
| G4 | PS-2: "For anything not approved, the process should **communicate back what's needed**" | Auto-generated follow-up email draft per submission, listing each correction in plain language. |
| G5 | PS-2 problem details: incomplete forms, wrong documents, bank name ≠ submitted name, tax ID format wrong for the region, subtle cross-field inconsistencies, manual follow-up, no audit trail | Every one of these has a specific check (see §6 and `docs/DECISION_RULES.md`). Audit trail = `runs` + `run_stages` tables. |
| G6 | **2–4 edge cases you define**, realistic, not trivial | 4 headline edge cases (§9), plus 2 bonus cases covered by tests. |
| G7 | UI is graded: "intuitive, well-designed interface with a **live run view (showing each stage as it executes)** and a **dashboard (history, status, outputs across runs)**" | `/submissions/[id]` streams stage results live from the server; `/` is the dashboard with stats, all submissions, and run history. |
| G8 | Deliverable 2: **5-minute demo video** — happy path + at least one edge case, narrated | Phase 7 includes a written demo script and recording time. One-click sample scenarios make the recording reliable. |
| G9 | Live interview demo: "Have your test inputs ready and rehearsed" | Built-in "Load sample scenario" buttons + a seeded database + `docs/DEMO_SCRIPT.md`. |
| G10 | "Map the process on paper before you build" | This document, §5–§6. |
| G11 | "Happy path first, then add edge cases one at a time" | Phase order below does exactly that. |
| G12 | "Use AI tools — and be deliberate about it" | AI is used to build (Claude Code). The *decision* is deliberately rule-based so it is auditable — a talking point (§4). Optional AI-polished follow-up wording is a stretch goal with a rule-based fallback. |
| G13 | "Treat ambiguity as part of the exercise. Make an assumption, note it" | §3 Assumptions — reference this list in the live pitch. |
| G14 | "Submit something that runs, even if it's not perfect" | Deploy to Vercel in Phase 0 and redeploy after every phase, so there is always a working public link. |
| G15 | No Zamp or Pace tools | Not used. |

## 2. Dates and time budget

- **Today:** Sunday 29 Nov 2026. **Deadline:** Monday 30 Nov 2026, 11:59 PM IST.
- That leaves roughly **two working days with no slack**, and the demo video must also be recorded inside that window.
- The plan below totals **~16 hours of build + ~2 hours for the video and submission**. Phases 0–6 are the must-have line. Phase 7 polish and every stretch goal can be dropped.
- If something goes badly wrong, the guide's FAQ says to email the hiring coordinator **before** the deadline rather than go silent.

## 3. Assumptions (note these for the live pitch)

1. **Vendors are Indian businesses.** So the identifiers are PAN, GSTIN, and IFSC + account number. (The guide mentions "tax ID format wrong for the country they claim to be in" — we interpret that as GSTIN state code vs declared state, which is the Indian equivalent.)
2. **The buyer is the procurement team.** Vendors fill a web form; procurement reviews the dashboard.
3. **No external verification APIs are integrated.** We do *local* format, checksum, consistency and duplicate checks only. PAN (Protean/NSDL), GSTN lookup and bank penny-drop are shown as an explicit **"External verification — not performed"** stage, never as passed.
4. **"Approved" means "passed all local checks".** In production it would also need external verification; the UI says so on every Approved result.
5. **We do not read document contents (no OCR).** We check that required documents exist and that each file really is the type it claims to be (by reading its file signature bytes).
6. **The form does not block incomplete submissions.** On purpose: submissions in real life arrive by email and portal with gaps, and we want the *process* to decide, not the form. The form only enforces file size/type limits.
7. **All data is synthetic.** Names, PANs, GSTINs, account numbers and documents are made up. Any match to a real entity is coincidental.
8. **Single reviewer, no login.** The demo link is public; that is acceptable because all data is synthetic and sensitive fields are masked or encrypted. A login system is listed under "what we'd build next".
9. **GST registration is optional.** Small vendors below the GST threshold may not have a GSTIN; then GSTIN and GST certificate are not required.

## 4. Architecture

One Next.js project holds both the frontend and the backend. No separate servers.

```
 Browser (React pages, Tailwind)
   │
   │ 1. POST /api/submissions  (form fields + files, multipart)
   ▼
 Next.js API route handlers  (run on Vercel as serverless functions)
   │   ├─ encrypt bank account number, compute fingerprint, mask
   │   ├─ read file signature bytes → detected file type
   │   ├─ upload files → Supabase Storage (private bucket)
   │   └─ insert submission + document rows → Supabase Postgres
   │
   │ 2. POST /api/submissions/:id/runs   (response is a live stream)
   ▼
 Pipeline runner (lib/pipeline/run-pipeline.js)
   │   for each stage:  run checks → save run_stage row → send one line to the browser
   │   then: decide → generate follow-up → save run → update submission status
   ▼
 Browser reads the stream line by line and updates each stage card as it finishes.
 Dashboard and detail pages read history back from Postgres.
```

**How the live run view stays genuine:** the browser makes one request; the *server* runs the stages in order and, after each one finishes, writes the result to the database and sends a line of JSON (NDJSON streaming) back. The browser only displays what the server reports. Each stage shows its real measured duration. Because the checks themselves take milliseconds, there is an optional, clearly labelled pacing delay between stages (`DEMO_STAGE_DELAY_MS`, default 500 ms) so a viewer can follow along — the UI says "Pacing on: 0.5 s between stages; compute time shown per stage". Fallback if streaming misbehaves on Vercel: the browser calls a "run next stage" endpoint once per stage (same pipeline code, same honesty).

**Design choices you can defend in the interview**

| Choice | Why |
|---|---|
| Rule-based decisions, not an LLM | Procurement and auditors need the *same input to give the same answer* and a reason they can point to. Every outcome cites rule IDs and a rules version. AI is optional only for wording the follow-up message. |
| Three outcome classes driven by check severity (BLOCK / FIX / REVIEW) | Separates "this looks like fraud or an identity contradiction" (Rejected) from "the vendor made a fixable mistake" (Pending — vendor) and "a human should look" (Pending — procurement). |
| GSTIN check-digit validation | Distinguishes a *typo* (ask the vendor to re-check) from a structurally impossible ID. |
| Bank account stored encrypted + fingerprint | Full number is never stored in plain text or shown; duplicate detection still works by comparing fingerprints. |
| Vague vendor-facing message for fraud signals | We don't tell a potential fraudster which check tripped; the internal reason is detailed. |
| Single Next.js app on Vercel + Supabase | Fewest moving parts for a 2-day build; one deploy; free tiers suffice. |

## 5. The process map

```
Vendor submission
  │
  ├─ Stage 1  Intake & completeness      required fields, GSTIN-if-registered, account confirmation
  ├─ Stage 2  Identifier formats         PAN, GSTIN (+ check digit), IFSC, account no., email, phone, pincode
  ├─ Stage 3  Cross-field consistency    PAN↔GSTIN, GSTIN state↔declared state, PAN type↔entity type,
  │                                      PAN 5th letter↔name, IFSC bank↔bank name, pincode↔state
  ├─ Stage 4  Bank name match            legal name ↔ account holder (fuzzy, with sole-proprietor rule)
  ├─ Stage 5  Duplicates & fraud signals PAN already onboarded, bank account reused by another PAN,
  │                                      contact details shared with another vendor
  ├─ Stage 6  Documents                  required docs present, real file type matches, size limits
  ├─ Stage 7  External verification      SKIPPED — not integrated (PAN / GSTN / penny-drop listed)
  ├─ Stage 8  Decision                   BLOCK → Rejected · FIX/REVIEW → Pending · else Approved
  └─ Stage 9  Follow-up message          vendor email draft (not sent) + internal reviewer notes
  │
  ▼
Status saved · dashboard updated · full run history kept
```

Full rule list with IDs and severities: **`docs/DECISION_RULES.md`**.

## 6. Data model (Supabase Postgres)

Full SQL: **`supabase/schema.sql`**. Four tables:

| Table | One row per… | Key columns |
|---|---|---|
| `submissions` | vendor submission | reference code (VF-00001), company/tax/bank fields, `account_number_enc`, `account_last4`, `account_fingerprint`, `status`, `latest_run_id` |
| `documents` | uploaded file | `doc_type`, `storage_path`, original filename, declared MIME type, `detected_type` (from file bytes), size |
| `runs` | verification run of a submission | decision, summary, reasons (JSON), follow-up subject/body, next action, rules version, timings |
| `run_stages` | stage within a run | stage key/order, status (passed/warning/failed/skipped), duration, `checks` (JSON array of rule results) |

A submission can be re-run (e.g. after a related vendor is approved), so run history is genuine, not decorative.

## 7. Security and privacy

- **Service-role key is server-only.** All database and storage access goes through API routes. Row Level Security is enabled on every table with *no* public policies, so the public anon key can read nothing.
- **Bank account number:** encrypted with AES-256-GCM (key in an environment variable) before saving; only the last 4 digits are ever displayed (`XXXXXX4821`). Duplicate detection uses an HMAC fingerprint, not the number.
- **PAN/GSTIN masked** in the dashboard list (`AAPC•••••K`); shown in full only on the detail page.
- **Documents:** private storage bucket; viewing a file requests a signed URL that expires after 60 seconds.
- **Secrets:** only in `.env.local` (git-ignored) and Vercel environment settings. `.env.example` lists names without values.
- **Submission limit:** at most 20 new submissions a minute for all visitors together, counted in the database (`MAX_SUBMISSIONS_PER_MINUTE`).
- **Upload limits:** PDF/PNG/JPEG only, max 2 MB per file and 4 MB per submission (Vercel caps request bodies at ~4.5 MB; production would upload straight to storage with signed upload URLs).

## 8. Page, component and file structure

```
vendorflow/
├── app/
│   ├── layout.js                     shared shell: header, nav (Dashboard · New vendor · Rules)
│   ├── page.js                       DASHBOARD: stats, submissions table, recent runs
│   ├── submit/page.js                NEW VENDOR form + sample scenario loader
│   ├── submissions/[id]/page.js      DETAIL: live run view, decision, follow-up, documents, run history
│   ├── rules/page.js                 decision rules explained for a non-technical buyer
│   └── api/
│       ├── submissions/route.js              GET list (+stats) · POST create (multipart)
│       ├── submissions/[id]/route.js         GET one submission with runs, stages, documents
│       ├── submissions/[id]/runs/route.js    POST start a verification run (NDJSON stream)
│       └── documents/[id]/url/route.js       GET 60-second signed URL for a document
├── components/
│   ├── VendorForm.js           the form (Company · Tax · Bank · Documents sections)
│   ├── ScenarioPicker.js       "Load sample" buttons that prefill form + attach sample files
│   ├── LiveRunView.js          reads the stream, renders StageCards in order
│   ├── StageCard.js            one stage: status icon, duration, its checks
│   ├── CheckRow.js             one rule result: id, message, severity badge
│   ├── DecisionCard.js         outcome, deciding rules, next action, "local checks only" notice
│   ├── FollowUpMessage.js      email draft with copy button ("Draft — not sent")
│   ├── RunHistory.js           list of all runs for a submission
│   ├── SubmissionsTable.js     dashboard table with status filter + search
│   ├── StatsCards.js           totals by status
│   ├── DocumentList.js         documents with detected type + "View" (signed URL)
│   └── StatusBadge.js          coloured Approved / Pending / Rejected pill
├── lib/
│   ├── constants.js            RULES_VERSION, limits, stage list
│   ├── supabase/server.js      creates the server-only Supabase client
│   ├── security/               crypto.js (encrypt, fingerprint) · mask.js (display masking)
│   ├── intake/                 read-form.js · create-submission.js
│   ├── api/responses.js        shared API replies
│   ├── validation/
│   │   ├── reference-data.js   GST state codes, PAN holder-type codes, IFSC bank codes, pincode regions
│   │   ├── identifiers.js      isValidPan, gstinCheckDigit, isValidGstin, isValidIfsc, …
│   │   ├── name-match.js       normaliseName, nameSimilarity
│   │   └── documents.js        detectFileType (magic bytes), requiredDocuments(submission)
│   ├── pipeline/
│   │   ├── checks.js           shape of one check result + stage status
│   │   ├── stages/             one file per checking stage (intake, formats, consistency,
│   │   │                       bank-name, duplicates, documents, external)
│   │   ├── decide.js           applies decision rules to all checks
│   │   ├── follow-up.js        builds vendor email + reviewer notes
│   │   └── run-pipeline.js     runs stages in order, saves results, emits progress events
│   ├── samples/scenarios.js    synthetic demo submissions with fresh identifiers
│   └── db/                     repository.js (every read/write) · submission-mapper.js
├── tests/                      Vitest: identifiers, name match, decision rules, scenario tests
├── public/samples/             synthetic PDFs/images + one disguised file for edge case E5
├── scripts/
│   ├── generate-samples.mjs    creates the synthetic sample documents
│   └── seed-demo.mjs           loads the baseline "already approved" vendors
├── supabase/schema.sql
├── docs/  DECISION_RULES.md · ACCEPTANCE_TESTS.md · DEMO_SCRIPT.md (Phase 7)
├── CLAUDE.md · PROJECT_PLAN.md · PROGRESS.md · README.md · .env.example
```

The pipeline functions in `lib/pipeline` take their database lookups as parameters, so the tests can run the *same* pipeline code with fake data and no network.

## 9. Demo scenarios (synthetic data)

Seeded baseline (already approved): **Northwind Office Supplies Pvt Ltd** — needed so duplicate and bank-reuse checks have something real to find.

| ID | Scenario | What makes it interesting | Expected outcome |
|---|---|---|---|
| **HP** | Happy path — Aarav Precision Tools Pvt Ltd, Maharashtra | Everything valid and consistent, all documents real PDFs | **Approved** (local checks), external verification shown as not performed |
| **E1** | Incomplete & mistyped — one GSTIN character wrong, cancelled cheque missing | Check digit proves it's a typo, not fabrication; follow-up lists both fixes precisely | **Pending — awaiting vendor**, follow-up email generated |
| **E2** | GSTIN belongs to a different taxpayer — GSTIN's embedded PAN ≠ submitted PAN | Both IDs pass format checks individually; only cross-referencing catches it | **Rejected** (identity contradiction) |
| **E3** | Bank account already used by Northwind, under a different PAN | Classic payment-fraud pattern; vendor-facing message stays deliberately vague | **Rejected** (fraud signal) |
| **E4a** | Company whose bank account holder name differs ("Zenith Components Pvt Ltd" vs "Zenith Trading Co") | Name-match scoring, not exact string compare | **Pending** — vendor asked for a bank letter; flagged for review |
| **E4b** | Sole proprietor whose account is in the proprietor's personal name | Same mismatch, *different* correct answer — shows judgment, not blanket rules | **Approved** with an explanatory note |
| E5 (bonus) | "cancelled_cheque.pdf" is actually a text file renamed | File signature bytes reveal it | Pending — re-upload requested |
| E6 (bonus) | Northwind applies again with the same PAN | Already-onboarded detection | Rejected — duplicate, cites existing VF reference |

Demo video plan: HP → E1 → E3 (or E2) → E4a/E4b side by side, then the dashboard.

## 10. Phased implementation plan

Each phase ends with: run tests → fix errors → update `PROGRESS.md` → git commit → short summary to you. Times are estimates.

### Phase 0 — Project setup & first deploy (~1.5 h)
- Scaffold Next.js (App Router, JavaScript, Tailwind) with `create-next-app@latest`, move plan docs in, `git init`, first commit.
- **You:** create a Supabase project; in its SQL editor run `supabase/schema.sql`; paste keys into `.env.local` yourself (I'll give exact steps). Create a GitHub repo and a Vercel account linked to it.
- Add Vitest; add `.env.example`.
- Deploy the empty shell to Vercel to prove the pipeline works end-to-end **on day one**.
- **Exit:** public Vercel URL loads; `npm run build` and `npm test` pass; Supabase tables exist.

### Phase 1 — Validation engine (pure logic) + unit tests (~3 h)
- `reference-data.js`, `identifiers.js` (incl. GSTIN check digit), `name-match.js`, `documents.js`, `decide.js`, `follow-up.js`.
- Generate the synthetic, format-valid scenario data (valid GSTIN check digits computed by our own function).
- **Tests:** PAN/GSTIN/IFSC valid & invalid cases, check digit, name similarity thresholds, decision precedence, follow-up content.
- **Exit:** all unit tests green; every rule in `DECISION_RULES.md` has at least one test.

### Phase 2 — Data layer & intake API (~2 h)
- `lib/supabase/server.js`, `lib/security/crypto.js`, `lib/db/repository.js`.
- `POST /api/submissions`: parse multipart, encrypt account, detect file types, upload to private bucket, insert rows. `GET /api/submissions`, `GET /api/submissions/[id]`.
- **Tests:** crypto round-trip and masking unit tests; manual `curl` against local dev; verify in Supabase that no full account number is stored.
- **Exit:** a submission with files lands correctly in Postgres + Storage.

### Phase 3 — Pipeline runner & streaming run API (~2.5 h)
- `run-pipeline.js` (the check stages were built in Phase 1), `POST /api/submissions/[id]/runs` (NDJSON stream), status updates, error handling (a failed stage marks the run `error`, never a fake pass).
- **Tests:** scenario tests — every HP/E1–E6 fixture runs through the full pipeline with an in-memory repository and produces the expected decision and deciding rules.
- **Exit:** `curl` shows stage lines arriving one by one; DB has `runs` + `run_stages` rows.

### Phase 4 — Submission form & live run view (~3 h)  ← **happy path end-to-end**
- `/submit` with `VendorForm` + `ScenarioPicker`; `/submissions/[id]` with `LiveRunView`, `StageCard`, `DecisionCard`, `FollowUpMessage`, `DocumentList`.
- **Tests:** HP and E1 run end-to-end in the browser locally; check every stage renders from real server data.
- **Exit:** happy path works in the browser end-to-end; redeploy to Vercel.

### Phase 5 — Dashboard, run history, rules page (~2 h)
- `/` with `StatsCards`, `SubmissionsTable` (filter, search, masked IDs), recent runs; `RunHistory` + "Re-run verification" on detail page; `/rules`.
- **Exit:** dashboard reflects all runs; re-run creates a second run in history.

### Phase 6 — Edge cases, sample files, seed, production acceptance (~2 h)
- `generate-samples.mjs` (synthetic PDFs, disguised file), `seed-demo.mjs`, wire all scenarios into the picker.
- Run the full `docs/ACCEPTANCE_TESTS.md` checklist **on the deployed Vercel URL**.
- **Exit:** all acceptance tests pass in production. **← must-have line. Everything after this is optional.**

### Phase 7 — Polish, README, demo prep (~2 h, cut first if late)
- Loading/empty/error states, mobile check, README with architecture + assumptions, `DEMO_SCRIPT.md`, rehearse, record the 5-minute video (you), submit.
- **Stretch (only with spare time):** AI-polished follow-up wording with rule-based fallback; "Resubmit with corrections" linking to the earlier submission; simple reviewer passcode.

## 11. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Deadline is tomorrow night | Deploy on day one, redeploy after each phase; must-have line at Phase 6; Phase 7 is cuttable. |
| Streaming responses buffer on Vercel | Test streaming on the deployed URL in Phase 3, not just locally; fallback "one stage per request" design ready. |
| Vercel 4.5 MB request limit | 2 MB per-file cap, small synthetic files; documented production upgrade path. |
| Supabase free project pauses after inactivity | Open the app the day before the interview; keep seed script to restore demo data. |
| Live demo breaks | One-click scenarios, rehearsed order, seed script, and a recorded video as backup. |
| Overclaiming verification | Explicit "External verification — not performed" stage and "local checks only" notice on every Approved result. |

## 12. What you need to do (I can't do these for you)

1. Create a **Supabase** account + project (free tier). Run the schema SQL. Copy the project URL and keys into `.env.local` yourself.
2. Create a **GitHub** repository (or let me use `git` locally and you push).
3. Create a **Vercel** account, import the GitHub repo, and paste the same environment variables into Vercel's settings.
4. Record the demo video and email the submission.

## 13. Out of scope (good "what I'd build next" answers)

Real PAN/GSTN/penny-drop integrations · OCR of documents to cross-check names on PAN card and cheque · vendor self-service portal with login and resubmission · reviewer accounts with approve/override and an audit of who did what · email sending · non-Indian vendors (country-specific tax ID rules) · risk scoring.
