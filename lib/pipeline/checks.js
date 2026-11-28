// Every rule produces a "check": one small result object with the same shape.
// { ruleId, label, severity, message, field?, fix? }
// What each severity means is explained in docs/DECISION_RULES.md §1.

export const SEVERITIES = ["PASS", "INFO", "REVIEW", "FIX", "BLOCK", "SKIPPED"];

function makeCheck(severity) {
  return (ruleId, label, message, extra = {}) => ({
    ruleId,
    label,
    severity,
    message,
    ...extra,
  });
}

export const passed = makeCheck("PASS");
export const note = makeCheck("INFO");
export const needsReview = makeCheck("REVIEW"); // a person in procurement should look
export const needsFix = makeCheck("FIX"); // extra.fix: what to ask the vendor for
export const blocked = makeCheck("BLOCK"); // identity contradiction or fraud signal
export const skipped = makeCheck("SKIPPED"); // could not run: never counts as a pass

export const isBlank = (value) => String(value ?? "").trim() === "";

// Summarises a stage from its checks, for the run view.
export function stageStatus(checks) {
  const has = (severity) => checks.some((check) => check.severity === severity);
  if (has("BLOCK") || has("FIX")) return "failed";
  if (has("REVIEW")) return "warning";
  if (checks.every((check) => check.severity === "SKIPPED")) return "skipped";
  return "passed";
}
