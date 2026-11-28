// Stage 6: are the required files present and what they claim to be? (R-DOC rules)
import { MAX_FILE_BYTES } from "../../constants.js";
import { requiredDocumentTypes, typeFromFilename } from "../../validation/documents.js";
import { DOCUMENT_TYPES } from "../../validation/reference-data.js";
import { needsFix, note, passed } from "../checks.js";

// "Cancelled cheque" → "cancelled cheque", but "PAN card" stays as it is.
const inSentence = (name) =>
  name[1] === name[1].toLowerCase() ? name[0].toLowerCase() + name.slice(1) : name;

function checkPresence(type, documents) {
  const name = DOCUMENT_TYPES[type];

  if (documents.some((document) => document.docType === type)) {
    return passed("R-DOC-01", name, `${name} was uploaded.`);
  }
  return needsFix("R-DOC-01", name, `${name} is missing.`, {
    field: type,
    fix: `Please upload your ${inSentence(name)} (PDF, PNG or JPEG).`,
  });
}

// document: { docType, originalFilename, detectedType, sizeBytes }
function checkFile(document) {
  const name = DOCUMENT_TYPES[document.docType] ?? "Document";
  const file = `"${document.originalFilename}"`;
  const extra = { field: document.docType };

  // The contents must be an allowed type AND agree with the file name.
  const isGenuine =
    document.detectedType !== "unknown" &&
    document.detectedType === typeFromFilename(document.originalFilename);

  const typeCheck = isGenuine
    ? passed("R-DOC-02", `${name}: file type`, `${file} really is a ${document.detectedType.toUpperCase()} file.`, extra)
    : needsFix(
        "R-DOC-02",
        `${name}: file type`,
        `${file} claims to be ${typeFromFilename(document.originalFilename)} but its contents are ${document.detectedType}.`,
        { ...extra, fix: `The file ${file} is not a valid PDF or image. Please upload a genuine PDF, PNG or JPEG file.` }
      );

  const sizeOk = document.sizeBytes > 0 && document.sizeBytes <= MAX_FILE_BYTES;
  const sizeCheck = sizeOk
    ? passed("R-DOC-03", `${name}: file size`, `${file} is within the size limit.`, extra)
    : needsFix("R-DOC-03", `${name}: file size`, `${file} is empty or larger than 2 MB.`, {
        ...extra,
        fix: `The file ${file} is empty or larger than 2 MB. Please upload it again.`,
      });

  return [typeCheck, sizeCheck];
}

export function runDocuments(submission) {
  const documents = submission.documents ?? [];

  return [
    ...requiredDocumentTypes(submission).map((type) => checkPresence(type, documents)),
    ...documents.flatMap(checkFile),
    note(
      "R-DOC-04",
      "Document contents",
      "Document contents were not read (no OCR in this build). A person should open them if in doubt."
    ),
  ];
}
