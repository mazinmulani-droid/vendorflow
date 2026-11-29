# VendorFlow — Automated Vendor Onboarding Platform

A vendor submits company, tax, bank and document details. The server runs rule-based checks stage by stage and returns **Approved**, **Pending** or **Rejected** with the reasons.

**Live demo: https://vendorflow-lemon.vercel.app**

**Current state: build complete (Phases 0–6) and polished.** Submit a vendor, watch each verification stage run, and see the decision and drafted vendor message. The dashboard shows every submission and run, and the rules page explains the decisions. Tested on the live site: [docs/ACCEPTANCE_TESTS.md](docs/ACCEPTANCE_TESTS.md). See [PROGRESS.md](PROGRESS.md).

Built with Next.js (App Router), React, JavaScript, Tailwind CSS and Supabase.

## Run it on your computer

You need Node.js 22.12 or newer. Run these inside the `vendorflow` folder.

Install packages (first time only):

```bash
npm install
```

Start the app, then open http://localhost:3000 (press `Ctrl+C` to stop):

```bash
npm run dev
```

The page loads without any setup. The "Database" line says *Not configured* until you finish the steps below.

## One-time setup

### 1. Supabase (database and file storage)

1. Sign up at https://supabase.com and create a new project.
2. Open **SQL Editor → New query**, paste the whole of [supabase/schema.sql](supabase/schema.sql), and press **Run**.
3. Create your private settings file:

```bash
cp .env.example .env.local
```

4. Open `.env.local` in your editor and fill in:
   - `SUPABASE_URL` — Project Settings → Data API → Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` — Project Settings → API Keys → a *secret* key (or the legacy `service_role` key)
   - `ENCRYPTION_KEY` and `FINGERPRINT_SECRET` — run this command twice and paste one result into each:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

5. Check everything (it prints PASS or FAIL, never your keys):

```bash
npm run check:setup
```

Keep `.env.local` private. Git ignores it. Do not paste keys into chats or commits.

### 2. GitHub (version control)

Create an **empty** repository at https://github.com/new (no README, no .gitignore). Then, replacing `YOUR-NAME`:

```bash
git remote add origin https://github.com/YOUR-NAME/vendorflow.git
```

```bash
git push -u origin main
```

### 3. Vercel (public web address)

1. Sign up at https://vercel.com with your GitHub account.
2. **Add New → Project**, import the `vendorflow` repository. Vercel detects Next.js; leave the build settings as they are.
3. Under **Environment Variables**, add the same names and values as your `.env.local`.
4. Press **Deploy**. Open the address Vercel gives you: "Database" should say *Ready*.

Every later `git push` redeploys automatically. If you change a variable in Vercel, redeploy for it to take effect.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Local development server |
| `npm test` | Automated tests |
| `npm run lint` | Code style and mistake checks |
| `npm run build` | Production build (what Vercel runs) |
| `npm run check:setup` | Checks settings, database tables and storage bucket |
| `npm run submit:sample -- happy_path` | Sends a synthetic submission to the app running locally |
| `npm run verify -- VF-00001` | Runs verification and prints each stage as it arrives |
| `npm run seed -- <address>` | Makes sure the baseline vendor for scenarios E3 and E6 exists |
| `npm run acceptance -- <address>` | Runs the acceptance tests (creates synthetic submissions) |
| `npm run samples` | Recreates the sample documents in `public/samples/` |
| `npm run inspect -- VF-00001` | Shows how a submission is stored and checks it is protected |

## Folder guide

| Folder | Contents |
|---|---|
| `app/` | Pages (`page.js`) and API endpoints (`app/api/.../route.js`) |
| `components/` | Reusable pieces of the user interface |
| `lib/` | Logic: verification rules (`validation/`, `pipeline/`), demo data (`samples/`), Supabase connection |
| `scripts/` | Command-line helpers |
| `tests/` | Automated tests |
| `supabase/` | Database definition |
| `docs/` | Decision rules and acceptance tests |

Design rules are in [design.md](design.md); the build plan is in [PROJECT_PLAN.md](PROJECT_PLAN.md).
