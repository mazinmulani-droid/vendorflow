// Instant feedback while typing. It runs the SAME rule code as the server, in the
// browser. It is advice only: the server checks everything again and decides.
import { CLOSE_NAME_SCORE, SAME_NAME_SCORE } from "../pipeline/stages/bank-name.js";
import { runConsistency } from "../pipeline/stages/consistency.js";
import { runFormats } from "../pipeline/stages/formats.js";
import { makeGstin } from "../samples/scenarios.js";
import {
  gstinPan,
  gstinStateCode,
  hasValidGstinCheckDigit,
  isGstinFormat,
  isValidIfsc,
  isValidPan,
} from "../validation/identifiers.js";
import { nameSimilarity } from "../validation/name-match.js";
import { normaliseSubmission } from "../validation/normalise.js";
import { BANKS, GST_STATES, PAN_HOLDER_TYPES } from "../validation/reference-data.js";

// ---- The "try the rules" panel on the home page ----

const PLAYGROUND_RULES = ["R-FMT-01", "R-FMT-02", "R-FMT-03", "R-FMT-04", "R-FMT-05", "R-XF-01"];

export function checkIdentifiers({ pan, gstin }) {
  const input = normaliseSubmission({ pan, gstin, gstRegistered: true });
  return [...runFormats(input), ...runConsistency(input)].filter((check) =>
    PLAYGROUND_RULES.includes(check.ruleId)
  );
}

const SAMPLE_PAN = "ZZACA1234K";
const good = makeGstin("27", SAMPLE_PAN);
const nextDigit = (digit) => String((Number(digit) + 1) % 10);

// Invented values that show what each kind of problem looks like.
export const PLAYGROUND_SAMPLES = [
  { key: "valid", label: "Valid pair", pan: SAMPLE_PAN, gstin: good },
  {
    key: "typo",
    label: "One typo",
    pan: SAMPLE_PAN,
    gstin: good.slice(0, 7) + nextDigit(good[7]) + good.slice(8),
  },
  { key: "other", label: "Another taxpayer", pan: SAMPLE_PAN, gstin: makeGstin("27", "ZZFCC9999Q") },
];

// ---- Hints under form fields ----

const hint = (tone, text) => ({ tone, text });
const counting = (value, length) => hint("info", `${value.length} of ${length} characters`);

function panHint({ pan }) {
  if (pan.length < 10) return counting(pan, 10);
  if (!isValidPan(pan)) return hint("warn", "Expected 5 letters, 4 digits, 1 letter");
  const holder = PAN_HOLDER_TYPES[pan[3]];
  return holder ? hint("good", `Well formed. Holder type: ${holder}`) : hint("warn", "4th letter is not a holder type");
}

function gstinHint({ gstin, pan, stateCode }) {
  if (gstin.length < 15) return counting(gstin, 15);
  if (!isGstinFormat(gstin)) return hint("warn", "Not in the GSTIN format");
  if (!hasValidGstinCheckDigit(gstin)) return hint("warn", "Check digit does not match: possible typo");
  if (isValidPan(pan) && gstinPan(gstin) !== pan) return hint("warn", "Contains a different PAN");
  const state = GST_STATES[gstinStateCode(gstin)];
  if (stateCode && gstinStateCode(gstin) !== stateCode) {
    return hint("warn", `Registered in ${state?.name ?? "another state"}, not the selected state`);
  }
  return hint("good", `Check digit matches${state ? `. ${state.name}` : ""}`);
}

function ifscHint({ ifsc }) {
  if (ifsc.length < 11) return counting(ifsc, 11);
  if (!isValidIfsc(ifsc)) return hint("warn", "Expected 4 letters, a zero, then 6 characters");
  const bank = BANKS[ifsc.slice(0, 4)];
  return hint("good", bank ? `Well formed. ${bank.name}` : "Well formed. Bank not in the local list");
}

function confirmationHint({ accountNumber }, confirmation) {
  if (!accountNumber) return hint("info", "Enter the account number first");
  return confirmation === accountNumber
    ? hint("good", "Both entries match")
    : hint("warn", "Does not match yet");
}

// Returns { tone: "good" | "warn" | "info", text } or null when there is nothing to say.
export function fieldHint(name, values) {
  const clean = normaliseSubmission(values);
  const confirmation = String(values.confirmAccountNumber ?? "").replace(/\s+/g, "");

  if (name === "pan") return clean.pan ? panHint(clean) : null;
  if (name === "gstin") return clean.gstin ? gstinHint(clean) : null;
  if (name === "ifsc") return clean.ifsc ? ifscHint(clean) : null;
  if (name === "confirmAccountNumber") {
    return confirmation ? confirmationHint(clean, confirmation) : null;
  }
  return null;
}

// How alike the legal name and account holder are, and what the rules would do.
export function nameMatchPreview(values) {
  const { legalName, bankAccountHolder, contactName, entityType } = normaliseSubmission(values);
  if (!legalName || !bankAccountHolder) return null;

  const score = nameSimilarity(legalName, bankAccountHolder);
  const percent = Math.floor(score * 100);
  if (score >= SAME_NAME_SCORE) return { percent, tone: "good", text: "Treated as the same name" };
  if (score >= CLOSE_NAME_SCORE) return { percent, tone: "info", text: "Close: procurement would confirm" };
  if (entityType === "sole_proprietorship" && nameSimilarity(contactName, bankAccountHolder) >= SAME_NAME_SCORE) {
    return { percent, tone: "good", text: "Proprietor's own account: acceptable" };
  }
  return { percent, tone: "warn", text: "Different name: a bank letter would be requested" };
}
