// Stage 1: are the required details present? (R-REQ rules)
import { ENTITY_TYPES, GST_STATES } from "../../validation/reference-data.js";
import { isBlank, needsFix, note, passed, skipped } from "../checks.js";

const REQUIRED_TEXT_FIELDS = [
  ["legalName", "legal name"],
  ["contactName", "authorised signatory or proprietor name"],
  ["email", "email address"],
  ["phone", "phone number"],
  ["addressLine", "address"],
  ["city", "city"],
  ["pincode", "pincode"],
  ["pan", "PAN"],
  ["bankAccountHolder", "bank account holder name"],
  ["bankName", "bank name"],
  ["ifsc", "IFSC code"],
  ["accountNumber", "bank account number"],
];

function missingFields(submission) {
  const missing = REQUIRED_TEXT_FIELDS.filter(([key]) => isBlank(submission[key])).map(
    ([, label]) => label
  );
  // Fields with a fixed set of answers also count as missing if the answer is not one of them.
  if (!ENTITY_TYPES[submission.entityType]) missing.push("entity type");
  if (!GST_STATES[submission.stateCode]) missing.push("state");
  if (typeof submission.gstRegistered !== "boolean") missing.push("GST registration status");
  return missing;
}

function checkRequiredFields(submission) {
  const missing = missingFields(submission);
  const label = "Required details";

  if (missing.length === 0) {
    return passed("R-REQ-01", label, "All required details are present.");
  }
  return needsFix("R-REQ-01", label, `Missing: ${missing.join(", ")}.`, {
    fix: `Please provide: ${missing.join(", ")}.`,
  });
}

function checkGstinPresent({ gstRegistered, gstin }) {
  const label = "GSTIN provided";

  if (gstRegistered === false) {
    return note("R-REQ-02", label, "Vendor declares they are not GST registered, so no GSTIN is needed.");
  }
  if (gstRegistered !== true) {
    return skipped("R-REQ-02", label, "GST registration status was not answered.");
  }
  if (isBlank(gstin)) {
    return needsFix("R-REQ-02", label, "Vendor says they are GST registered but gave no GSTIN.", {
      field: "gstin",
      fix: "You indicated that you are GST registered. Please provide your GSTIN.",
    });
  }
  return passed("R-REQ-02", label, "GSTIN provided.");
}

function checkAccountConfirmation({ accountNumber, accountConfirmMatch }) {
  const label = "Account number confirmation";

  if (isBlank(accountNumber)) {
    return skipped("R-REQ-03", label, "No account number was entered.");
  }
  if (accountConfirmMatch !== true) {
    return needsFix("R-REQ-03", label, "The account number and its confirmation do not match.", {
      field: "accountNumber",
      fix: "The two bank account numbers you entered do not match. Please enter the account number again.",
    });
  }
  return passed("R-REQ-03", label, "Both account number entries match.");
}

// Catches a contradiction that would otherwise skip every GSTIN check.
function checkUndeclaredGstin({ gstRegistered, gstin }) {
  if (gstRegistered !== false) return [];
  const label = "GST declaration";

  if (isBlank(gstin)) {
    return [passed("R-REQ-04", label, "No GSTIN entered, consistent with the declaration.")];
  }
  return [
    needsFix("R-REQ-04", label, "A GSTIN was entered although the vendor declares no GST registration.", {
      field: "gstRegistered",
      fix: "You entered a GSTIN but marked yourself as not GST registered. Please confirm which is correct.",
    }),
  ];
}

export function runIntake(submission) {
  return [
    checkRequiredFields(submission),
    checkGstinPresent(submission),
    checkAccountConfirmation(submission),
    ...checkUndeclaredGstin(submission),
  ];
}
