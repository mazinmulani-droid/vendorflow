// Reading the form, saving it, and reading it back for verification.
import { describe, expect, it, vi } from "vitest";
import { toPipelineInput } from "@/lib/db/submission-mapper";
import { createSubmission } from "@/lib/intake/create-submission";
import { cleanFilename, readSubmissionForm } from "@/lib/intake/read-form";
import { buildBaselineVendor, buildScenario, SCENARIOS } from "@/lib/samples/scenarios";
import { createFakeRepository, scenarioFormData, testEnv } from "./fake-repository";
import { asRecord, evaluate } from "./helpers";

const env = testEnv();
const megabytes = (n) => new File([new Uint8Array(n * 1024 * 1024)], "big.pdf");

async function save(formData, repository = createFakeRepository()) {
  const { fields, files } = readSubmissionForm(formData);
  const created = await createSubmission({ fields, files, repository, env });
  return { created, repository };
}

describe("reading the form", () => {
  it("accepts an empty form, so the process can report what is missing", () => {
    const { fields, files } = readSubmissionForm(new FormData());
    expect(fields.legalName).toBe("");
    expect(files).toEqual([]);
  });

  it.each([
    ["a Word document", "pan_card", new File(["x"], "pan.docx"), 400, /PDF, PNG or JPEG/],
    ["a file over 2 MB", "pan_card", megabytes(3), 413, /larger than 2 MB/],
    ["a very long field", "legalName", "x".repeat(201), 400, /longer than/],
    ["a file sent as a text field", "legalName", new File(["x"], "a.pdf"), 400, /must be text/],
  ])("refuses %s (acceptance test X5)", (_, name, value, status, message) => {
    const formData = new FormData();
    formData.set(name, value);

    expect(() => readSubmissionForm(formData)).toThrow(
      expect.objectContaining({ status, message: expect.stringMatching(message) })
    );
  });

  it("refuses documents that total more than 4 MB", () => {
    const formData = new FormData();
    for (const type of ["pan_card", "gst_certificate", "cancelled_cheque"]) {
      formData.set(type, megabytes(1.5));
    }
    expect(() => readSubmissionForm(formData)).toThrow(/more than 4 MB/);
  });

  it("removes folders and odd characters from file names", () => {
    expect(cleanFilename("../../etc/pa\u0000n\".pdf")).toBe("pan.pdf");
    expect(cleanFilename(`${"a".repeat(300)}.pdf`)).toMatch(/\.pdf$/);
    expect(cleanFilename(`${"a".repeat(300)}.pdf`)).toHaveLength(120);
  });
});

describe("saving a submission", () => {
  it("stores the account number only in protected form", async () => {
    const { accountNumber } = buildScenario("happy_path", 1234);
    const { repository } = await save(scenarioFormData("happy_path"));
    const [row] = repository.submissions;

    expect(JSON.stringify([row, repository.documents])).not.toContain(accountNumber);
    expect(row.account_number_enc).toMatch(/^v1:/);
    expect(row.account_last4).toBe(accountNumber.slice(-4));
    expect(row.account_confirm_match).toBe(true);
    expect(row.status).toBe("submitted");
    expect(row.scenario_key).toBe("happy_path");
  });

  it("stores documents under generated names with the detected type", async () => {
    const { created, repository } = await save(scenarioFormData("disguised_document"));
    const cheque = repository.documents.find((d) => d.doc_type === "cancelled_cheque");

    expect(cheque).toMatchObject({ detected_type: "unknown", original_filename: "cancelled_cheque.pdf" });
    expect(cheque.storage_path).toMatch(new RegExp(`^${created.id}/cancelled_cheque-[0-9a-f-]+\\.bin$`));
    expect(repository.files.get(cheque.storage_path).contentType).toBe("application/octet-stream");
    expect(repository.files.size).toBe(3);
  });

  it("saves an empty form with empty values the database accepts", async () => {
    const { repository } = await save(new FormData());

    expect(repository.submissions[0]).toMatchObject({
      legal_name: null,
      entity_type: null,
      gst_registered: null,
      account_number_enc: null,
      account_fingerprint: null,
      account_confirm_match: false,
      scenario_key: null,
    });
  });

  it("ignores an entity type or scenario name it does not know", async () => {
    const formData = scenarioFormData("happy_path", 1, { entityType: "empire" });
    formData.set("scenarioKey", "nonsense");
    const { repository } = await save(formData);

    expect(repository.submissions[0]).toMatchObject({ entity_type: null, scenario_key: null });
  });

  it.each(["upload:gst_certificate", "insertDocuments"])(
    "leaves nothing behind if %s fails",
    async (failOn) => {
      const repository = createFakeRepository({ failOn });

      await expect(save(scenarioFormData("happy_path"), repository)).rejects.toThrow("failed");
      expect(repository.submissions).toEqual([]);
      expect(repository.files.size).toBe(0);
    }
  );

  it("still reports the original problem if the clean-up also fails", async () => {
    const repository = createFakeRepository({ failOn: "insertDocuments" });
    repository.discardSubmission = async () => {
      throw new Error("clean-up broke");
    };
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(save(scenarioFormData("happy_path"), repository)).rejects.toThrow("insertDocuments");
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});

// The important round trip: after saving and reading back, the checks must reach
// the same answer as they do on the original data.
describe("saved submissions verify correctly", () => {
  const readBack = (repository, index = 0) => {
    const row = repository.submissions[index];
    const documents = repository.documents.filter((d) => d.submission_id === row.id);
    return toPipelineInput(row, documents, env);
  };

  it.each(SCENARIOS)("$code ends as $expected after storage", async ({ key, expected }) => {
    const repository = createFakeRepository();
    const baselineForm = buildBaselineVendor();
    const baselineData = new FormData();
    for (const [name, value] of Object.entries(baselineForm)) {
      if (name !== "documents") baselineData.set(name, String(value));
    }
    await save(baselineData, repository);
    await save(scenarioFormData(key, 4321), repository);

    const baseline = asRecord(readBack(repository, 0), {
      id: repository.submissions[0].id,
      referenceCode: "VF-00001",
      status: "approved",
    });
    const { outcome } = await evaluate(readBack(repository, 1), [baseline]);

    expect(outcome.decision, outcome.summary).toBe(expected);
  });

  it("keeps a mismatched account confirmation", async () => {
    const formData = scenarioFormData("happy_path", 1, { confirmAccountNumber: "111111111" });
    const { repository } = await save(formData);

    expect(readBack(repository).accountConfirmMatch).toBe(false);
  });
});
