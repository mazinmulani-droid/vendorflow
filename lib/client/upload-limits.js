// The same upload limits as the server, checked in the browser first so the
// person gets an immediate, clear message. The server checks again.
import { MAX_FILE_BYTES, MAX_TOTAL_FILE_BYTES } from "../constants.js";
import { typeFromFilename } from "../validation/documents.js";
import { DOCUMENT_TYPES } from "../validation/reference-data.js";

// files: { docType: File }. Returns a message, or null if everything is acceptable.
export function checkSelectedFiles(files) {
  let total = 0;

  for (const [docType, file] of Object.entries(files)) {
    if (!file) continue;
    const label = DOCUMENT_TYPES[docType];
    if (typeFromFilename(file.name) === "unknown") {
      return `${label}: "${file.name}" is not accepted. Choose a PDF, PNG or JPEG file.`;
    }
    if (file.size > MAX_FILE_BYTES) return `${label}: "${file.name}" is larger than 2 MB.`;
    total += file.size;
  }

  return total > MAX_TOTAL_FILE_BYTES
    ? "The documents add up to more than 4 MB. Please choose smaller files."
    : null;
}
