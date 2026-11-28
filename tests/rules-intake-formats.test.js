// Stages 1 and 2: rules R-REQ-01..04 and R-FMT-01..08.
import { describe, expect, it } from "vitest";
import { runFormats } from "@/lib/pipeline/stages/formats";
import { runIntake } from "@/lib/pipeline/stages/intake";
import { severities, toInput, validInput } from "./helpers";

describe("Stage 1: intake", () => {
  it("passes a complete submission", () => {
    expect(runIntake(validInput()).every((check) => check.severity === "PASS")).toBe(true);
  });

  it("R-REQ-01 lists every missing field of an empty form", () => {
    const [check] = runIntake(toInput({}));

    expect(check).toMatchObject({ ruleId: "R-REQ-01", severity: "FIX" });
    for (const field of ["legal name", "PAN", "state", "entity type", "bank account number", "GST registration status"]) {
      expect(check.fix).toContain(field);
    }
  });

  it("R-REQ-02 asks for the GSTIN of a registered vendor", () => {
    expect(severities(runIntake(validInput({ gstin: "" })), "R-REQ-02")).toEqual(["FIX"]);
  });

  it("R-REQ-02 needs no GSTIN from an unregistered vendor", () => {
    const checks = runIntake(validInput({ gstRegistered: false, gstin: "" }));
    expect(severities(checks, "R-REQ-02")).toEqual(["INFO"]);
    expect(severities(checks, "R-REQ-04")).toEqual(["PASS"]);
  });

  it("R-REQ-03 catches account numbers that do not match", () => {
    const checks = runIntake(validInput({ confirmAccountNumber: "999999999" }));
    expect(severities(checks, "R-REQ-03")).toEqual(["FIX"]);
  });

  it("R-REQ-03 is skipped, not passed, with no account number", () => {
    const checks = runIntake(validInput({ accountNumber: "", confirmAccountNumber: "" }));
    expect(severities(checks, "R-REQ-03")).toEqual(["SKIPPED"]);
  });

  it("R-REQ-04 flags a GSTIN from a vendor who says they are unregistered", () => {
    const checks = runIntake(validInput({ gstRegistered: false }));
    expect(severities(checks, "R-REQ-04")).toEqual(["FIX"]);
  });
});

describe("Stage 2: formats", () => {
  const run = (changes) => runFormats(validInput(changes));

  it("passes a valid submission", () => {
    expect(run({}).every((check) => check.severity === "PASS")).toBe(true);
  });

  it("R-FMT-01 rejects a badly formed PAN and skips R-FMT-02", () => {
    const checks = run({ pan: "ABC123" });
    expect(severities(checks, "R-FMT-01")).toEqual(["FIX"]);
    expect(severities(checks, "R-FMT-02")).toEqual(["SKIPPED"]);
  });

  it("R-FMT-02 rejects an unknown PAN holder type", () => {
    expect(severities(run({ pan: "ZZAXA1234K" }), "R-FMT-02")).toEqual(["FIX"]);
  });

  it("R-FMT-03 rejects a badly formed GSTIN and skips the checks that need it", () => {
    const checks = run({ gstin: "27ABC" });
    expect(severities(checks, "R-FMT-03")).toEqual(["FIX"]);
    expect(severities(checks, "R-FMT-04")).toEqual(["SKIPPED"]);
    expect(severities(checks, "R-FMT-05")).toEqual(["SKIPPED"]);
  });

  it("R-FMT-04 rejects a state code that does not exist", () => {
    expect(severities(run({ gstin: "55ZZACA1234K1Z5" }), "R-FMT-04")).toEqual(["FIX"]);
  });

  it("R-FMT-05 reports a wrong check digit as a likely typo", () => {
    const { gstin } = validInput();
    const wrong = gstin.slice(0, 14) + (gstin[14] === "A" ? "B" : "A");
    const check = run({ gstin: wrong }).find((item) => item.ruleId === "R-FMT-05");

    expect(check.severity).toBe("FIX");
    expect(check.fix).toMatch(/typo/);
  });

  it("skips GSTIN checks for an unregistered vendor", () => {
    const checks = run({ gstRegistered: false, gstin: "" });
    expect(severities(checks, "R-FMT-05")).toEqual(["SKIPPED"]);
  });

  it.each([
    ["R-FMT-06", { ifsc: "HDFC123" }],
    ["R-FMT-07", { accountNumber: "1234" }],
  ])("%s rejects a bad value", (ruleId, changes) => {
    expect(severities(run(changes), ruleId)).toEqual(["FIX"]);
  });

  it.each([{ email: "nobody" }, { phone: "12345" }, { pincode: "41" }])(
    "R-FMT-08 rejects %o",
    (changes) => {
      expect(severities(run(changes), "R-FMT-08")).toContain("FIX");
    }
  );
});
