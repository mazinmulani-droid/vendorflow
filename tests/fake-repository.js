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
  let counter = 0;

  const maybeFail = (step) => {
    if (failOn === step) throw new Error(`secret database detail: ${step} failed`);
  };

  return {
    submissions,
    documents,
    files,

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
      return [...submissions].reverse();
    },

    async getSubmission(id) {
      maybeFail("get");
      const submission = submissions.find((s) => s.id === id);
      return submission
        ? { submission, documents: documents.filter((d) => d.submission_id === id) }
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
  for (const document of documents) formData.set(document.docType, sampleFile(document));
  return formData;
}
