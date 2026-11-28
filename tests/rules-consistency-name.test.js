// Stages 3 and 4: rules R-XF-01..06 and R-NM-01..04.
import { describe, expect, it } from "vitest";
import { runBankName } from "@/lib/pipeline/stages/bank-name";
import { bankNameMatches, runConsistency } from "@/lib/pipeline/stages/consistency";
import { makeGstin } from "@/lib/samples/scenarios";
import { BANKS } from "@/lib/validation/reference-data";
import { severities, validInput } from "./helpers";

describe("Stage 3: cross-field consistency", () => {
  const run = (changes) => runConsistency(validInput(changes));

  it("passes a consistent submission", () => {
    expect(run({}).every((check) => check.severity === "PASS")).toBe(true);
  });

  it("R-XF-01 blocks a GSTIN that carries a different PAN", () => {
    const checks = run({ gstin: makeGstin("27", "ZZFCC9999Q") });
    expect(severities(checks, "R-XF-01")).toEqual(["BLOCK"]);
  });

  it("R-XF-01 and R-XF-04 are skipped when the GSTIN has a typo", () => {
    const { gstin } = validInput();
    const wrong = gstin.slice(0, 14) + (gstin[14] === "A" ? "B" : "A");
    const checks = run({ gstin: wrong });

    expect(severities(checks, "R-XF-01")).toEqual(["SKIPPED"]);
    expect(severities(checks, "R-XF-04")).toEqual(["SKIPPED"]);
  });

  it("R-XF-02 catches a personal PAN given for a company", () => {
    expect(severities(run({ pan: "ZZAPA1234K" }), "R-XF-02")).toEqual(["FIX"]);
  });

  it("R-XF-03 asks for review when the PAN initial does not fit the name", () => {
    expect(severities(run({ pan: "ZZACQ1234K" }), "R-XF-03")).toEqual(["REVIEW"]);
  });

  it("R-XF-03 uses the surname for a sole proprietor", () => {
    const checks = run({
      entityType: "sole_proprietorship",
      legalName: "Meera Textiles",
      contactName: "Meera Kulkarni",
      pan: "ZZJPK1234T",
    });
    expect(severities(checks, "R-XF-03")).toEqual(["PASS"]);
  });

  it("R-XF-04 catches a GSTIN from another state", () => {
    const { pan } = validInput();
    expect(severities(run({ gstin: makeGstin("29", pan) }), "R-XF-04")).toEqual(["FIX"]);
  });

  it("R-XF-05 catches an IFSC from a different bank", () => {
    expect(severities(run({ bankName: "State Bank of India" }), "R-XF-05")).toEqual(["FIX"]);
  });

  it("R-XF-05 says not checked for a bank code outside the local table", () => {
    expect(severities(run({ ifsc: "ZZZZ0000123" }), "R-XF-05")).toEqual(["SKIPPED"]);
  });

  it("R-XF-05 recognises common ways of typing a bank name", () => {
    expect(bankNameMatches("SBI", BANKS.SBIN)).toBe(true);
    expect(bankNameMatches("H.D.F.C", BANKS.HDFC)).toBe(false);
    expect(bankNameMatches("HDFC Bank Ltd.", BANKS.HDFC)).toBe(true);
    expect(bankNameMatches("Union Bank of India", BANKS.IDIB)).toBe(false);
  });

  it("R-XF-06 asks for review when the pincode is outside the state's region", () => {
    expect(severities(run({ pincode: "110001" }), "R-XF-06")).toEqual(["REVIEW"]);
  });
});

describe("Stage 4: bank account holder name", () => {
  const run = (changes) => runBankName(validInput(changes));

  it("R-NM-01 passes the same name written differently", () => {
    expect(severities(run({}), "R-NM-01")).toEqual(["PASS"]);
  });

  it("R-NM-02 asks for review of a close name", () => {
    const checks = run({ bankAccountHolder: "Aarav Precision Pvt Ltd" });
    expect(severities(checks, "R-NM-02")).toEqual(["REVIEW"]);
  });

  it("R-NM-03 accepts a sole proprietor's personal account", () => {
    const checks = run({
      entityType: "sole_proprietorship",
      legalName: "Meera Textiles",
      contactName: "Meera Kulkarni",
      bankAccountHolder: "Meera Kulkarni",
    });
    expect(severities(checks, "R-NM-03")).toEqual(["INFO"]);
  });

  it("R-NM-04 applies the strict rule to a company paying into a person's account", () => {
    const checks = run({ contactName: "Meera Kulkarni", bankAccountHolder: "Meera Kulkarni" });
    expect(severities(checks, "R-NM-04")).toEqual(["FIX", "REVIEW"]);
  });

  it("R-NM-04 applies when a proprietor uses someone else's account", () => {
    const checks = run({
      entityType: "sole_proprietorship",
      legalName: "Meera Textiles",
      contactName: "Meera Kulkarni",
      bankAccountHolder: "Rahul Verma",
    });
    expect(severities(checks, "R-NM-04")).toEqual(["FIX", "REVIEW"]);
  });

  it("is skipped, not passed, without an account holder name", () => {
    expect(severities(run({ bankAccountHolder: "" }), "R-NM-01")).toEqual(["SKIPPED"]);
  });
});
