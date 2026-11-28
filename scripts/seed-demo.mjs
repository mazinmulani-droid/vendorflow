// Prepares demo data: makes sure the approved baseline vendor (Northwind) exists,
// which scenarios E3 and E6 compare against.
//
//   npm run seed                                  (local app on localhost:3000)
//   npm run seed -- https://your-app.vercel.app
//
// To delete ALL submissions first (cannot be undone; uses .env.local):
//   npm run seed -- https://your-app.vercel.app --reset --yes-delete-everything
import { existsSync } from "node:fs";
import { deleteAllData } from "../lib/setup/reset-data.js";
import { sampleFile } from "../lib/samples/files.js";
import { buildBaselineVendor } from "../lib/samples/scenarios.js";
import { createServerSupabase } from "../lib/supabase/server.js";

const args = process.argv.slice(2);
const baseUrl = args.find((arg) => arg.startsWith("http")) ?? "http://localhost:3000";
const reset = args.includes("--reset");
const confirmed = args.includes("--yes-delete-everything");

async function request(path, options) {
  const response = await fetch(baseUrl + path, options);
  const text = await response.text();
  if (!response.ok) throw new Error(`${response.status} ${text}`);
  return text;
}

if (reset && !confirmed) {
  console.error("Refusing to reset: add --yes-delete-everything to delete all submissions.");
  process.exit(1);
}

// Check the app answers before deleting anything.
const before = JSON.parse(await request("/api/submissions"));

if (reset) {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const counts = await deleteAllData(createServerSupabase());
  console.log(`Deleted ${counts.submissions} submissions and ${counts.files} files.`);
}

const vendor = buildBaselineVendor();
const existing = reset
  ? null
  : before.submissions.find((s) => s.legalName === vendor.legalName && s.status === "approved");

if (existing) {
  console.log(`Baseline vendor already approved: ${existing.referenceCode}. Nothing to do.`);
} else {
  const { documents, ...fields } = vendor;
  const formData = new FormData();
  formData.set("scenarioKey", "already_onboarded");
  for (const [name, value] of Object.entries(fields)) formData.set(name, String(value));
  for (const document of documents) formData.set(document.docType, sampleFile(document, fields));

  const created = JSON.parse(await request("/api/submissions", { method: "POST", body: formData }));
  const stream = await request(`/api/submissions/${created.id}/runs`, { method: "POST" });
  const last = JSON.parse(stream.trim().split("\n").at(-1));
  const decision = last.run?.decision;

  console.log(`Baseline vendor ${created.referenceCode}: ${decision ?? last.message}`);
  if (decision !== "approved") {
    console.error("The baseline should be approved. Open it to see why, or reset the demo data.");
    process.exitCode = 1;
  }
}
