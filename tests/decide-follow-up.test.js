// Stages 8 and 9: decision precedence and follow-up messages.
import { describe, expect, it } from "vitest";
import { blocked, needsFix, needsReview, note, passed, skipped, stageStatus } from "@/lib/pipeline/checks";
import { decide, NEXT_ACTIONS } from "@/lib/pipeline/decide";
import { buildFollowUp } from "@/lib/pipeline/follow-up";

const PASS = passed("R-1", "p", "ok");
const INFO = note("R-2", "i", "fyi");
const SKIP = skipped("R-3", "s", "not run");
const REVIEW = needsReview("R-4", "r", "internal-review-detail");
const FIX = needsFix("R-5", "f", "internal-fix-detail", { fix: "Please send X." });
const BLOCK = blocked("R-DUP-02", "b", "internal: used by VF-00001", { relatedReference: "VF-00001" });

describe("decide", () => {
  it("approves when nothing needs attention", () => {
    expect(decide([PASS, INFO, SKIP])).toMatchObject({ decision: "approved", reasons: [] });
  });

  it("sends review items to procurement", () => {
    expect(decide([PASS, REVIEW])).toMatchObject({
      decision: "pending",
      nextAction: NEXT_ACTIONS.awaitingReview,
    });
  });

  it("puts vendor corrections ahead of review", () => {
    const outcome = decide([PASS, REVIEW, FIX]);
    expect(outcome.nextAction).toBe(NEXT_ACTIONS.awaitingVendor);
    expect(outcome.reasons.map((reason) => reason.ruleId)).toEqual(["R-5", "R-4"]);
  });

  it("puts a blocking issue ahead of everything", () => {
    const outcome = decide([PASS, REVIEW, FIX, BLOCK]);
    expect(outcome.decision).toBe("rejected");
    expect(outcome.reasons.map((reason) => reason.ruleId)).toEqual(["R-DUP-02"]);
  });

  it.each([[[]], [[SKIP]], [undefined]])("refuses to decide from %o", (checks) => {
    expect(() => decide(checks)).toThrow();
  });

  it("refuses an unknown severity", () => {
    expect(() => decide([PASS, { ruleId: "R-9", severity: "OK" }])).toThrow(/Unknown severity/);
  });
});

describe("stageStatus", () => {
  it.each([
    [[PASS, INFO], "passed"],
    [[PASS, SKIP], "passed"],
    [[PASS, REVIEW], "warning"],
    [[REVIEW, FIX], "failed"],
    [[BLOCK], "failed"],
    [[SKIP], "skipped"],
  ])("summarises %#", (checks, expected) => {
    expect(stageStatus(checks)).toBe(expected);
  });
});

describe("follow-up message", () => {
  const submission = { legalName: "Test Traders", contactName: "Asha" };
  const build = (checks) =>
    buildFollowUp({ referenceCode: "VF-00007", submission, outcome: decide(checks), checks });

  it("confirms an approval without a list of corrections", () => {
    const { body } = build([PASS]);
    expect(body).toContain("Dear Asha");
    expect(body).toContain("VF-00007");
    expect(body).not.toMatch(/^1\./m);
  });

  it("numbers each correction once and hides internal detail", () => {
    const { body } = build([PASS, FIX, FIX, REVIEW]);
    expect(body).toContain("1. Please send X.");
    expect(body).not.toContain("2.");
    expect(body).not.toContain("internal");
  });

  it("sends a holding message when only procurement has work to do", () => {
    const { body, internalNotes } = build([PASS, REVIEW]);
    expect(body).toContain("being reviewed");
    expect(body).not.toContain("internal");
    expect(internalNotes).toEqual([{ ruleId: "R-4", severity: "REVIEW", message: "internal-review-detail" }]);
  });

  it("stays vague about a fraud signal but records it for procurement", () => {
    const { body, internalNotes } = build([PASS, BLOCK]);
    expect(body).toContain("unable to complete verification");
    expect(body).not.toMatch(/VF-00001|bank|account|another vendor/i);
    expect(internalNotes[0].message).toContain("VF-00001");
  });

  it("stays vague if a fraud signal comes with another blocking issue", () => {
    const identity = blocked("R-XF-01", "x", "different PAN");
    const { body } = build([PASS, identity, BLOCK]);
    expect(body).toContain("unable to complete verification");
    expect(body).not.toContain("GSTIN");
  });
});
