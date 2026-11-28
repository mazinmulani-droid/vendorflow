// Stages 5, 6 and 7: rules R-DUP-01..04, R-DOC-01..04 and R-EXT-01..03.
import { describe, expect, it } from "vitest";
import { runDocuments } from "@/lib/pipeline/stages/documents";
import { runDuplicates } from "@/lib/pipeline/stages/duplicates";
import { runExternal } from "@/lib/pipeline/stages/external";
import { MAX_FILE_BYTES } from "@/lib/constants";
import { asRecord, severities, validInput } from "./helpers";

const current = { ...validInput(), id: "current", createdAt: "2026-11-29T10:00:00Z" };
const other = { pan: "ZZXCX0000X", accountFingerprint: "different", email: "x@y.example", phone: "9000000000" };

const saved = (changes, status = "approved") =>
  asRecord(
    { ...current, ...changes },
    { id: "older", referenceCode: "VF-00001", status, createdAt: "2026-11-28T10:00:00Z" }
  );

const run = (records, submission = current) =>
  runDuplicates(submission, { findRelated: async () => records });

describe("Stage 5: duplicates and fraud signals", () => {
  it("passes when nothing is shared", async () => {
    const checks = await run([saved(other)]);
    expect(checks.every((check) => check.severity === "PASS")).toBe(true);
  });

  it("R-DUP-01 blocks a PAN that is already approved", async () => {
    const checks = await run([saved({})]);
    expect(severities(checks, "R-DUP-01")).toEqual(["BLOCK"]);
    expect(checks[0].message).toContain("VF-00001");
  });

  it.each(["approved", "pending"])(
    "R-DUP-02 blocks a bank account used by a %s vendor with another PAN",
    async (status) => {
      const checks = await run([saved({ ...other, accountFingerprint: current.accountFingerprint }, status)]);
      expect(severities(checks, "R-DUP-02")).toEqual(["BLOCK"]);
    }
  );

  it("R-DUP-02 ignores an account that only a rejected submission used", async () => {
    const record = saved({ ...other, accountFingerprint: current.accountFingerprint }, "rejected");
    expect(severities(await run([record]), "R-DUP-02")).toEqual(["PASS"]);
  });

  it.each([{ email: current.email }, { phone: current.phone }])(
    "R-DUP-03 asks for review when %o is shared",
    async (shared) => {
      const checks = await run([saved({ ...other, ...shared })]);
      expect(severities(checks, "R-DUP-03")).toEqual(["REVIEW"]);
    }
  );

  it.each(["pending", "rejected"])("R-DUP-04 notes an earlier %s submission", async (status) => {
    const checks = await run([saved({}, status)]);
    expect(severities(checks, "R-DUP-04")).toEqual(["INFO"]);
    expect(severities(checks, "R-DUP-01")).toEqual(["PASS"]);
  });

  it("R-DUP-04 does not call a later submission an earlier one", async () => {
    const later = { ...saved({}, "pending"), createdAt: "2026-11-30T10:00:00Z" };
    expect(severities(await run([later]), "R-DUP-04")).toEqual(["PASS"]);
  });

  it("never compares a submission with itself when it is re-run", async () => {
    const itself = asRecord(current, { id: "current", referenceCode: "VF-00009", status: "approved" });
    const checks = await run([itself]);
    expect(checks.every((check) => check.severity === "PASS")).toBe(true);
  });

  it("skips, rather than passes, when there is nothing to compare", async () => {
    const checks = await run([], { ...current, pan: "", accountFingerprint: "" });
    expect(checks.every((check) => check.severity === "SKIPPED")).toBe(true);
  });

  it("lets a database failure surface instead of passing", async () => {
    const failing = { findRelated: async () => Promise.reject(new Error("database down")) };
    await expect(runDuplicates(current, failing)).rejects.toThrow("database down");
  });
});

describe("Stage 6: documents", () => {
  const withDocuments = (documents) => runDocuments({ ...current, documents });

  it("passes three genuine documents", () => {
    const checks = runDocuments(current);
    expect(checks.filter((check) => check.severity !== "PASS").map((c) => c.ruleId)).toEqual(["R-DOC-04"]);
  });

  it("R-DOC-01 asks for each missing document", () => {
    const fixes = withDocuments([]).filter((check) => check.severity === "FIX");
    expect(fixes.map((check) => check.field)).toEqual(["pan_card", "cancelled_cheque", "gst_certificate"]);
    expect(fixes[0].fix).toContain("PAN card");
    expect(fixes[1].fix).toContain("your cancelled cheque");
  });

  it.each([
    ["contents are not a PDF", { detectedType: "unknown" }],
    ["contents differ from the extension", { detectedType: "png" }],
    ["file type is not allowed", { originalFilename: "a.docx", detectedType: "unknown" }],
  ])("R-DOC-02 rejects a file whose %s", (_, change) => {
    const documents = current.documents.map((d, i) => (i === 0 ? { ...d, ...change } : d));
    expect(severities(withDocuments(documents), "R-DOC-02")).toContain("FIX");
  });

  it.each([0, MAX_FILE_BYTES + 1])("R-DOC-03 rejects a file of %i bytes", (sizeBytes) => {
    const documents = current.documents.map((d) => ({ ...d, sizeBytes }));
    expect(severities(withDocuments(documents), "R-DOC-03")).toEqual(["FIX", "FIX", "FIX"]);
  });

  it("R-DOC-04 always says that contents were not read", () => {
    expect(severities(runDocuments(current), "R-DOC-04")).toEqual(["INFO"]);
  });
});

describe("Stage 7: external verification", () => {
  it("R-EXT-01..03 are always skipped, never passed", () => {
    expect(runExternal(current).map((check) => [check.ruleId, check.severity])).toEqual([
      ["R-EXT-01", "SKIPPED"],
      ["R-EXT-02", "SKIPPED"],
      ["R-EXT-03", "SKIPPED"],
    ]);
  });
});
