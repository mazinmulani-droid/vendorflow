// Stage 8: turns all the checks into one outcome. This is the only place where
// decision precedence is defined (docs/DECISION_RULES.md §1):
//   any BLOCK → Rejected, else any FIX → Pending (vendor),
//   else any REVIEW → Pending (procurement), else Approved.
import { SEVERITIES } from "./checks.js";

export const NEXT_ACTIONS = {
  approved: "Ready for external verification and ERP setup",
  awaitingVendor: "Awaiting vendor corrections",
  awaitingReview: "Awaiting procurement review",
  rejected: "Closed as rejected",
};

const ruleList = (checks) => [...new Set(checks.map((check) => check.ruleId))].join(", ");
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

const toReason = ({ ruleId, label, severity, message }) => ({ ruleId, label, severity, message });

export function decide(checks) {
  if (!Array.isArray(checks) || checks.length === 0) {
    throw new Error("Cannot make a decision without check results.");
  }
  const unknown = checks.find((check) => !SEVERITIES.includes(check.severity));
  if (unknown) throw new Error(`Unknown severity "${unknown.severity}" from ${unknown.ruleId}.`);

  const withSeverity = (severity) => checks.filter((check) => check.severity === severity);
  const blocks = withSeverity("BLOCK");
  const fixes = withSeverity("FIX");
  const reviews = withSeverity("REVIEW");

  const outcome = (decision, nextAction, summary, deciding) => ({
    decision,
    nextAction,
    summary,
    reasons: deciding.map(toReason),
  });

  if (blocks.length > 0) {
    return outcome(
      "rejected",
      NEXT_ACTIONS.rejected,
      `Rejected: ${plural(blocks.length, "blocking issue")} (${ruleList(blocks)}).`,
      blocks
    );
  }
  if (fixes.length > 0) {
    return outcome(
      "pending",
      NEXT_ACTIONS.awaitingVendor,
      `Pending: ${plural(fixes.length, "item")} for the vendor to correct (${ruleList(fixes)}).`,
      [...fixes, ...reviews]
    );
  }
  if (reviews.length > 0) {
    return outcome(
      "pending",
      NEXT_ACTIONS.awaitingReview,
      `Pending: ${plural(reviews.length, "item")} for procurement to review (${ruleList(reviews)}).`,
      reviews
    );
  }
  // Safety: "nothing failed" is not enough. Something must actually have passed.
  if (!checks.some((check) => check.severity === "PASS")) {
    throw new Error("Cannot approve: no check passed.");
  }
  return outcome(
    "approved",
    NEXT_ACTIONS.approved,
    "All local checks passed. External verification was not performed.",
    []
  );
}
