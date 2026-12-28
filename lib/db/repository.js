// Every database and file-storage operation lives here. Server only.
// createRepository() takes the Supabase client, so tests can pass a fake one.
import { DOCUMENT_BUCKET } from "../constants.js";
import { createServerSupabase } from "../supabase/server.js";

// Supabase returns errors instead of throwing them. Turn them into exceptions so
// a failed database call can never be mistaken for success.
function unwrap({ data, error }, action) {
  if (error) throw new Error(`${action} failed: ${error.message}`);
  return data;
}

// What the duplicate checks need from other submissions.
const RELATED_COLUMNS =
  "id, reference_code, status, created_at, pan, account_fingerprint, email, phone";
// Submissions that have never finished a run are not compared against.
const COMPARED_STATUSES = ["approved", "pending", "rejected"];

const toRelatedRecord = (row) => ({
  id: row.id,
  referenceCode: row.reference_code,
  status: row.status,
  createdAt: row.created_at,
  pan: row.pan ?? "",
  accountFingerprint: row.account_fingerprint ?? "",
  email: row.email ?? "",
  phone: row.phone ?? "",
});

// The list view never needs bank details, so they are not even fetched.
// "latest_run" and "submission" follow a specific link between the two tables
// (there are two links between them, so the link has to be named).
const LIST_COLUMNS =
  "id, reference_code, created_at, legal_name, pan, gstin, status, scenario_key, " +
  "latest_run:runs!submissions_latest_run_fk(next_action, finished_at)";
const RECENT_RUN_COLUMNS =
  "id, run_number, status, decision, decision_summary, started_at, duration_ms, submission_id, " +
  "submission:submissions!runs_submission_id_fkey(reference_code, legal_name)";

export function createRepository(supabase) {
  const bucket = () => supabase.storage.from(DOCUMENT_BUCKET);

  return {
    async insertSubmission(row) {
      return unwrap(
        await supabase.from("submissions").insert(row).select("id, reference_code, status").single(),
        "Saving the submission"
      );
    },

    async uploadFile(path, bytes, contentType) {
      unwrap(await bucket().upload(path, bytes, { contentType, upsert: false }), "Uploading a document");
    },

    async insertDocuments(rows) {
      unwrap(await supabase.from("documents").insert(rows), "Saving document details");
    },

    // Undoes a half-saved submission. Document rows are removed with it.
    async discardSubmission(id, uploadedPaths) {
      if (uploadedPaths.length > 0) {
        unwrap(await bucket().remove(uploadedPaths), "Removing uploaded files");
      }
      unwrap(await supabase.from("submissions").delete().eq("id", id), "Removing the submission");
    },

    async listSubmissions(limit = 200) {
      return unwrap(
        await supabase
          .from("submissions")
          .select(LIST_COLUMNS)
          .order("created_at", { ascending: false })
          .limit(limit),
        "Listing submissions"
      );
    },

    // How many submissions were created after the given time.
    async countSubmissionsSince(date) {
      const { count, error } = await supabase
        .from("submissions")
        .select("id", { count: "exact" })
        .gt("created_at", date.toISOString())
        .limit(1);
      unwrap({ error }, "Counting recent submissions");
      return count;
    },

    // The most recent verification runs across all submissions.
    async listRecentRuns(limit = 15) {
      return unwrap(
        await supabase
          .from("runs")
          .select(RECENT_RUN_COLUMNS)
          .order("started_at", { ascending: false })
          .limit(limit),
        "Listing recent runs"
      );
    },

    // Returns null if there is no such submission.
    async getSubmission(id) {
      const submission = unwrap(
        await supabase.from("submissions").select("*").eq("id", id).maybeSingle(),
        "Reading the submission"
      );
      if (!submission) return null;

      const documents = unwrap(
        await supabase.from("documents").select("*").eq("submission_id", id).order("doc_type"),
        "Reading documents"
      );
      return { submission, documents };
    },

    // Other submissions that share a PAN, bank account, email or phone number.
    // Each value is matched with its own query, so user text is never pasted
    // into a filter expression.
    async findRelated({ id, pan, accountFingerprint, email, phone }) {
      const searches = [
        ["pan", pan],
        ["account_fingerprint", accountFingerprint],
        ["email", email],
        ["phone", phone],
      ].filter(([, value]) => value);

      const searchBy = async ([column, value]) => {
        let query = supabase
          .from("submissions")
          .select(RELATED_COLUMNS)
          .eq(column, value)
          .in("status", COMPARED_STATUSES);
        if (id) query = query.neq("id", id);

        return unwrap(
          await query.order("created_at", { ascending: true }).limit(500),
          "Searching for related submissions"
        );
      };

      // The searches run at the same time; a submission found twice is listed once.
      const results = await Promise.all(searches.map(searchBy));
      const found = new Map(results.flat().map((row) => [row.id, toRelatedRecord(row)]));
      return [...found.values()];
    },

    // Returns null if there is no such document.
    async getDocument(id) {
      return unwrap(
        await supabase.from("documents").select("*").eq("id", id).maybeSingle(),
        "Reading the document"
      );
    },

    // A temporary link to one stored file. With downloadName, the browser saves
    // the file instead of displaying it.
    async createSignedUrl(path, seconds, downloadName) {
      const options = downloadName ? { download: downloadName } : undefined;
      const data = unwrap(await bucket().createSignedUrl(path, seconds, options), "Creating a document link");
      return data.signedUrl;
    },

    // All runs of a submission, newest first, each with its stages.
    async listRuns(submissionId) {
      return unwrap(
        await supabase
          .from("runs")
          .select("*, run_stages(*)")
          .eq("submission_id", submissionId)
          .order("run_number", { ascending: false }),
        "Reading verification runs"
      );
    },

    // Returns null if another request has just created the same run number.
    async createRun(row) {
      const { data, error } = await supabase.from("runs").insert(row).select("*").single();
      if (error?.code === "23505") return null; // unique constraint
      return unwrap({ data, error }, "Starting the run");
    },

    async saveStage(row) {
      unwrap(await supabase.from("run_stages").insert(row), "Saving a stage result");
    },

    async updateRun(id, changes) {
      return unwrap(
        await supabase.from("runs").update(changes).eq("id", id).select("*").single(),
        "Saving the run"
      );
    },

    async updateSubmission(id, changes) {
      unwrap(
        await supabase
          .from("submissions")
          .update({ ...changes, updated_at: new Date().toISOString() })
          .eq("id", id),
        "Updating the submission"
      );
    },
  };
}

export const getRepository = () => createRepository(createServerSupabase());
