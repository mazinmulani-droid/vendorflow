// Runs docs/ACCEPTANCE_TESTS.md against a running copy of the app (normally the
// live site). It creates synthetic submissions; it deletes nothing.
//   npm run acceptance -- https://your-app.vercel.app
import { existsSync } from "node:fs";
import { DOCUMENT_BUCKET } from "../lib/constants.js";
import { sampleFile } from "../lib/samples/files.js";
import { buildBaselineVendor, buildScenario } from "../lib/samples/scenarios.js";
import { createServerSupabase } from "../lib/supabase/server.js";

const baseUrl = process.argv[2] ?? "http://localhost:3000";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const results = [];
function check(id, ok, text) {
  results.push({ id, ok: Boolean(ok) });
  console.log(`${ok ? "PASS" : "FAIL"}  ${id.padEnd(5)} ${text}`);
}

const api = (path, options) => fetch(baseUrl + path, options);
const json = async (path) => (await api(path)).json();
const secretFields = /account_number_enc|account_fingerprint|"v1:|storage_path/;

async function submit(form, scenarioKey) {
  const { documents, ...fields } = form;
  const data = new FormData();
  if (scenarioKey) data.set("scenarioKey", scenarioKey);
  for (const [name, value] of Object.entries(fields)) data.set(name, String(value));
  for (const d of documents ?? []) data.set(d.docType, sampleFile(d, fields));

  const response = await api("/api/submissions", { method: "POST", body: data });
  if (response.status !== 201) throw new Error(`submit: ${response.status} ${await response.text()}`);
  return response.json();
}

async function verify(id) {
  const response = await api(`/api/submissions/${id}/runs`, { method: "POST" });
  const events = [];
  const arrivals = [];
  let unfinished = "";
  for await (const piece of response.body.pipeThrough(new TextDecoderStream())) {
    const lines = (unfinished + piece).split("\n");
    unfinished = lines.pop();
    for (const line of lines.filter(Boolean)) {
      events.push(JSON.parse(line));
      arrivals.push(Date.now());
    }
  }
  return { events, arrivals, run: events.at(-1).run };
}

// Submits a scenario, verifies it, and returns everything needed to check it.
async function scenario(key) {
  const form = buildScenario(key);
  const created = await submit(form, key);
  const { run, events, arrivals } = await verify(created.id);
  const detailText = await (await api(`/api/submissions/${created.id}`)).text();
  // The decision stage repeats the deciding results, so it is left out here.
  const checks = run.stages.filter((s) => s.key !== "decision").flatMap((s) => s.checks);
  return {
    form, created, run, events, arrivals, checks, detailText,
    detail: JSON.parse(detailText),
    severity: (ruleId) => checks.filter((c) => c.ruleId === ruleId).map((c) => c.severity).join(","),
    deciding: [...new Set(run.reasons.map((r) => r.ruleId))].join(","),
    visible: detailText + JSON.stringify(events),
  };
}

const list = await json("/api/submissions");
const baseline = list.submissions.find(
  (s) => s.legalName === buildBaselineVendor().legalName && s.status === "approved"
);
if (!baseline) {
  console.error("No approved baseline vendor. Run: npm run seed -- <address>");
  process.exit(1);
}
console.log(`Testing ${baseUrl} (baseline ${baseline.referenceCode})\n`);

// AT-HP
const hp = await scenario("happy_path");
const stage = (run, key) => run.stages.find((s) => s.key === key);
check("HP-1", ["intake", "formats", "consistency", "name_match", "duplicates", "documents"].every((k) => stage(hp.run, k).status === "passed") && stage(hp.run, "external").status === "skipped" && stage(hp.run, "external").checks.length === 3, "stages 1–6 passed, external skipped with 3 checks");
check("HP-2", hp.run.decision === "approved" && hp.run.nextAction === "Ready for external verification and ERP setup", "approved with next action");
check("HP-4", /passed our initial checks/.test(hp.run.followUp.body) && !/^1\. /m.test(hp.run.followUp.body), "confirmation draft, no correction list");
const finished = hp.events.filter((e) => e.type === "stage_finished");
const spread = hp.arrivals.at(-1) - hp.arrivals[0];
check("HP-5", finished.length === 9 && finished.every((e) => Number.isInteger(e.stage.durationMs)) && spread > 2000, `9 stages with own durations, arriving over ${(spread / 1000).toFixed(1)} s`);
const after = await json("/api/submissions");
const row = after.submissions.find((s) => s.id === hp.created.id);
check("HP-6", row?.status === "approved" && after.stats.total > list.stats.total, "dashboard shows it as approved; total went up");
check("HP-7", !hp.visible.includes(hp.form.accountNumber) && hp.detail.submission.accountNumberMasked === `XXXXXX${hp.form.accountNumber.slice(-4)}`, "account only ever shown masked");

const supabase = createServerSupabase();
const count = async (table, column, value) => (await supabase.from(table).select("id", { count: "exact", head: true }).eq(column, value)).count;
const stored = (await supabase.from("submissions").select("*").eq("id", hp.created.id).single()).data;
check("HP-8", (await count("documents", "submission_id", hp.created.id)) === 3 && (await count("runs", "submission_id", hp.created.id)) === 1 && (await count("run_stages", "run_id", hp.run.id)) === 9 && !JSON.stringify(stored).includes(hp.form.accountNumber), "database: 1 submission, 3 documents, 1 run, 9 stages, no plain account number");

// AT-E1
const e1 = await scenario("incomplete_typo");
check("E1-1", e1.severity("R-FMT-05") === "FIX" && e1.deciding === "R-FMT-05,R-DOC-01" && /typing mistake/.test(JSON.stringify(e1.checks)), "typo and missing cheque flagged");
check("E1-2", e1.severity("R-XF-01") === "SKIPPED" && e1.severity("R-XF-04") === "SKIPPED", "dependent checks skipped");
check("E1-3", e1.run.decision === "pending" && e1.run.nextAction === "Awaiting vendor corrections", "pending, awaiting vendor");
check("E1-4", e1.run.followUp.body.match(/^\d\. /gm)?.length === 2 && e1.run.followUp.body.includes(e1.created.referenceCode), "two numbered corrections and reference");

// AT-E2
const e2 = await scenario("gstin_other_taxpayer");
check("E2-1", ["R-FMT-03", "R-FMT-04", "R-FMT-05"].every((id) => e2.severity(id) === "PASS"), "GSTIN is well formed");
check("E2-2", e2.severity("R-XF-01") === "BLOCK", "R-XF-01 blocks");
check("E2-3", e2.run.decision === "rejected" && e2.deciding === "R-XF-01", "rejected on R-XF-01");
check("E2-4", /does not correspond to the PAN/.test(e2.run.followUp.body) && /new application/.test(e2.run.followUp.body), "explains and invites a corrected application");

// AT-E3
const e3 = await scenario("reused_bank_account");
check("E3-1", e3.severity("R-DUP-02") === "BLOCK" && e3.run.internalNotes.some((n) => n.message.includes(baseline.referenceCode)), "blocked; internal note names the other vendor");
check("E3-2", e3.run.decision === "rejected", "rejected");
check("E3-3", !/Northwind|another vendor|bank account|VF-\d/i.test(e3.run.followUp.body.replaceAll(e3.created.referenceCode, "")), "vendor message reveals nothing");
check("E3-4", !e3.visible.includes(e3.form.accountNumber), "account number never shown in full");

// AT-E4a and E4b
const e4a = await scenario("name_mismatch_company");
check("E4a-1", e4a.severity("R-NM-04") === "FIX,REVIEW" && /\d+% similar/.test(JSON.stringify(e4a.checks)), "mismatch with similarity score");
check("E4a-2", e4a.run.decision === "pending" && e4a.run.nextAction === "Awaiting vendor corrections", "pending, awaiting vendor");
check("E4a-3", /bank letter/.test(e4a.run.followUp.body), "asks for a bank letter");
const e4b = await scenario("sole_proprietor_account");
check("E4b-1", e4b.severity("R-NM-03") === "INFO", "proprietor account is a note, not a fix");
check("E4b-2", e4b.run.decision === "approved" && e4b.run.internalNotes.some((n) => n.ruleId === "R-NM-03"), "approved with the note");

// AT-E5
const e5 = await scenario("disguised_document");
const cheque = e5.detail.documents.find((d) => d.docType === "cancelled_cheque");
check("E5-1", cheque.detectedType === "unknown" && cheque.originalFilename.endsWith(".pdf"), "named PDF, detected unknown");
check("E5-2", e5.severity("R-DOC-02").includes("FIX") && e5.run.decision === "pending" && /upload/.test(e5.run.followUp.body), "pending, asks to re-upload");

// AT-E6
const e6 = await scenario("already_onboarded");
check("E6-1", e6.severity("R-DUP-01") === "BLOCK" && e6.run.decision === "rejected" && e6.run.reasons[0].message.includes(baseline.referenceCode), "rejected, citing the baseline reference");

// Cross-cutting
const second = await verify(hp.created.id);
const history = await json(`/api/submissions/${hp.created.id}`);
check("X1", second.run.runNumber === 2 && history.runs.length === 2 && history.runs[1].stages.length === 9, "re-run adds run 2; run 1 kept");

const documentId = hp.detail.documents[0].id;
const link = await json(`/api/documents/${documentId}/url`);
const fresh = await fetch(link.url);
const path = (await supabase.from("documents").select("storage_path").eq("id", documentId).single()).data.storage_path;
const storage = process.env.SUPABASE_URL.trim();
const publicStatus = (await fetch(`${storage}/storage/v1/object/public/${DOCUMENT_BUCKET}/${path}`)).status;
const restStatus = (await fetch(`${storage}/rest/v1/submissions?select=id&limit=1`)).status;
console.log("      (waiting 65 s for the document link to expire)");
await new Promise((resolve) => setTimeout(resolve, 65_000));
const expired = await fetch(link.url);
check("X2", fresh.status === 200 && expired.status >= 400, `link worked (${fresh.status}), then refused after 65 s (${expired.status})`);
check("X3", restStatus >= 400, `database read without a key refused (${restStatus})`);
check("X4", publicStatus >= 400, `public file address refused (${publicStatus})`);

const totalBefore = (await json("/api/submissions")).stats.total;
const upload = async (entries) => {
  const data = new FormData();
  for (const [name, file] of entries) data.set(name, file);
  return (await api("/api/submissions", { method: "POST", body: data })).status;
};
const blob = (megabytes, name) => new File([new Uint8Array(megabytes * 1024 * 1024)], name);
const refused = [
  await upload([["pan_card", new File(["x"], "pan.docx")]]),
  await upload([["pan_card", blob(3, "big.pdf")]]),
  await upload(["pan_card", "gst_certificate", "cancelled_cheque"].map((t) => [t, blob(1.5, `${t}.pdf`)])),
];
check("X5", refused.every((s) => s === 400 || s === 413) && (await json("/api/submissions")).stats.total === totalBefore, `bad uploads refused (${refused.join(", ")}), nothing saved`);

const empty = await submit({});
const emptyRun = (await verify(empty.id)).run;
check("X6", emptyRun.decision === "pending" && ["legal name", "PAN", "state", "bank account number"].every((w) => emptyRun.followUp.body.includes(w)), "empty form is pending and lists what is missing");

const messy = buildScenario("happy_path");
const lower = await submit({ ...messy, pan: `  ${messy.pan.toLowerCase()} ` }, "happy_path");
check("X7", (await verify(lower.id)).run.decision === "approved", "lower-case, space-padded PAN accepted");

const pages = ["/", "/submit", "/rules", `/submissions/${hp.created.id}`, "/samples/pan_card.pdf"];
const statuses = await Promise.all(pages.map(async (p) => (await api(p)).status));
check("X10", statuses.every((s) => s === 200), `pages load without signing in (${statuses.join(", ")})`);

const replies = hp.detailText + JSON.stringify(await json("/api/submissions")) + JSON.stringify(await json("/api/runs"));
check("SEC", !secretFields.test(replies), "no encrypted values or storage paths in replies");

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length} of ${results.length} checks passed.${failed.length ? ` Failed: ${failed.map((f) => f.id).join(", ")}` : ""}`);
process.exitCode = failed.length ? 1 : 0;
