# VendorFlow — Validation & Decision Rules

Rules version: **2026.11-v1** (stored on every run as `rules_version`).
If you change a rule in code, change it here too and bump the version.

---

## 1. How a decision is made

Every check produces one result with a **severity**:

| Severity | Meaning | Effect on outcome | Goes in vendor follow-up? |
|---|---|---|---|
| `PASS` | Check passed | none | no |
| `INFO` | Worth recording, not a problem | none | no |
| `REVIEW` | A human in procurement should look | → Pending | no (internal note) |
| `FIX` | The vendor must correct or supply something | → Pending | **yes**, with plain-language instructions |
| `BLOCK` | Identity contradiction or fraud signal | → Rejected | generic message only |

**Decision precedence (applied in Stage 8):**

1. Any `BLOCK` → **REJECTED**
2. Otherwise any `FIX` → **PENDING**, next action = *Awaiting vendor corrections*
3. Otherwise any `REVIEW` → **PENDING**, next action = *Awaiting procurement review*
4. Otherwise → **APPROVED (local checks)**, next action = *Ready for external verification & ERP setup*

The decision card shows which rule(s) decided the outcome (the BLOCK rules for a rejection, the FIX/REVIEW rules for pending).

**Safety rule:** a decision is refused (error) if there are no check results or a severity is unrecognised, and **Approved** is refused unless at least one check actually passed.

**A check that cannot run is never a pass.** If a field needed by a check is missing, that check is recorded as `skipped` with the reason, and the missing field is already caught as `FIX` by Stage 1. If code throws an error, the run is marked `error` and no decision is produced.

## 2. Local checks vs external verification

| What we do (local) | What we do **not** do (needs real integration) |
|---|---|
| Format rules, check digits, cross-field consistency | Confirm the PAN exists and the name matches (Protean/NSDL PAN verification) |
| Compare data across our own past submissions | Confirm the GSTIN is active and registered to this business (GSTN API) |
| Check documents exist and are genuinely PDF/PNG/JPEG | Confirm the bank account exists and the holder name (penny-drop) |
| Look up bank code in a small local reference table | Read document contents (OCR) |

Stage 7 lists the external checks as **skipped — not integrated**. "Approved" always shows the notice: *"Passed all local checks. External PAN, GST and bank verification are not integrated in this build."*

## 3. Input fields

| Field | Required | Notes |
|---|---|---|
| Legal name | yes | as registered |
| Trade name | no | |
| Entity type | yes | `private_limited`, `public_limited`, `llp`, `partnership`, `sole_proprietorship`, `huf`, `trust` |
| Authorised signatory / proprietor name | yes | for sole proprietors, this is the proprietor |
| Email, phone | yes | |
| Address, city, state, pincode | yes | state chosen from a list → GST state code |
| PAN | yes | |
| GST registered? | yes | yes/no |
| GSTIN | if GST registered | |
| Bank account holder name, bank name, IFSC | yes | |
| Account number + confirm account number | yes | encrypted at rest, only last 4 shown |
| Documents | see R-DOC-01 | PAN card, cancelled cheque/bank letter, GST certificate, optional MSME certificate |

## 4. Rules by stage

### Stage 1 — Intake & completeness

| ID | Rule | Fail severity | Vendor-facing fix text (abridged) |
|---|---|---|---|
| R-REQ-01 | Every required field is present and non-blank | FIX | "Please provide: {missing fields}." |
| R-REQ-02 | If GST registered = yes, GSTIN is provided | FIX | "You indicated you're GST registered — please provide your GSTIN." |
| R-REQ-03 | Account number and confirmation match | FIX | "The two bank account numbers you entered don't match. Please re-enter." |
| R-REQ-04 | If GST registered = no, no GSTIN is entered | FIX | "You entered a GSTIN but marked yourself as not GST registered. Please confirm which is correct." |

### Stage 2 — Identifier formats

| ID | Rule | Fail severity |
|---|---|---|
| R-FMT-01 | PAN matches `^[A-Z]{5}[0-9]{4}[A-Z]$` | FIX |
| R-FMT-02 | PAN 4th character is a valid holder type: P, C, H, F, A, T, B, L, J, G | FIX |
| R-FMT-03 | GSTIN matches `^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$` | FIX |
| R-FMT-04 | GSTIN first two digits are a real GST state code | FIX |
| R-FMT-05 | GSTIN 15th character equals the computed check digit (see §5) | FIX — message says "this looks like a typo" |
| R-FMT-06 | IFSC matches `^[A-Z]{4}0[A-Z0-9]{6}$` | FIX |
| R-FMT-07 | Account number is 9–18 digits | FIX |
| R-FMT-08 | Email is a valid address; phone is an Indian mobile (`^[6-9][0-9]{9}$`, optional +91); pincode `^[1-9][0-9]{5}$` | FIX |

Inputs are trimmed and upper-cased before identifier checks (`aapca1234k ` → `AAPCA1234K`).

### Stage 3 — Cross-field consistency

| ID | Rule | Fail severity | Why this severity |
|---|---|---|---|
| R-XF-01 | GSTIN characters 3–12 equal the submitted PAN | **BLOCK** | A GSTIN embeds its holder's PAN. If they differ, the GSTIN belongs to a different taxpayer — an identity contradiction. |
| R-XF-02 | PAN 4th character matches declared entity type (C → private/public limited; F → LLP/partnership; P → sole proprietorship; H → HUF; T → trust) | FIX | Common honest mistake: a director's personal PAN entered for a company. |
| R-XF-03 | PAN 5th character equals first letter of the legal name (ignoring "The", "M/s"); for sole proprietors, first letter of the proprietor's surname | REVIEW | Real-world convention with exceptions, so a human checks rather than auto-reject. |
| R-XF-04 | GSTIN state code equals the declared state's code | FIX | Multi-state businesses have a GSTIN per state; ask for the one matching the billing address. |
| R-XF-05 | IFSC bank code (first 4 letters) matches the declared bank name, using the local reference table | FIX on mismatch; SKIPPED "not in local table — not checked" if code unknown | We only claim what our table can support. |
| R-XF-06 | Pincode first digit is consistent with the declared state's postal region | REVIEW | Cheap signal of a wrong address; not conclusive. |

### Stage 4 — Bank account name match

Names are normalised: upper-case, punctuation removed, legal suffixes removed (PRIVATE LIMITED, PVT LTD, LIMITED, LTD, LLP, M/S, THE, & CO), spaces collapsed. Similarity = the higher of token overlap (Jaccard) and edit-distance ratio, from 0 to 1.

| ID | Condition | Result |
|---|---|---|
| R-NM-01 | similarity(legal name, account holder) ≥ 0.90 | PASS |
| R-NM-02 | 0.70 ≤ similarity < 0.90 | REVIEW — "Close but not exact; procurement to confirm" |
| R-NM-03 | similarity < 0.70 **and** entity type = sole proprietorship **and** similarity(proprietor name, account holder) ≥ 0.90 | INFO — "Account is in the proprietor's personal name, acceptable for a sole proprietorship" |
| R-NM-04 | similarity < 0.70 otherwise | FIX + REVIEW — vendor asked for a bank letter or cancelled cheque printed with the legal name; flagged for procurement |

### Stage 5 — Duplicates & fraud signals (database lookups)

Compared against *other* submissions only.

| ID | Rule | Severity |
|---|---|---|
| R-DUP-01 | PAN already belongs to an **approved** vendor | **BLOCK** — "Already onboarded as VF-xxxxx" |
| R-DUP-02 | Bank account fingerprint is used by a submission with a **different PAN** (approved or pending) | **BLOCK** — classic payment-diversion pattern |
| R-DUP-03 | Email or phone is used by a submission with a different PAN | REVIEW |
| R-DUP-04 | Same PAN has an earlier **pending** or **rejected** submission | INFO — "Resubmission of VF-xxxxx (previous outcome: …)" |

### Stage 6 — Documents

| ID | Rule | Fail severity |
|---|---|---|
| R-DOC-01 | Required documents present: **PAN card** (always), **cancelled cheque or bank letter** (always), **GST certificate** (if GST registered). MSME certificate optional. | FIX |
| R-DOC-02 | File type detected from its first bytes (PDF `%PDF`, PNG `89 50 4E 47`, JPEG `FF D8 FF`) is allowed **and** matches the file extension | FIX — "{file} isn't a valid PDF/image, please re-upload" |
| R-DOC-03 | File is not empty and ≤ 2 MB | FIX (oversized files are refused at upload) |
| R-DOC-04 | Always recorded: "Document contents were not read (no OCR in this build)" | INFO |

### Stage 7 — External verification

Always `skipped`. Never affects the decision and never shown as passed.

| ID | Check | Result |
|---|---|---|
| R-EXT-01 | PAN verification (Protean/NSDL) | SKIPPED — not integrated |
| R-EXT-02 | GSTIN status lookup (GST network) | SKIPPED — not integrated |
| R-EXT-03 | Bank account verification (penny-drop) | SKIPPED — not integrated |

### Stage 8 — Decision

Applies §1 precedence. Saves `decision`, `next_action`, `decision_summary`, and `reasons` (the deciding rule IDs and messages).

### Stage 9 — Follow-up message

| Outcome | Vendor email draft | Internal notes |
|---|---|---|
| Approved | Short welcome/confirmation (draft) | any INFO notes |
| Pending — vendor | Numbered list: one item per FIX check, using its fix text; reference code; reply instructions | REVIEW items |
| Pending — procurement | "We're reviewing your submission" holding message | REVIEW items with details |
| Rejected — identity contradiction (R-XF-01) | States the GSTIN doesn't correspond to the PAN provided; invites a new, corrected application | full detail |
| Rejected — fraud signal (R-DUP-02) | Deliberately generic: "we were unable to complete verification of the details provided". Used whenever R-DUP-02 is among the blocking rules | full detail, including the other submission's reference |
| Rejected — duplicate only (R-DUP-01) | Says a vendor with this PAN is already registered and cites that reference (if R-XF-01 also blocks, the R-XF-01 message is used) | full detail |

Messages are drafts shown in the app with a copy button. Nothing is emailed.

## 5. GSTIN check-digit algorithm

```
chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
sum = 0
for i in 0..13:                     # first 14 characters
    v = index of gstin[i] in chars
    factor = 1 if i is even else 2
    p = v * factor
    sum += floor(p / 36) + (p mod 36)
check = chars[(36 - (sum mod 36)) mod 36]
valid if gstin[14] == check
```

## 6. Reference data (local, partial — stated as such in the UI)

- **GST state codes:** 01 Jammu & Kashmir … 07 Delhi, 09 Uttar Pradesh, 24 Gujarat, 27 Maharashtra, 29 Karnataka, 33 Tamil Nadu, 36 Telangana, 37 Andhra Pradesh, 38 Ladakh, 97 Other Territory (full list in code).
- **PAN holder types:** P individual, C company, H HUF, F firm/LLP, A AOP, T trust, B BOI, L local authority, J artificial juridical person, G government.
- **IFSC bank codes (sample of ~12):** SBIN State Bank of India, HDFC HDFC Bank, ICIC ICICI Bank, UTIB Axis Bank, KKBK Kotak Mahindra Bank, PUNB Punjab National Bank, BARB Bank of Baroda, CNRB Canara Bank, UBIN Union Bank of India, IDIB Indian Bank, YESB Yes Bank, INDB IndusInd Bank.
- **Pincode first digit → region:** 1 Delhi/Haryana/Punjab/HP/J&K/Chandigarh · 2 UP/Uttarakhand · 3 Rajasthan/Gujarat/DNH-DD · 4 Maharashtra/MP/Chhattisgarh/Goa · 5 AP/Telangana/Karnataka · 6 Kerala/Tamil Nadu/Puducherry/Lakshadweep · 7 West Bengal/Odisha/North-East/A&N · 8 Bihar/Jharkhand.
