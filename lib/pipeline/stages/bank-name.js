// Stage 4: does the bank account belong to this vendor, judging by the name?
// (R-NM rules)
import { nameSimilarity } from "../../validation/name-match.js";
import { isBlank, needsFix, needsReview, note, passed, skipped } from "../checks.js";

export const SAME_NAME_SCORE = 0.9; // at or above: treated as the same name
export const CLOSE_NAME_SCORE = 0.7; // at or above: close, a person should confirm

const LABEL = "Bank account holder name";

// Rounded down so that a score just under a threshold is never shown as reaching it.
const percent = (score) => `${Math.floor(score * 100)}%`;

export function runBankName(submission) {
  const { legalName, bankAccountHolder, contactName, entityType } = submission;

  if (isBlank(legalName) || isBlank(bankAccountHolder)) {
    return [skipped("R-NM-01", LABEL, "Needs both a legal name and an account holder name.")];
  }

  const score = nameSimilarity(legalName, bankAccountHolder);
  const compared = `"${bankAccountHolder}" compared with "${legalName}": ${percent(score)} similar.`;
  const extra = { field: "bankAccountHolder", score };

  if (score >= SAME_NAME_SCORE) {
    return [passed("R-NM-01", LABEL, compared, extra)];
  }
  if (score >= CLOSE_NAME_SCORE) {
    return [
      needsReview("R-NM-02", LABEL, `${compared} Close but not exact; procurement to confirm.`, extra),
    ];
  }

  // A sole proprietor and their business are the same legal person, so an
  // account in the proprietor's own name is acceptable.
  const isProprietorsAccount =
    entityType === "sole_proprietorship" &&
    nameSimilarity(contactName, bankAccountHolder) >= SAME_NAME_SCORE;

  if (isProprietorsAccount) {
    return [
      note(
        "R-NM-03",
        LABEL,
        `${compared} The account is in the proprietor's personal name (${contactName}), which is acceptable for a sole proprietorship.`,
        extra
      ),
    ];
  }

  // Two results on purpose: the vendor must send proof, and procurement is alerted.
  return [
    needsFix("R-NM-04", LABEL, `${compared} The account appears to belong to a different name.`, {
      ...extra,
      fix: `The bank account holder name "${bankAccountHolder}" does not match your legal name "${legalName}". Please send a bank letter, or a cancelled cheque printed with your legal name, for an account held in that name.`,
    }),
    needsReview("R-NM-04", LABEL, "Procurement to confirm account ownership before any payment.", extra),
  ];
}
