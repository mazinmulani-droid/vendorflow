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

// The list view never needs bank details, so they are not even fetched.
const LIST_COLUMNS = "id, reference_code, created_at, legal_name, pan, gstin, status, scenario_key";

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
  };
}

export const getRepository = () => createRepository(createServerSupabase());
