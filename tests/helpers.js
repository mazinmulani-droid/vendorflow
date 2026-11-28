// Shared test helpers. They run the real check stages with a plain list in place
// of the database.
import { decide } from "@/lib/pipeline/decide";
import { buildFollowUp } from "@/lib/pipeline/follow-up";
import { CHECK_STAGES } from "@/lib/pipeline/stages";
import { buildScenario } from "@/lib/samples/scenarios";
import { normaliseSubmission } from "@/lib/validation/normalise";

// Turns form values into what the checks receive. In the app, the server will do
// this and create the fingerprint with a secret key.
export function toInput(form) {
  const clean = normaliseSubmission(form);
  const confirmation = String(form.confirmAccountNumber ?? "").replace(/\s+/g, "");
  return {
    ...clean,
    accountConfirmMatch: clean.accountNumber !== "" && clean.accountNumber === confirmation,
    accountFingerprint: clean.accountNumber
      ? `fingerprint:${clean.ifsc.slice(0, 4)}:${clean.accountNumber}`
      : "",
  };
}

// A valid submission (the happy path) with some fields replaced.
export const validInput = (changes = {}) =>
  toInput({ ...buildScenario("happy_path", 1234), ...changes });

// How an already-saved submission looks to the duplicate checks.
export function asRecord(input, { referenceCode, status, id, createdAt }) {
  const { pan, accountFingerprint, email, phone } = input;
  return { id, referenceCode, status, createdAt, pan, accountFingerprint, email, phone };
}

export async function evaluate(input, savedRecords = []) {
  const context = { findRelated: async () => savedRecords };
  const stages = [];
  for (const stage of CHECK_STAGES) {
    stages.push({ key: stage.key, checks: await stage.run(input, context) });
  }
  const checks = stages.flatMap((stage) => stage.checks);
  const outcome = decide(checks);
  const followUp = buildFollowUp({ referenceCode: "VF-00042", submission: input, outcome, checks });
  return { stages, checks, outcome, followUp };
}

// The severities produced by one rule, for example ["PASS"] or ["FIX", "REVIEW"].
export const severities = (checks, ruleId) =>
  checks.filter((check) => check.ruleId === ruleId).map((check) => check.severity);
