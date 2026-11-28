// Deletes every submission, run and uploaded document. Used only by
// "npm run seed -- --reset --yes-delete-everything". It cannot be undone.
import { DOCUMENT_BUCKET } from "../constants.js";

const BATCH = 100;

function unwrap({ data, error }, action) {
  if (error) throw new Error(`${action} failed: ${error.message}`);
  return data;
}

export async function deleteAllData(supabase) {
  const counts = { files: 0, submissions: 0 };

  // Files first: their paths are only recorded in the documents table.
  for (let from = 0; ; from += BATCH) {
    const rows = unwrap(
      await supabase
        .from("documents")
        .select("storage_path")
        .order("storage_path")
        .range(from, from + BATCH - 1),
      "Listing documents"
    );
    if (rows.length === 0) break;
    unwrap(
      await supabase.storage.from(DOCUMENT_BUCKET).remove(rows.map((row) => row.storage_path)),
      "Removing files"
    );
    counts.files += rows.length;
    if (rows.length < BATCH) break;
  }

  // Documents, runs and stages are removed along with their submissions.
  const removed = unwrap(
    await supabase.from("submissions").delete().not("id", "is", null).select("id"),
    "Removing submissions"
  );
  counts.submissions = removed.length;
  return counts;
}
