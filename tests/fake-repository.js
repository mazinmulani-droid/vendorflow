// An in-memory stand-in for lib/db/repository.js, plus throw-away test settings.
import { randomUUID } from "node:crypto";
import { sampleFile } from "@/lib/samples/files";
import { buildScenario } from "@/lib/samples/scenarios";

// Settings used only by tests. The real values live in .env.local.
export const testEnv = (fill = 1) => ({
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "test-only-key",
  ENCRYPTION_KEY: Buffer.alloc(32, fill).toString("base64"),
  FINGERPRINT_SECRET: `test-secret-${fill}`,
});

export function createFakeRepository({ failOn } = {}) {
  const submissions = [];
  const documents = [];
  const files = new Map();
  const runs = [];
  const stages = [];
  let counter = 0;

  const maybeFail = (step) => {
    if (failOn === step) throw new Error(`secret database detail: ${step} failed`);
  };

  const withStages = (run) => ({ ...run, run_stages: stages.filter((s) => s.run_id === run.id) });

  return {
    submissions,
    documents,
    files,
    runs,
    stages,

    async findRelated({ id, pan, accountFingerprint, email, phone }) {
      maybeFail("findRelated");
      const matches = (a, b) => Boolean(a) && a === b;
      return submissions
        .filter((s) => s.id !== id && ["approved", "pending", "rejected"].includes(s.status))
        .filter(
          (s) =>
            matches(pan, s.pan) ||
            matches(accountFingerprint, s.account_fingerprint) ||
            matches(email, s.email) ||
            matches(phone, s.phone)
        )
        .map((s) => ({
          id: s.id,
          referenceCode: s.reference_code,
          status: s.status,
          createdAt: s.created_at,
          pan: s.pan ?? "",
          accountFingerprint: s.account_fingerprint ?? "",
          email: s.email ?? "",
          phone: s.phone ?? "",
        }));
    },

    async getDocument(id) {
      maybeFail("getDocument");
      return documents.find((d) => d.id === id) ?? null;
    },

    async createSignedUrl(path, seconds, downloadName) {
      maybeFail("createSignedUrl");
      const download = downloadName ? `&download=${downloadName}` : "";
      return `https://storage.test/${path}?expires=${seconds}${download}`;
    },

    async listRuns(submissionId) {
      return runs
        .filter((run) => run.submission_id === submissionId)
        .sort((a, b) => b.run_number - a.run_number)
        .map(withStages);
    },

    async createRun(row) {
      maybeFail("createRun");
      const taken = runs.some(
        (r) => r.submission_id === row.submission_id && r.run_number === row.run_number
      );
      if (taken) return null;
      const saved = { ...row, id: randomUUID() };
      runs.push(saved);
      return { ...saved };
    },

    async saveStage(row) {
      maybeFail(`saveStage:${row.stage_key}`);
      stages.push(structuredClone(row));
    },

    async updateRun(id, changes) {
      if (changes.status === "completed") maybeFail("completeRun");
      const run = runs.find((r) => r.id === id);
      Object.assign(run, changes);
      return { ...run };
    },

    async updateSubmission(id, changes) {
      if (changes.latest_run_id) maybeFail("finishSubmission");
      Object.assign(submissions.find((s) => s.id === id), changes);
    },

    async insertSubmission(row) {
      maybeFail("insertSubmission");
      counter += 1;
      const saved = {
        ...row,
        id: randomUUID(),
        reference_code: `VF-${String(counter).padStart(5, "0")}`,
        created_at: new Date(Date.UTC(2026, 10, 29, 0, counter)).toISOString(),
        latest_run_id: null,
      };
      submissions.push(saved);
      return { id: saved.id, reference_code: saved.reference_code, status: saved.status };
    },

    async countSubmissionsSince() {
      maybeFail("count");
      return submissions.length;
    },

    async uploadFile(path, bytes, contentType) {
      maybeFail(`upload:${path.split("/")[1].split("-")[0]}`);
      files.set(path, { bytes, contentType });
    },

    async insertDocuments(rows) {
      maybeFail("insertDocuments");
      documents.push(...rows.map((row) => ({ ...row, id: randomUUID() })));
    },

    async discardSubmission(id, paths) {
      for (const path of paths) files.delete(path);
      submissions.splice(submissions.findIndex((s) => s.id === id), 1);
    },

    async listSubmissions() {
      maybeFail("list");
      return [...submissions].reverse().map((s) => ({
        ...s,
        latest_run: runs.find((r) => r.id === s.latest_run_id) ?? null,
      }));
    },

    async listRecentRuns(limit = 15) {
      maybeFail("recentRuns");
      return [...runs]
        .reverse()
        .slice(0, limit)
        .map((r) => ({ ...r, submission: submissions.find((s) => s.id === r.submission_id) }));
    },

    async getSubmission(id) {
      maybeFail("get");
      const submission = submissions.find((s) => s.id === id);
      return submission
        ? { submission: { ...submission }, documents: documents.filter((d) => d.submission_id === id) }
        : null;
    },
  };
}

// The form data a browser would send for a demo scenario.
export function scenarioFormData(key, serial = 1234, changes = {}) {
  const { documents, ...fields } = { ...buildScenario(key, serial), ...changes };
  const formData = new FormData();

  formData.set("scenarioKey", key);
  for (const [name, value] of Object.entries(fields)) formData.set(name, String(value));
  for (const document of documents) formData.set(document.docType, sampleFile(document, fields));
  return formData;
}
