// Format rules for Indian identifiers and contact details.
// These check how a value is written. They cannot tell whether it really exists.

export const PAN_PATTERN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
export const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/;
export const ACCOUNT_NUMBER_PATTERN = /^[0-9]{9,18}$/;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_PATTERN = /^[6-9][0-9]{9}$/; // Indian mobile, without +91
export const PINCODE_PATTERN = /^[1-9][0-9]{5}$/;

export const isValidPan = (value) => PAN_PATTERN.test(value ?? "");
export const isGstinFormat = (value) => GSTIN_PATTERN.test(value ?? "");
export const isValidIfsc = (value) => IFSC_PATTERN.test(value ?? "");
export const isValidAccountNumber = (value) => ACCOUNT_NUMBER_PATTERN.test(value ?? "");
export const isValidEmail = (value) => EMAIL_PATTERN.test(value ?? "");
export const isValidPhone = (value) => PHONE_PATTERN.test(value ?? "");
export const isValidPincode = (value) => PINCODE_PATTERN.test(value ?? "");

const GSTIN_CHARACTERS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// The 15th character of a GSTIN is calculated from the first 14, so a single
// mistyped character can be detected. Algorithm: docs/DECISION_RULES.md §5.
export function gstinCheckDigit(first14) {
  let sum = 0;
  for (let i = 0; i < 14; i += 1) {
    const value = GSTIN_CHARACTERS.indexOf(first14[i]);
    if (value < 0) throw new Error("GSTIN contains an unsupported character.");
    const product = value * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(product / 36) + (product % 36);
  }
  return GSTIN_CHARACTERS[(36 - (sum % 36)) % 36];
}

export function hasValidGstinCheckDigit(gstin) {
  return isGstinFormat(gstin) && gstinCheckDigit(gstin.slice(0, 14)) === gstin[14];
}

// A GSTIN is laid out as: 2-digit state code, the holder's 10-character PAN,
// an entity number, the letter Z, and the check digit.
export const gstinStateCode = (gstin) => gstin.slice(0, 2);
export const gstinPan = (gstin) => gstin.slice(2, 12);
