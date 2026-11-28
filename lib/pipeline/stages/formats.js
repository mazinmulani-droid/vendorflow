// Stage 2: is each identifier and contact detail written correctly? (R-FMT rules)
import {
  gstinStateCode,
  hasValidGstinCheckDigit,
  isGstinFormat,
  isValidAccountNumber,
  isValidEmail,
  isValidIfsc,
  isValidPan,
  isValidPhone,
  isValidPincode,
} from "../../validation/identifiers.js";
import { GST_STATES, PAN_HOLDER_TYPES } from "../../validation/reference-data.js";
import { isBlank, needsFix, passed, skipped } from "../checks.js";

// Shared shape for "is this value written correctly?" checks.
function formatCheck({ ruleId, label, field, value, isValid, good, bad, fix }) {
  if (isBlank(value)) return skipped(ruleId, label, `${label}: nothing was entered.`, { field });
  if (!isValid(value)) return needsFix(ruleId, label, bad, { field, fix });
  return passed(ruleId, label, good, { field });
}

function panChecks({ pan }) {
  const format = formatCheck({
    ruleId: "R-FMT-01",
    label: "PAN format",
    field: "pan",
    value: pan,
    isValid: isValidPan,
    good: "PAN has the correct format.",
    bad: "PAN must be 5 letters, 4 digits and 1 letter.",
    fix: "Please check your PAN: it should be 5 letters, 4 digits and 1 letter, as printed on your PAN card.",
  });

  const label = "PAN holder type";
  if (!isValidPan(pan)) {
    return [format, skipped("R-FMT-02", label, "Needs a correctly formatted PAN.", { field: "pan" })];
  }
  const holder = PAN_HOLDER_TYPES[pan[3]];
  const holderCheck = holder
    ? passed("R-FMT-02", label, `PAN 4th character "${pan[3]}" means: ${holder}.`, { field: "pan" })
    : needsFix("R-FMT-02", label, `PAN 4th character "${pan[3]}" is not a recognised holder type.`, {
        field: "pan",
        fix: "The 4th character of your PAN is not a valid holder type. Please re-check your PAN.",
      });
  return [format, holderCheck];
}

function gstinChecks({ gstRegistered, gstin }) {
  const rules = [
    ["R-FMT-03", "GSTIN format"],
    ["R-FMT-04", "GSTIN state code"],
    ["R-FMT-05", "GSTIN check digit"],
  ];
  const skipAll = (reason) =>
    rules.map(([ruleId, label]) => skipped(ruleId, label, reason, { field: "gstin" }));

  if (gstRegistered !== true) return skipAll("Not declared as GST registered.");
  if (isBlank(gstin)) return skipAll("No GSTIN was entered.");

  if (!isGstinFormat(gstin)) {
    const format = needsFix("R-FMT-03", "GSTIN format", "GSTIN does not have the 15-character GSTIN format.", {
      field: "gstin",
      fix: "Please check your GSTIN: it should be the 15 characters shown on your GST certificate.",
    });
    const rest = skipAll("Needs a correctly formatted GSTIN.").slice(1);
    return [format, ...rest];
  }

  const state = GST_STATES[gstinStateCode(gstin)];
  return [
    passed("R-FMT-03", "GSTIN format", "GSTIN has the correct format.", { field: "gstin" }),
    state
      ? passed("R-FMT-04", "GSTIN state code", `State code belongs to ${state.name}.`, { field: "gstin" })
      : needsFix("R-FMT-04", "GSTIN state code", `"${gstinStateCode(gstin)}" is not a GST state code.`, {
          field: "gstin",
          fix: "The first two digits of your GSTIN are not a valid state code. Please re-check it.",
        }),
    hasValidGstinCheckDigit(gstin)
      ? passed("R-FMT-05", "GSTIN check digit", "Check digit is consistent with the rest of the GSTIN.", {
          field: "gstin",
        })
      : needsFix(
          "R-FMT-05",
          "GSTIN check digit",
          "Check digit does not match: this looks like a typing mistake in the GSTIN.",
          {
            field: "gstin",
            fix: "Your GSTIN appears to contain a typo (its check digit does not match). Please re-check it against your GST certificate and send the correct number.",
          }
        ),
  ];
}

export function runFormats(submission) {
  const contact = (field, label, isValid, expected) =>
    formatCheck({
      ruleId: "R-FMT-08",
      label,
      field,
      value: submission[field],
      isValid,
      good: `${label} is correctly formatted.`,
      bad: `${label} should be ${expected}.`,
      fix: `Please correct your ${label.toLowerCase()}: it should be ${expected}.`,
    });

  return [
    ...panChecks(submission),
    ...gstinChecks(submission),
    formatCheck({
      ruleId: "R-FMT-06",
      label: "IFSC format",
      field: "ifsc",
      value: submission.ifsc,
      isValid: isValidIfsc,
      good: "IFSC code has the correct format.",
      bad: "IFSC must be 4 letters, a zero, then 6 letters or digits.",
      fix: "Please check your IFSC code: 4 letters, a zero, then 6 characters, as printed on your cheque.",
    }),
    formatCheck({
      ruleId: "R-FMT-07",
      label: "Account number format",
      field: "accountNumber",
      value: submission.accountNumber,
      isValid: isValidAccountNumber,
      good: "Account number has a valid length.",
      bad: "Account number must be 9 to 18 digits.",
      fix: "Please check your bank account number: it should be 9 to 18 digits.",
    }),
    contact("email", "Email address", isValidEmail, "like name@company.com"),
    contact("phone", "Phone number", isValidPhone, "a 10-digit Indian mobile number"),
    contact("pincode", "Pincode", isValidPincode, "6 digits"),
  ];
}
