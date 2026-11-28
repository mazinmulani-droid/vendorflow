// Saves a new submission: tidy the values, protect the account number, upload
// the documents, and record everything. If any step fails, what was already
// saved is removed, so there are no half-saved submissions.
import { randomUUID } from "node:crypto";
import { toSubmissionRow } from "../db/submission-mapper.js";
import { SCENARIOS } from "../samples/scenarios.js";
import { detectFileType } from "../validation/documents.js";
import { normaliseSubmission } from "../validation/normalise.js";

const CONTENT_TYPES = { pdf: "application/pdf", png: "image/png", jpeg: "image/jpeg" };

// The file is stored under a name we choose, never the uploaded name. A file that
// is not really a PDF or image is stored as plain binary so no browser renders it.
async function prepareDocument(submissionId, { docType, filename, declaredMime, file }) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const detectedType = detectFileType(bytes);
  const extension = detectedType === "unknown" ? "bin" : detectedType;

  return {
    bytes,
    contentType: CONTENT_TYPES[detectedType] ?? "application/octet-stream",
    row: {
      submission_id: submissionId,
      doc_type: docType,
      storage_path: `${submissionId}/${docType}-${randomUUID()}.${extension}`,
      original_filename: filename,
      declared_mime: declaredMime,
      detected_type: detectedType,
      size_bytes: bytes.length,
    },
  };
}

export async function createSubmission({ fields, files, repository, env = process.env }) {
  const submission = normaliseSubmission(fields);
  // The confirmation is tidied the same way as the number, then compared.
  const confirmation = normaliseSubmission({ accountNumber: fields.confirmAccountNumber }).accountNumber;

  const row = toSubmissionRow(
    submission,
    {
      accountConfirmMatch: submission.accountNumber !== "" && submission.accountNumber === confirmation,
      scenarioKey: SCENARIOS.some((s) => s.key === fields.scenarioKey) ? fields.scenarioKey : null,
    },
    env
  );

  const saved = await repository.insertSubmission(row);
  const uploadedPaths = [];

  try {
    const documentRows = [];
    for (const upload of files) {
      const document = await prepareDocument(saved.id, upload);
      await repository.uploadFile(document.row.storage_path, document.bytes, document.contentType);
      uploadedPaths.push(document.row.storage_path);
      documentRows.push(document.row);
    }
    if (documentRows.length > 0) await repository.insertDocuments(documentRows);
  } catch (error) {
    await repository
      .discardSubmission(saved.id, uploadedPaths)
      .catch((cleanupError) => console.error("Clean-up failed:", cleanupError.message));
    throw error;
  }

  return { id: saved.id, referenceCode: saved.reference_code, status: saved.status };
}
