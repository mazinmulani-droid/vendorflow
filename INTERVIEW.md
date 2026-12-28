# Onramp: interview guide

Live: https://onramp-vendors.vercel.app

## Say this first (30 seconds)

"Before a company can pay a new vendor, someone must check their PAN, GSTIN, bank account and documents. Onramp does those checks with clear rules. You send a form, watch nine stages run live, and get Approved, Pending or Rejected with the exact reasons. It also writes a draft message telling the vendor what to fix."

## Show this (3 minutes)

1. Dashboard: totals, search, filter, **Download CSV**.
2. **New vendor**: fill in a demo scenario, submit, watch the stages appear one by one.
3. Open a rejected vendor and read the reason and its rule number.
4. **Rules** page: every rule the code uses is listed there.

## How it works

```
Form → POST /api/submissions → check files → encrypt account number → Supabase
Run  → POST /api/submissions/:id/runs → 9 stages → each saved, then streamed to the page
```

| Part | File |
|---|---|
| Runs the stages in order | `lib/pipeline/run-pipeline.js` |
| Makes the final decision | `lib/pipeline/decide.js` |
| The checks | `lib/pipeline/stages/`, `lib/validation/` |
| Encryption | `lib/security/crypto.js` |
| All database calls | `lib/db/repository.js` |

**The decision is one short function.** Any BLOCK means Rejected. Otherwise any FIX means Pending with the vendor. Otherwise any REVIEW means Pending with procurement. Otherwise Approved.

## Questions you may get

**Why rules and not AI?** A payment decision must be the same every time and must be explained. Every result here has a rule number.

**How does the live view work?** The server sends one line of JSON after each stage (called NDJSON) in one long response. The page reads lines as they arrive. It is simpler than WebSockets because data only goes one way.

**Is the pause between stages real work?** No. It is a short pause so people can follow, and the page says so. The time shown for each stage is measured without the pause.

**How is the bank account protected?** It is encrypted with AES-256-GCM. The browser only gets the last 4 digits.

**If it is encrypted, how do you find duplicates?** Encryption gives a different result each time, so I also store an HMAC: a one-way code that is always the same for the same bank and account. I compare those codes.

**What if two people start a run together?** The run number is unique for each submission in the database, so the second insert fails and gets a 409.

**What if the server stops in the middle?** The run stays "running". After 60 seconds the next run marks it as interrupted. A failed run never leaves a decision behind.

**How do you compare names?** Remove words like "Pvt Ltd", then take the better of two scores: shared words and edit distance (how many letters must change).

**Why check the file content and not just its name?** Anyone can rename `virus.txt` to `cheque.pdf`. I read the first bytes to find the real type.

**What stops spam on a public form?** The server accepts at most 20 new submissions a minute from everyone together. It counts recent rows in the database, because on Vercel each request can run on a different server, so a counter in memory would not work. It is simple, not exact: requests at the same moment can slip past.

**Why does the CSV add an apostrophe to some names?** A vendor could call itself `=HYPERLINK(...)`. Excel would run that as a formula. The apostrophe keeps it as text.

## Be honest about the limits

- There is no login. Anyone with the link can see the data, so it must only hold made-up data.
- PAN, GST and bank details are not checked with the real government or bank systems. That stage always says "skipped".
- The dashboard lists the latest 200 submissions.

**What I would build next:** reviewer login, approve or override with a record of who did it, then a real bank check.

## Learn it in this order

1. `decide.js` 2. `run-pipeline.js` 3. one stage, `bank-name.js` 4. `crypto.js` 5. `app/api/submissions/route.js`

Practice: change the limit in `lib/constants.js` to 1, submit twice, and see the 429 message.
