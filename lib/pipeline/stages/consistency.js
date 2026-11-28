// Stage 3: do the details agree with each other? (R-XF rules)
// This catches submissions where every field looks fine on its own.
import {
  gstinPan,
  gstinStateCode,
  hasValidGstinCheckDigit,
  isValidIfsc,
  isValidPan,
  isValidPincode,
} from "../../validation/identifiers.js";
import { normaliseName } from "../../validation/name-match.js";
import { BANKS, ENTITY_TYPES, GST_STATES, PAN_HOLDER_TYPES } from "../../validation/reference-data.js";
import { blocked, isBlank, needsFix, needsReview, passed, skipped } from "../checks.js";

// A GSTIN is only compared with other fields if it passed its own checks.
const hasUsableGstin = ({ gstRegistered, gstin }) =>
  gstRegistered === true && hasValidGstinCheckDigit(gstin);

function checkGstinMatchesPan(submission) {
  const [ruleId, label] = ["R-XF-01", "GSTIN belongs to this PAN"];
  const { pan, gstin } = submission;

  if (!hasUsableGstin(submission)) return skipped(ruleId, label, "Needs a valid GSTIN.");
  if (!isValidPan(pan)) return skipped(ruleId, label, "Needs a correctly formatted PAN.");

  if (gstinPan(gstin) !== pan) {
    return blocked(
      ruleId,
      label,
      `The GSTIN contains PAN ${gstinPan(gstin)}, but the PAN submitted is ${pan}. The GSTIN belongs to a different taxpayer.`,
      { field: "gstin" }
    );
  }
  return passed(ruleId, label, "The PAN inside the GSTIN matches the PAN submitted.");
}

function checkPanMatchesEntityType({ pan, entityType }) {
  const [ruleId, label] = ["R-XF-02", "PAN matches entity type"];
  const entity = ENTITY_TYPES[entityType];

  if (!isValidPan(pan) || !PAN_HOLDER_TYPES[pan[3]]) return skipped(ruleId, label, "Needs a valid PAN.");
  if (!entity) return skipped(ruleId, label, "Needs an entity type.");

  if (pan[3] !== entity.panType) {
    return needsFix(
      ruleId,
      label,
      `PAN is for: ${PAN_HOLDER_TYPES[pan[3]]}, but the entity type is ${entity.label}.`,
      {
        field: "pan",
        fix: `The PAN you provided is not a ${entity.label.toLowerCase()} PAN. Please provide the business's own PAN, or correct the entity type.`,
      }
    );
  }
  return passed(ruleId, label, `PAN holder type fits a ${entity.label.toLowerCase()}.`);
}

// The letter the 5th PAN character is expected to be: the first letter of the
// business name, or of the proprietor's surname for a sole proprietorship.
function expectedPanInitial({ entityType, legalName, contactName }) {
  if (entityType === "sole_proprietorship") {
    const surname = normaliseName(contactName).split(" ").pop();
    return { letter: surname?.[0], source: "proprietor's surname" };
  }
  return { letter: normaliseName(legalName)[0], source: "legal name" };
}

function checkPanInitial(submission) {
  const [ruleId, label] = ["R-XF-03", "PAN matches name initial"];
  const { pan } = submission;
  const { letter, source } = expectedPanInitial(submission);

  if (!isValidPan(pan)) return skipped(ruleId, label, "Needs a correctly formatted PAN.");
  if (!letter || !/[A-Z]/.test(letter)) return skipped(ruleId, label, `Needs a ${source} starting with a letter.`);

  if (pan[4] !== letter) {
    return needsReview(
      ruleId,
      label,
      `PAN 5th character is "${pan[4]}" but the ${source} starts with "${letter}". Usually these match, with some exceptions.`
    );
  }
  return passed(ruleId, label, `PAN 5th character matches the initial of the ${source}.`);
}

function checkGstinState(submission) {
  const [ruleId, label] = ["R-XF-04", "GSTIN matches state"];
  const declared = GST_STATES[submission.stateCode];

  if (!hasUsableGstin(submission)) return skipped(ruleId, label, "Needs a valid GSTIN.");
  if (!declared) return skipped(ruleId, label, "Needs a state.");

  const code = gstinStateCode(submission.gstin);
  if (code !== submission.stateCode) {
    const gstinState = GST_STATES[code]?.name ?? `state code ${code}`;
    return needsFix(ruleId, label, `GSTIN is registered in ${gstinState}, but the address is in ${declared.name}.`, {
      field: "gstin",
      fix: `Your GSTIN is for ${gstinState}, but your address is in ${declared.name}. Please provide the GSTIN for ${declared.name}, or correct the address.`,
    });
  }
  return passed(ruleId, label, `GSTIN state matches ${declared.name}.`);
}

export function bankNameMatches(typedName, bank) {
  const words = ` ${typedName.toLowerCase().replace(/[^a-z]+/g, " ").trim()} `;
  return bank.aliases.some((alias) => words.includes(` ${alias} `));
}

function checkIfscBank({ ifsc, bankName }) {
  const [ruleId, label] = ["R-XF-05", "IFSC matches bank name"];

  if (!isValidIfsc(ifsc) || isBlank(bankName)) {
    return skipped(ruleId, label, "Needs a valid IFSC and a bank name.");
  }
  const bank = BANKS[ifsc.slice(0, 4)];
  if (!bank) {
    return skipped(ruleId, label, `Bank code ${ifsc.slice(0, 4)} is not in the local table, so it was not checked.`);
  }
  if (!bankNameMatches(bankName, bank)) {
    return needsFix(ruleId, label, `IFSC belongs to ${bank.name}, but the bank name given is "${bankName}".`, {
      field: "ifsc",
      fix: `Your IFSC code belongs to ${bank.name}, but you named "${bankName}". Please correct the IFSC code or the bank name.`,
    });
  }
  return passed(ruleId, label, `IFSC and bank name both indicate ${bank.name}.`);
}

function checkPincodeRegion({ pincode, stateCode }) {
  const [ruleId, label] = ["R-XF-06", "Pincode matches state"];
  const state = GST_STATES[stateCode];

  if (!isValidPincode(pincode) || !state || state.pinDigits.length === 0) {
    return skipped(ruleId, label, "Needs a valid pincode and a state with a known postal region.");
  }
  if (!state.pinDigits.includes(pincode[0])) {
    return needsReview(
      ruleId,
      label,
      `Pincodes in ${state.name} start with ${state.pinDigits.join(" or ")}, but ${pincode} does not.`
    );
  }
  return passed(ruleId, label, `Pincode is in the postal region for ${state.name}.`);
}

export function runConsistency(submission) {
  return [
    checkGstinMatchesPan(submission),
    checkPanMatchesEntityType(submission),
    checkPanInitial(submission),
    checkGstinState(submission),
    checkIfscBank(submission),
    checkPincodeRegion(submission),
  ];
}
