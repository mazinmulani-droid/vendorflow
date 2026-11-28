// Every demo scenario run through all the real checks (docs/ACCEPTANCE_TESTS.md).
import { describe, expect, it } from "vitest";
import { buildBaselineVendor, buildScenario, SCENARIOS } from "@/lib/samples/scenarios";
import { asRecord, evaluate, severities, toInput } from "./helpers";

// Northwind, already approved: what the duplicate checks find in the database.
const northwind = asRecord(toInput(buildBaselineVendor()), {
  id: "northwind",
  referenceCode: "VF-00001",
  status: "approved",
  createdAt: "2026-11-28T00:00:00Z",
});

async function runScenario(key, serial = 4321) {
  const input = toInput(buildScenario(key, serial));
  return { input, ...(await evaluate(input, [northwind])) };
}

const rulesWith = (checks, severity) =>
  checks.filter((check) => check.severity === severity).map((check) => check.ruleId);

describe("demo scenarios", () => {
  it("the baseline vendor itself is approvable", async () => {
    const { outcome } = await evaluate(toInput(buildBaselineVendor()));
    expect(outcome.decision).toBe("approved");
  });

  describe.each(SCENARIOS)("$code: $title", ({ key, expected }) => {
    it(`ends as ${expected} for any serial number`, async () => {
      for (const serial of [0, 7, 1234, 2002, 9999]) {
        const { outcome } = await runScenario(key, serial);
        expect(outcome.decision, `serial ${serial}: ${outcome.summary}`).toBe(expected);
      }
    });

    it("never puts the full account number in a result or message", async () => {
      const { input, stages, outcome, followUp } = await runScenario(key);
      const everything = JSON.stringify({ stages, outcome, followUp });
      expect(everything).not.toContain(input.accountNumber);
    });
  });

  it("HP: no rule asks for anything", async () => {
    const { checks, followUp } = await runScenario("happy_path");
    for (const severity of ["BLOCK", "FIX", "REVIEW"]) expect(rulesWith(checks, severity)).toEqual([]);
    expect(followUp.body).toContain("passed our initial checks");
  });

  it("E1: exactly two corrections, and dependent checks are skipped", async () => {
    const { checks, followUp } = await runScenario("incomplete_typo");
    expect(rulesWith(checks, "FIX")).toEqual(["R-FMT-05", "R-DOC-01"]);
    expect(severities(checks, "R-XF-01")).toEqual(["SKIPPED"]);
    expect(severities(checks, "R-XF-04")).toEqual(["SKIPPED"]);
    expect(followUp.body.match(/^\d\. /gm)).toHaveLength(2);
    expect(followUp.body).toContain("VF-00042");
  });

  it("E2: a well-formed GSTIN is blocked only by cross-checking", async () => {
    const { checks, followUp } = await runScenario("gstin_other_taxpayer");
    for (const ruleId of ["R-FMT-03", "R-FMT-04", "R-FMT-05"]) {
      expect(severities(checks, ruleId)).toEqual(["PASS"]);
    }
    expect(rulesWith(checks, "BLOCK")).toEqual(["R-XF-01"]);
    expect(followUp.body).toContain("does not correspond to the PAN");
  });

  it("E3: account reuse is rejected without telling the vendor why", async () => {
    const { checks, followUp } = await runScenario("reused_bank_account");
    expect(rulesWith(checks, "BLOCK")).toEqual(["R-DUP-02"]);
    expect(followUp.body).not.toMatch(/Northwind|VF-00001|another vendor|bank account/i);
    expect(followUp.internalNotes.some((n) => n.message.includes("VF-00001"))).toBe(true);
  });

  it("E4a: company name mismatch asks for a bank letter and shows the score", async () => {
    const { checks, followUp } = await runScenario("name_mismatch_company");
    expect(rulesWith(checks, "FIX")).toEqual(["R-NM-04"]);
    expect(checks.find((c) => c.ruleId === "R-NM-04").message).toMatch(/\d+% similar/);
    expect(followUp.body).toContain("bank letter");
  });

  it("E4b: the proprietor's personal account is approved with a note", async () => {
    const { followUp } = await runScenario("sole_proprietor_account");
    expect(followUp.internalNotes.map((n) => n.ruleId)).toContain("R-NM-03");
  });

  it("E5: the disguised file is the only correction", async () => {
    const { checks, followUp } = await runScenario("disguised_document");
    expect(rulesWith(checks, "FIX")).toEqual(["R-DOC-02"]);
    expect(followUp.body).toContain("cancelled_cheque.pdf");
  });

  it("E6: a repeat application cites the existing reference", async () => {
    const { checks, followUp } = await runScenario("already_onboarded");
    expect(rulesWith(checks, "BLOCK")).toEqual(["R-DUP-01"]);
    expect(followUp.body).toContain("VF-00001");
  });

  it("an empty form is Pending and lists what is missing (acceptance test X6)", async () => {
    const { outcome, followUp } = await evaluate(toInput({}));

    expect(outcome).toMatchObject({ decision: "pending", nextAction: "Awaiting vendor corrections" });
    expect(followUp.body).toContain("legal name");
    expect(followUp.body).toContain("PAN card");
    expect(followUp.body).not.toContain("undefined");
  });

  it("every request to a vendor has wording for the vendor", async () => {
    const messy = toInput({
      pan: "bad",
      gstin: "bad",
      gstRegistered: "yes",
      ifsc: "bad",
      accountNumber: "1",
      email: "bad",
      phone: "1",
      pincode: "1",
      documents: [{ docType: "pan_card", originalFilename: "a.txt", detectedType: "unknown", sizeBytes: 0 }],
    });
    const { checks, outcome } = await evaluate(messy);

    expect(outcome.decision).toBe("pending");
    for (const check of checks.filter((c) => c.severity === "FIX")) {
      expect(check.fix, check.ruleId).toMatch(/^[A-Z]/);
    }
    for (const check of checks) expect(check.message, check.ruleId).toMatch(/^["A-Z0-9]/);
  });

  it("the happy path stays approved when an earlier demo run is already saved", async () => {
    const first = asRecord(toInput(buildScenario("happy_path", 1111)), {
      id: "first",
      referenceCode: "VF-00002",
      status: "approved",
    });
    const second = toInput(buildScenario("happy_path", 2222));
    const { outcome } = await evaluate(second, [northwind, first]);
    expect(outcome.decision).toBe("approved");
  });
});
