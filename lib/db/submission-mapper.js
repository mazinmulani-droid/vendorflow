// Converts between the app's objects (camelCase) and database rows (snake_case).
// The "view" functions list exactly what may be sent to the browser, so the
// encrypted account number and fingerprint can never slip into a response.
import { accountFingerprint, decryptText, encryptText } from "../security/crypto.js";
import { lastFour, maskAccount, maskGstin, maskPan } from "../security/mask.js";
import { ENTITY_TYPES } from "../validation/reference-data.js";

// app name → database column, for values stored as they are
const TEXT_COLUMNS = {
  legalName: "legal_name",
  tradeName: "trade_name",
  contactName: "contact_name",
  email: "email",
  phone: "phone",
  addressLine: "address_line",
  city: "city",
  stateCode: "state_code",
  pincode: "pincode",
  pan: "pan",
  gstin: "gstin",
  bankAccountHolder: "bank_account_holder",
  bankName: "bank_name",
  ifsc: "ifsc",
};

const textValues = (row) =>
  Object.fromEntries(Object.entries(TEXT_COLUMNS).map(([key, column]) => [key, row[column] ?? ""]));

// submission: the output of normaliseSubmission()
export function toSubmissionRow(submission, { accountConfirmMatch, scenarioKey = null }, env = process.env) {
  const { accountNumber, ifsc } = submission;
  const text = Object.fromEntries(
    Object.entries(TEXT_COLUMNS).map(([key, column]) => [column, submission[key] || null])
  );

  return {
    ...text,
    scenario_key: scenarioKey,
    // The database only accepts known entity types; anything else is "not answered".
    entity_type: ENTITY_TYPES[submission.entityType] ? submission.entityType : null,
    gst_registered: submission.gstRegistered,
    account_number_enc: accountNumber ? encryptText(accountNumber, env) : null,
    account_last4: lastFour(accountNumber),
    account_fingerprint: accountFingerprint(ifsc, accountNumber, env),
    account_confirm_match: accountConfirmMatch,
    status: "submitted",
  };
}

const toCheckDocument = (document) => ({
  docType: document.doc_type,
  originalFilename: document.original_filename,
  detectedType: document.detected_type,
  sizeBytes: document.size_bytes,
});

// Rebuilds what the verification stages need. The account number is decrypted
// here, in server memory only, and must not be logged or returned.
export function toPipelineInput(row, documentRows, env = process.env) {
  return {
    ...textValues(row),
    id: row.id,
    createdAt: row.created_at,
    entityType: row.entity_type ?? "",
    gstRegistered: row.gst_registered,
    accountNumber: row.account_number_enc ? decryptText(row.account_number_enc, env) : "",
    accountConfirmMatch: row.account_confirm_match === true,
    accountFingerprint: row.account_fingerprint ?? "",
    documents: documentRows.map(toCheckDocument),
  };
}

// One row of the dashboard list: identifiers are masked.
export function toListItem(row) {
  return {
    id: row.id,
    referenceCode: row.reference_code,
    createdAt: row.created_at,
    legalName: row.legal_name ?? "",
    pan: maskPan(row.pan),
    gstin: maskGstin(row.gstin),
    status: row.status,
    scenarioKey: row.scenario_key,
    nextAction: row.latest_run?.next_action ?? null,
    verifiedAt: row.latest_run?.finished_at ?? null,
  };
}

export function toRecentRun(row) {
  return {
    id: row.id,
    submissionId: row.submission_id,
    referenceCode: row.submission?.reference_code ?? "",
    legalName: row.submission?.legal_name ?? "",
    runNumber: row.run_number,
    status: row.status,
    decision: row.decision,
    summary: row.decision_summary,
    startedAt: row.started_at,
    durationMs: row.duration_ms,
  };
}

// The detail page: full tax identifiers, masked bank account.
export function toDetail(row) {
  return {
    ...textValues(row),
    id: row.id,
    referenceCode: row.reference_code,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    status: row.status,
    scenarioKey: row.scenario_key,
    entityType: row.entity_type ?? "",
    gstRegistered: row.gst_registered,
    accountNumberMasked: row.account_number_enc ? maskAccount(row.account_last4) : "",
    latestRunId: row.latest_run_id,
  };
}

export function toStageView(row) {
  return {
    key: row.stage_key,
    order: row.stage_order,
    label: row.label,
    status: row.status,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    durationMs: row.duration_ms,
    checks: row.checks,
  };
}

// stageRows defaults to the stages fetched together with the run.
export function toRunView(row, stageRows = row.run_stages ?? []) {
  return {
    id: row.id,
    runNumber: row.run_number,
    status: row.status,
    startedAt: row.started_at,
    finishedAt: row.finished_at ?? null,
    durationMs: row.duration_ms ?? null,
    rulesVersion: row.rules_version,
    errorMessage: row.error_message ?? null,
    decision: row.decision ?? null,
    nextAction: row.next_action ?? null,
    summary: row.decision_summary ?? null,
    reasons: row.reasons ?? [],
    internalNotes: row.internal_notes ?? [],
    followUp: row.follow_up_subject
      ? { subject: row.follow_up_subject, body: row.follow_up_body }
      : null,
    stages: [...stageRows].sort((a, b) => a.stage_order - b.stage_order).map(toStageView),
  };
}

export function toDocumentView(row) {
  return {
    id: row.id,
    docType: row.doc_type,
    originalFilename: row.original_filename,
    declaredMime: row.declared_mime,
    detectedType: row.detected_type,
    sizeBytes: row.size_bytes,
    uploadedAt: row.uploaded_at,
  };
}
