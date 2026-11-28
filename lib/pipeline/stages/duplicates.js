// Stage 5: has this PAN, bank account or contact been seen before? (R-DUP rules)
//
// The stage does not talk to the database itself. It receives a function,
// findRelated(submission), that returns other submissions sharing any of these
// values. The app passes a database query; the tests pass a plain list.
//
// Each related record: { id, referenceCode, status, createdAt, pan,
//                        accountFingerprint, email, phone }
import { blocked, isBlank, needsReview, note, passed, skipped } from "../checks.js";

const listRefs = (records) => records.map((record) => record.referenceCode).join(", ");

function checkAlreadyOnboarded({ pan }, others) {
  const [ruleId, label] = ["R-DUP-01", "Already onboarded"];
  if (isBlank(pan)) return skipped(ruleId, label, "Needs a PAN to compare.");

  const approved = others.filter((other) => other.pan === pan && other.status === "approved");
  if (approved.length > 0) {
    return blocked(ruleId, label, `Already onboarded as ${listRefs(approved)} with the same PAN.`, {
      field: "pan",
      relatedReference: approved[0].referenceCode,
    });
  }
  return passed(ruleId, label, "No approved vendor has this PAN.");
}

function checkBankAccountReuse({ pan, accountFingerprint }, others) {
  const [ruleId, label] = ["R-DUP-02", "Bank account used by another vendor"];
  if (isBlank(accountFingerprint) || isBlank(pan)) {
    return skipped(ruleId, label, "Needs a PAN and an account number to compare.");
  }

  const reused = others.filter(
    (other) =>
      other.accountFingerprint === accountFingerprint &&
      other.pan !== pan &&
      ["approved", "pending"].includes(other.status)
  );
  if (reused.length > 0) {
    return blocked(
      ruleId,
      label,
      `This bank account is already used by ${listRefs(reused)} under a different PAN. Possible payment diversion.`,
      { field: "accountNumber", relatedReference: reused[0].referenceCode }
    );
  }
  return passed(ruleId, label, "No other vendor uses this bank account.");
}

function checkSharedContact({ pan, email, phone }, others) {
  const [ruleId, label] = ["R-DUP-03", "Contact details shared"];
  if (isBlank(pan) || (isBlank(email) && isBlank(phone))) {
    return skipped(ruleId, label, "Needs a PAN and an email or phone number to compare.");
  }

  const sharing = others.filter(
    (other) =>
      other.pan !== pan &&
      ["approved", "pending", "rejected"].includes(other.status) &&
      ((!isBlank(email) && other.email === email) || (!isBlank(phone) && other.phone === phone))
  );
  if (sharing.length > 0) {
    return needsReview(ruleId, label, `Email or phone is also on ${listRefs(sharing)}, which has a different PAN.`);
  }
  return passed(ruleId, label, "Contact details are not shared with another vendor.");
}

function checkResubmission({ pan, createdAt }, others) {
  const [ruleId, label] = ["R-DUP-04", "Earlier submissions"];
  if (isBlank(pan)) return skipped(ruleId, label, "Needs a PAN to compare.");

  const earlier = others.filter(
    (other) =>
      other.pan === pan &&
      ["pending", "rejected"].includes(other.status) &&
      (!createdAt || !other.createdAt || other.createdAt < createdAt)
  );
  if (earlier.length > 0) {
    const history = earlier.map((other) => `${other.referenceCode} (${other.status})`).join(", ");
    return note(ruleId, label, `Resubmission: this PAN was submitted before as ${history}.`);
  }
  return passed(ruleId, label, "No earlier unresolved submissions for this PAN.");
}

export async function runDuplicates(submission, { findRelated }) {
  const related = await findRelated(submission);
  // A submission is never compared with itself (important when re-running).
  const others = related.filter((other) => !submission.id || other.id !== submission.id);

  return [
    checkAlreadyOnboarded(submission, others),
    checkBankAccountReuse(submission, others),
    checkSharedContact(submission, others),
    checkResubmission(submission, others),
  ];
}
