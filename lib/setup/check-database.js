// Asks Supabase whether the tables and the private document bucket exist.
// The client is passed in, so tests can supply a fake one.
import { DOCUMENT_BUCKET, REQUIRED_TABLES } from "../constants.js";

async function checkTable(supabase, name) {
  // A normal (not "head only") query, so a missing table returns an error.
  const { error } = await supabase.from(name).select("id").limit(1);
  return { name, ok: !error, error: error ? error.message : null };
}

async function checkBucket(supabase) {
  const { data, error } = await supabase.storage.getBucket(DOCUMENT_BUCKET);

  let problem = null;
  if (error) problem = error.message;
  else if (data?.public !== false) problem = "The bucket must be private.";

  return { name: DOCUMENT_BUCKET, ok: !problem, error: problem };
}

export async function checkDatabase(supabase) {
  const tables = await Promise.all(
    REQUIRED_TABLES.map((name) => checkTable(supabase, name))
  );
  const bucket = await checkBucket(supabase);

  return {
    ok: tables.every((table) => table.ok) && bucket.ok,
    tables,
    bucket,
  };
}
