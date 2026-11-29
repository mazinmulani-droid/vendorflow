# CLAUDE.md — Onramp

@AGENTS.md

Guidance for Claude Code when working in this repository.

## What this is

Onramp is a take-home case study for the Zamp AI Solutions Analyst role (PS-2: vendor onboarding, submission → approval). A vendor submits company, tax (PAN/GSTIN), bank details and documents; a server-side pipeline runs rule-based checks stage by stage and produces **Approved / Pending / Rejected** with visible reasoning and a follow-up message.

**Deadline: 30 Nov 2026, 11:59 PM IST.** Deliverables: live public URL + 5-minute demo video.

Read first: `PROJECT_PLAN.md` (architecture, phases), `docs/DECISION_RULES.md` (every rule), `docs/ACCEPTANCE_TESTS.md`, `design.md` (visual design), `PROGRESS.md` (where we are).

## The developer

The owner is a beginner-to-intermediate developer who must explain every part in an interview. So:
- Prefer plain, readable code over clever code. Small functions with descriptive names.
- Add a short comment at the top of each file saying what it is for. Comment *why*, not *what*.
- After each phase, explain the role of new files and key functions in beginner-friendly language.

## Stack (do not change without asking)

- Next.js App Router, React, **JavaScript only — no TypeScript**, Tailwind CSS
- Next.js API route handlers for all backend logic — no Express, no Python, no Docker, no microservices
- Supabase Postgres + Supabase Storage (private bucket `vendor-documents`)
- Vitest for tests · Vercel for hosting · GitHub for version control
- Keep dependencies minimal. Ask before adding a package beyond `@supabase/supabase-js`, `vitest`, and a PDF generator for sample files.

## Commands

```bash
npm run dev      # local dev server, http://localhost:3000
npm test         # Vitest unit + scenario tests
npm run lint     # ESLint
npm run build    # production build — must pass before every commit
npm run check:setup               # settings, tables and bucket (needs .env.local)
npm run submit:sample -- happy_path   # POST a synthetic submission to localhost:3000
npm run inspect -- VF-00001           # show and verify how a submission is stored
npm run verify -- VF-00001            # run verification, print streamed stages
npm run seed -- <address>         # ensure the approved baseline vendor exists
npm run seed -- <address> --reset --yes-delete-everything   # DESTRUCTIVE: ask the owner first
npm run acceptance -- <address>   # live acceptance tests (creates test data)
npm run samples                   # regenerate public/samples documents
```

## Design rules (from `design.md`, chosen by the owner)

- Follow `design.md`. Tokens live in `app/globals.css`; default Tailwind colours, shadows, radii and bold weights are removed on purpose. Spacing utilities keep Tailwind's 4px steps (`p-8` = 32px).
- Font is Inter Tight (the listed substitute for sohne-var), weight 300; 400 for small UI text; 600 only for the wordmark.
- 4px radius everywhere (pills only for tags). No shadows. No green, red or orange.
- A filled primary button is paired with a ghost button (`.btn-primary`, `.btn-ghost`); `.btn-small` is the quiet third level. Shared styles (`.field`, `.callout`, `.link`, `.skeleton`) are in `app/globals.css`.
- Logo: `components/Logo.js` (a side road merging into an arrow, amethyst into indigo, plus the 600-weight wordmark). Favicon `app/icon.svg`; standalone files in `public/brand/`.
- Pages start with `components/PageHeader.js`. The submission page shows the stage timeline beside the decision (decision first on phones).
- Entry animations must start partly visible: background tabs pause animations.
- Motion only reflects real state (a finished stage, an arrived record, a typed value). Never animate pretend progress.
- Live hints (`lib/client/live-checks.js`) reuse the server's rule code and are advice only; the command menu logic is in `lib/client/commands.js`.
- **Status without extra colours:** Approved / Pending / Rejected and BLOCK / FIX / REVIEW must be told apart by text label + line icon + the allowed indigo/navy/tint styles. Never by colour alone.
- Slate and steel are for labels and single sentences; paragraphs use midnight ink.
- It is a style reference only: never use Stripe's name or logo in the app.
- The product is **Onramp** (renamed from VendorFlow, 29 Nov 2026). The live address is https://onramp-vendors.vercel.app (the older vendorflow-lemon.vercel.app still works). The folder and GitHub repository still say `vendorflow`, and reference codes still start `VF-`. A company at onramp.ai sells vendor onboarding software: this is an unaffiliated demo, so keep the logo distinct from theirs.
- Where `design.md` disagrees with itself (its prompt example says pill-shaped primary button), the 4px rule wins.

## Architecture rules

- **All database/storage access is server-side**, via `lib/db/repository.js` using the service-role client in `lib/supabase/server.js`. Never import these from a client component. Never expose `SUPABASE_SERVICE_ROLE_KEY` or `ENCRYPTION_KEY` to the browser (no `NEXT_PUBLIC_` prefix).
- Restart `npm run dev` after changing shared files in `lib/`: a long-running server once kept an old `constants.js` and silently lost the upload limits.
- API replies are built only through the view functions in `lib/db/submission-mapper.js`, so encrypted values and storage paths are never sent to the browser.
- A run: `startRun()` then `executeRun()` in `lib/pipeline/run-pipeline.js`. Stream events are `run_started`, `stage_started`, `stage_finished`, `run_completed`, `run_error`. A stage is saved before it is reported.
- Screens are client components that read our own API; run-following logic is in `lib/client/`. The plain-language rules for `/rules` are in `lib/rules-catalog.js` (a test compares it with the rules document).
- Cache Components is deliberately off in `next.config.mjs`. API routes that read live data set `export const dynamic = "force-dynamic"`.
- `lib/` files that scripts run with plain Node use relative imports with the `.js` extension; app code may use the `@/` alias.
- **Pipeline code is pure where possible.** `lib/validation/*`, `lib/pipeline/{checks,decide,follow-up}.js` and `lib/pipeline/stages/*` must not import Supabase; database lookups are passed in as functions so tests can use an in-memory fake.
- Check stages are listed in order in `lib/pipeline/stages/index.js`; demo data is in `lib/samples/scenarios.js` (fresh identifiers per build, so demos can be repeated). Every check returns `{ ruleId, label, severity, message, field?, fix? }` where severity is `PASS | INFO | REVIEW | FIX | BLOCK | SKIPPED`. Decision precedence lives only in `lib/pipeline/decide.js`.
- **Rules change together:** code in `lib/validation`/`lib/pipeline`, `docs/DECISION_RULES.md`, `lib/rules-catalog.js`, tests, and `RULES_VERSION` in `lib/constants.js`.
- In App Router pages and route handlers, `params` is a Promise — `const { id } = await params`. Check the installed Next.js version's docs (`node_modules/next/dist/docs` or nextjs.org) before using an API you are unsure of.

## Honesty rules (graded on these — never break them)

- **No fake processing.** The live run view shows only what the server reports. The only delay allowed is the labelled pacing delay (`DEMO_STAGE_DELAY_MS`), and the UI must say it's on.
- **Local checks ≠ external verification.** Never label PAN/GST/bank as "verified". Stage 7 "External verification" is always `skipped — not integrated`. Approved results always show the "local checks only" notice.
- A check that couldn't run is `SKIPPED` with a reason, never `PASS`. A crash marks the run `error` with no decision.
- Don't claim to read document contents — there is no OCR.

## Privacy & data rules

- Full bank account numbers: never stored in plain text, never logged, never sent to the browser. Store `account_number_enc` (AES-256-GCM), `account_last4`, `account_fingerprint` (HMAC). Display as `XXXXXX1234`.
- Mask PAN/GSTIN in list views. Documents only via 60-second signed URLs.
- All demo data is synthetic. Never use real people's or companies' identifiers.
- Never commit `.env.local` or any key. Keep `.env.example` up to date with variable *names* only.

## Environment variables

```
SUPABASE_URL=                    # server only
SUPABASE_SERVICE_ROLE_KEY=       # server only
ENCRYPTION_KEY=                  # 32-byte base64, server only (AES-256-GCM)
FINGERPRINT_SECRET=              # server only (HMAC for account fingerprints)
DEMO_STAGE_DELAY_MS=500          # visible pacing between stages; 0 to disable
```

## Workflow per phase

1. Work only on the current phase in `PROJECT_PLAN.md` §10. Don't build ahead.
2. Write/extend tests alongside the code. Run `npm test` and `npm run build`; fix every failure.
3. Update `PROGRESS.md` (done, test results, known issues, next).
4. Commit with a clear message (`Phase N: …`). Don't push or deploy without the owner's go-ahead unless the phase says to. **A push to `main` deploys to production** (https://onramp-vendors.vercel.app), so run tests and the build first.
5. Summarise what was completed, explain new files simply, and say what's next.

Prefer a complete working app over extra features. If time runs short, cut Phase 7 items first.
