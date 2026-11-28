// Stage 9: drafts the message to the vendor, plus notes for procurement.
// Nothing is sent. The vendor message must never reveal internal findings:
// only the "fix" texts, or a fixed wording for rejections.
import { NEXT_ACTIONS } from "./decide.js";

const SIGN_OFF = "Regards,\nProcurement Team";

function email(subject, contactName, paragraphs) {
  const greeting = contactName ? `Dear ${contactName},` : "Hello,";
  return { subject, body: [greeting, ...paragraphs, SIGN_OFF].join("\n\n") };
}

function approvedEmail(reference, business, contactName) {
  return email(`${reference}: vendor registration approved`, contactName, [
    `The registration for ${business} (reference ${reference}) has passed our initial checks.`,
    "Our team will complete bank and tax verification before the first payment and will contact you if anything further is needed.",
  ]);
}

function correctionsEmail(reference, business, contactName, checks) {
  // The same request is never listed twice.
  const requests = [...new Set(checks.filter((c) => c.severity === "FIX").map((c) => c.fix))];
  const list = requests.map((request, index) => `${index + 1}. ${request}`).join("\n");

  return email(`${reference}: action needed on your vendor registration`, contactName, [
    `We reviewed the registration for ${business} and need the following before we can continue:`,
    list,
    `Please reply with the corrected details or documents, quoting reference ${reference}.`,
  ]);
}

function underReviewEmail(reference, business, contactName) {
  return email(`${reference}: your vendor registration is under review`, contactName, [
    `Thank you. The registration for ${business} (reference ${reference}) is being reviewed by our procurement team.`,
    "You do not need to do anything now. We will contact you if we need more information.",
  ]);
}

function rejectionEmail(reference, business, contactName, checks) {
  const blocks = checks.filter((check) => check.severity === "BLOCK");
  const has = (ruleId) => blocks.find((check) => check.ruleId === ruleId);
  const subject = `${reference}: outcome of your vendor registration`;

  // Order matters: if there is any sign of fraud, say as little as possible.
  const onlyKnownReasons = blocks.every((c) => ["R-XF-01", "R-DUP-01"].includes(c.ruleId));

  if (onlyKnownReasons && has("R-XF-01")) {
    return email(subject, contactName, [
      `We are unable to approve the registration for ${business} (reference ${reference}).`,
      "The GSTIN provided does not correspond to the PAN provided.",
      "You are welcome to submit a new application with the correct details.",
    ]);
  }
  if (onlyKnownReasons && has("R-DUP-01")) {
    const existing = has("R-DUP-01").relatedReference;
    return email(subject, contactName, [
      `We are unable to accept the new registration for ${business} (reference ${reference}).`,
      `A vendor with this PAN is already registered with us${existing ? ` under reference ${existing}` : ""}. To change existing details, please contact our procurement team.`,
    ]);
  }
  return email(subject, contactName, [
    `We were unable to complete verification of the details provided for ${business} (reference ${reference}).`,
    "Please contact our procurement team if you have questions.",
  ]);
}

export function buildFollowUp({ referenceCode, submission, outcome, checks }) {
  const business = submission.legalName || "your business";
  const args = [referenceCode, business, submission.contactName];

  let message;
  if (outcome.decision === "approved") message = approvedEmail(...args);
  else if (outcome.decision === "rejected") message = rejectionEmail(...args, checks);
  else if (outcome.nextAction === NEXT_ACTIONS.awaitingVendor) message = correctionsEmail(...args, checks);
  else message = underReviewEmail(...args);

  // Notes for procurement only: everything worth a person's attention.
  const internalNotes = checks
    .filter((check) => ["BLOCK", "REVIEW", "INFO"].includes(check.severity))
    .map(({ ruleId, severity, message: text }) => ({ ruleId, severity, message: text }));

  return { ...message, internalNotes };
}
