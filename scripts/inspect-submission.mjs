// Shows how one submission is really stored, and checks that it is protected.
//   npm run inspect -- VF-00001
// Prints PASS or FAIL. It never prints the account number or any key.
import { existsSync } from "node:fs";
import { DOCUMENT_BUCKET } from "../lib/constants.js";
import { decryptText } from "../lib/security/crypto.js";
import { createServerSupabase } from "../lib/supabase/server.js";
import { detectFileType } from "../lib/validation/documents.js";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const reference = process.argv[2];
if (!reference) {
  console.error("Usage: npm run inspect -- VF-00001");
  process.exit(1);
}

let problems = 0;
function report(ok, text) {
  if (!ok) problems += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${text}`);
}

const supabase = createServerSupabase();
const baseUrl = process.env.SUPABASE_URL.trim();

const { data: row, error } = await supabase
  .from("submissions")
  .select("*")
  .eq("reference_code", reference)
  .maybeSingle();
if (error || !row) {
  console.error(error ? error.message : `No submission ${reference}.`);
  process.exit(1);
}
const { data: documents, error: documentError } = await supabase
  .from("documents")
  .select("*")
  .eq("submission_id", row.id);
if (documentError) throw new Error(documentError.message);

console.log(`${reference}: ${row.legal_name ?? "(no name)"} — status ${row.status}\n`);

console.log("Bank account");
if (row.account_number_enc) {
  const accountNumber = decryptText(row.account_number_enc);
  console.log(`      stored as: ${row.account_number_enc.slice(0, 28)}…`);
  console.log(`      shown as:  XXXXXX${row.account_last4 ?? ""}`);
  report(row.account_number_enc.startsWith("v1:"), "account number is encrypted");
  report(
    !JSON.stringify([row, documents]).includes(accountNumber),
    "the full number appears in no database column"
  );
  report(/^[0-9a-f]{64}$/.test(row.account_fingerprint ?? ""), "fingerprint stored for duplicate checks");
} else {
  console.log("      none entered");
}

console.log("\nDocuments");
if (documents.length === 0) console.log("      none uploaded");
for (const document of documents) {
  const download = await supabase.storage.from(DOCUMENT_BUCKET).download(document.storage_path);
  const bytes = download.error ? null : new Uint8Array(await download.data.arrayBuffer());
  report(
    bytes?.length === document.size_bytes && detectFileType(bytes) === document.detected_type,
    `${document.doc_type}: file stored (${document.size_bytes} bytes, detected ${document.detected_type})`
  );
}

console.log("\nAccess without the server key");
if (documents.length > 0) {
  const url = `${baseUrl}/storage/v1/object/public/${DOCUMENT_BUCKET}/${documents[0].storage_path}`;
  const status = (await fetch(url)).status;
  report(status >= 400, `public file link refused (HTTP ${status})`);
}
const restStatus = (await fetch(`${baseUrl}/rest/v1/submissions?select=id&limit=1`)).status;
report(restStatus >= 400, `database read refused (HTTP ${restStatus})`);

console.log(problems === 0 ? "\nAll checks passed." : `\n${problems} problem(s) found.`);
process.exitCode = problems === 0 ? 0 : 1;
