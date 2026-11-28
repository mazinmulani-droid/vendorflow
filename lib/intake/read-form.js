// Reads the submitted form. It refuses only what cannot be stored safely
// (huge values, wrong kinds of file). Missing or wrong details are accepted on
// purpose, so that the verification process can report them.
import { MAX_FIELD_LENGTH, MAX_FILE_BYTES, MAX_TOTAL_FILE_BYTES } from "../constants.js";
import { typeFromFilename } from "../validation/documents.js";
import { DOCUMENT_TYPES } from "../validation/reference-data.js";

export const FORM_FIELDS = [
  "legalName", "tradeName", "entityType", "contactName", "email", "phone",
  "addressLine", "city", "stateCode", "pincode", "pan", "gstRegistered", "gstin",
  "bankAccountHolder", "bankName", "ifsc", "accountNumber", "confirmAccountNumber",
  "scenarioKey",
];

// An error whose message is safe to show to the person submitting.
export class UploadError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "UploadError";
    this.status = status;
  }
}

function readFields(formData) {
  return Object.fromEntries(
    FORM_FIELDS.map((name) => {
      const value = formData.get(name) ?? "";
      if (typeof value !== "string") throw new UploadError(`The field "${name}" must be text.`);
      if (value.length > MAX_FIELD_LENGTH) {
        throw new UploadError(`The field "${name}" is longer than ${MAX_FIELD_LENGTH} characters.`);
      }
      return [name, value];
    })
  );
}

// Keeps only the final part of a file name, without control characters.
export function cleanFilename(name) {
  const base = String(name ?? "").split(/[/\\]/).pop().replace(/[\u0000-\u001f\u007f"]/g, "").trim();
  if (!base) return "document";
  // Shorten very long names but keep the extension.
  return base.length <= 120 ? base : base.slice(0, 100) + base.slice(-20);
}

function readFiles(formData) {
  const files = [];
  let total = 0;

  for (const [docType, label] of Object.entries(DOCUMENT_TYPES)) {
    const file = formData.get(docType);
    // A file input left empty arrives as nothing, or as an unnamed empty file.
    if (!file || typeof file === "string" || (!file.name && file.size === 0)) continue;

    const filename = cleanFilename(file.name);
    if (typeFromFilename(filename) === "unknown") {
      throw new UploadError(`${label}: "${filename}" is not accepted. Upload a PDF, PNG or JPEG file.`);
    }
    // Written as "not within the limit" so that a missing limit refuses the file
    // rather than silently letting everything through.
    if (!(file.size <= MAX_FILE_BYTES)) {
      throw new UploadError(`${label}: "${filename}" is larger than 2 MB.`, 413);
    }
    total += file.size;
    files.push({ docType, filename, declaredMime: file.type || null, file });
  }

  if (!(total <= MAX_TOTAL_FILE_BYTES)) {
    throw new UploadError("The documents add up to more than 4 MB. Please upload smaller files.", 413);
  }
  return files;
}

export function readSubmissionForm(formData) {
  return { fields: readFields(formData), files: readFiles(formData) };
}
