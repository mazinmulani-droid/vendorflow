// Run with: npm run check:setup
// Confirms that .env.local is filled in and that Supabase has the tables and
// the private bucket. It prints names and pass/fail only, never secret values.
import { existsSync } from "node:fs";
import {
  REQUIRED_ENV_VARS,
  findMissingEnvVars,
  isValidEncryptionKey,
} from "../lib/env.js";
import { checkDatabase } from "../lib/setup/check-database.js";
import { createServerSupabase } from "../lib/supabase/server.js";

let problems = 0;

function report(ok, text) {
  if (!ok) problems += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${text}`);
}

if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

console.log("1. Settings (.env.local)");
const missing = findMissingEnvVars(process.env);
for (const name of REQUIRED_ENV_VARS) {
  report(!missing.includes(name), `${name} is set`);
}
if (!missing.includes("ENCRYPTION_KEY")) {
  report(
    isValidEncryptionKey(process.env.ENCRYPTION_KEY),
    "ENCRYPTION_KEY is 32 bytes of base64"
  );
}

console.log("\n2. Supabase");
if (missing.includes("SUPABASE_URL") || missing.includes("SUPABASE_SERVICE_ROLE_KEY")) {
  report(false, "Skipped: add the Supabase URL and key first");
} else {
  try {
    const result = await checkDatabase(createServerSupabase());
    for (const table of result.tables) {
      report(table.ok, `table "${table.name}"${table.ok ? "" : ` — ${table.error}`}`);
    }
    const { bucket } = result;
    report(bucket.ok, `private bucket "${bucket.name}"${bucket.ok ? "" : ` — ${bucket.error}`}`);
  } catch (error) {
    report(false, `Could not check Supabase — ${error.message}`);
  }
}

console.log(problems === 0 ? "\nSetup looks good." : `\n${problems} problem(s) found.`);
process.exitCode = problems === 0 ? 0 : 1;
