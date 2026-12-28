// Fixed values used by more than one part of the app.

// Stored with every verification run. Bump it when docs/DECISION_RULES.md changes.
export const RULES_VERSION = "2026.11-v1";

// Largest accepted document, per file, and for all files of one submission.
// Vercel refuses requests above about 4.5 MB, so the total stays below that.
export const MAX_FILE_BYTES = 2 * 1024 * 1024;
export const MAX_TOTAL_FILE_BYTES = 4 * 1024 * 1024;
export const MAX_REQUEST_BYTES = 4.5 * 1024 * 1024;

// The form is public, so new submissions are limited for everyone together.
export const MAX_SUBMISSIONS_PER_MINUTE = 20;

// Longest accepted text in any one form field.
export const MAX_FIELD_LENGTH = 200;

// Shown with every Approved result.
export const LOCAL_CHECKS_NOTICE =
  "Passed all local checks. External PAN, GST and bank verification are not integrated in this build.";

// Pause between stages in the live run view, so a viewer can follow along.
// Set DEMO_STAGE_DELAY_MS to change it; 0 turns it off. It is shown in the UI.
export const DEFAULT_STAGE_DELAY_MS = 500;
export const MAX_STAGE_DELAY_MS = 3000;

// A run still marked "running" after this long is treated as interrupted.
export const RUN_TIMEOUT_MS = 60_000;

// How long a link to view a document keeps working.
export const DOCUMENT_LINK_SECONDS = 60;

// Private Supabase Storage bucket created by supabase/schema.sql.
export const DOCUMENT_BUCKET = "vendor-documents";

// Database tables created by supabase/schema.sql.
export const REQUIRED_TABLES = ["submissions", "documents", "runs", "run_stages"];

// The verification workflow, in the order it will run.
export const PIPELINE_STAGES = [
  {
    key: "intake",
    label: "Intake and completeness",
    description: "Are all required details present?",
  },
  {
    key: "formats",
    label: "Identifier formats",
    description: "Are PAN, GSTIN, IFSC and contact details well formed?",
  },
  {
    key: "consistency",
    label: "Cross-field consistency",
    description: "Do the details agree with each other?",
  },
  {
    key: "name_match",
    label: "Bank name match",
    description: "Does the account holder match the vendor's legal name?",
  },
  {
    key: "duplicates",
    label: "Duplicates and fraud signals",
    description: "Has this PAN, bank account or contact been seen before?",
  },
  {
    key: "documents",
    label: "Documents",
    description: "Are the required files present and genuinely PDF or image files?",
  },
  {
    key: "external",
    label: "External verification",
    description: "Not integrated: always reported as skipped, never as passed.",
  },
  {
    key: "decision",
    label: "Decision",
    description: "Approved, Pending or Rejected, with the deciding rules.",
  },
  {
    key: "follow_up",
    label: "Follow-up message",
    description: "A draft telling the vendor what is needed. Nothing is sent.",
  },
];
