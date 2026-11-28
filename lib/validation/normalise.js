// Tidies raw form input before checking it, so that harmless differences
// (extra spaces, lower case, "+91") do not cause a vendor to fail.

const text = (value) => String(value ?? "").trim().replace(/\s+/g, " ");
const compact = (value) => String(value ?? "").replace(/\s+/g, "");
const code = (value) => compact(value).toUpperCase();

export function normalisePhone(value) {
  let digits = String(value ?? "").replace(/[\s\-()]/g, "");
  if (digits.startsWith("+91")) digits = digits.slice(3);
  else if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

// Forms send "yes"/"no" or "true"/"false" as text. Anything else means "not answered".
export function normaliseYesNo(value) {
  if (value === true || value === "true" || value === "yes") return true;
  if (value === false || value === "false" || value === "no") return false;
  return null;
}

export function normaliseSubmission(raw) {
  return {
    ...raw,
    legalName: text(raw.legalName),
    tradeName: text(raw.tradeName),
    entityType: compact(raw.entityType).toLowerCase(),
    contactName: text(raw.contactName),
    email: compact(raw.email).toLowerCase(),
    phone: normalisePhone(raw.phone),
    addressLine: text(raw.addressLine),
    city: text(raw.city),
    stateCode: compact(raw.stateCode),
    pincode: compact(raw.pincode),
    pan: code(raw.pan),
    gstRegistered: normaliseYesNo(raw.gstRegistered),
    gstin: code(raw.gstin),
    bankAccountHolder: text(raw.bankAccountHolder),
    bankName: text(raw.bankName),
    ifsc: code(raw.ifsc),
    accountNumber: compact(raw.accountNumber),
    documents: raw.documents ?? [],
  };
}
