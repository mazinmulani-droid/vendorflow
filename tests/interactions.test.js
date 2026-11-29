// The logic behind the interactive features: instant feedback, the command menu
// and the dashboard's "new since last refresh".
import { describe, expect, it } from "vitest";
import { buildCommands, filterCommands, moveSelection } from "@/lib/client/commands";
import { newIds } from "@/lib/client/dashboard";
import { checkIdentifiers, fieldHint, nameMatchPreview, PLAYGROUND_SAMPLES } from "@/lib/client/live-checks";
import { buildScenario, SCENARIOS } from "@/lib/samples/scenarios";
import { evaluate, toInput } from "./helpers";

const sample = (key) => PLAYGROUND_SAMPLES.find((s) => s.key === key);
const flagged = (checks) =>
  checks.filter((c) => ["FIX", "BLOCK"].includes(c.severity)).map((c) => `${c.ruleId} ${c.severity}`);

describe("try-the-rules panel", () => {
  it("passes the valid sample", () => {
    const checks = checkIdentifiers(sample("valid"));
    expect(checks.map((c) => c.ruleId).sort()).toEqual(
      ["R-FMT-01", "R-FMT-02", "R-FMT-03", "R-FMT-04", "R-FMT-05", "R-XF-01"]
    );
    expect(checks.every((c) => c.severity === "PASS")).toBe(true);
  });

  it("shows the typo and the other-taxpayer samples differently", () => {
    expect(flagged(checkIdentifiers(sample("typo")))).toEqual(["R-FMT-05 FIX"]);
    expect(flagged(checkIdentifiers(sample("other")))).toEqual(["R-XF-01 BLOCK"]);
  });

  it("never reports a pass for empty values", () => {
    expect(checkIdentifiers({ pan: "", gstin: "" }).every((c) => c.severity === "SKIPPED")).toBe(true);
  });
});

describe("form hints", () => {
  const values = buildScenario("happy_path", 1234);

  it.each(["pan", "gstin", "ifsc", "confirmAccountNumber"])("confirms a good %s", (name) => {
    expect(fieldHint(name, values).tone).toBe("good");
  });

  it("says nothing about an empty field", () => {
    expect(fieldHint("pan", {})).toBeNull();
    expect(fieldHint("legalName", values)).toBeNull();
  });

  it("counts characters while a value is incomplete", () => {
    expect(fieldHint("pan", { pan: "zzac" })).toEqual({ tone: "info", text: "4 of 10 characters" });
  });

  it.each([
    ["pan", { pan: "1234567890" }, /5 letters/],
    ["gstin", { ...values, gstin: values.gstin.slice(0, 14) + "0" }, /typo|Check digit matches/],
    ["gstin", { ...values, pan: "ZZZCZ0000Z" }, /different PAN/],
    ["gstin", { ...values, stateCode: "29" }, /not the selected state/],
    ["ifsc", { ifsc: "HDFC1000123" }, /zero/],
    ["confirmAccountNumber", { accountNumber: "123456789", confirmAccountNumber: "12345" }, /not match/],
  ])("explains a problem with %s", (name, input, message) => {
    expect(fieldHint(name, input).text).toMatch(message);
  });

  it("never repeats an account number", () => {
    const text = fieldHint("confirmAccountNumber", values).text;
    expect(text).not.toContain(values.accountNumber);
  });
});

describe("name match preview", () => {
  // The preview must never promise something the server would not do.
  it.each(SCENARIOS.map((s) => s.key))("agrees with the name rules for %s", async (key) => {
    const form = buildScenario(key, 1234);
    const preview = nameMatchPreview(form);
    const { checks } = await evaluate(toInput(form));
    const rule = checks.find((c) => c.ruleId.startsWith("R-NM"));
    const expected = { "R-NM-01": "good", "R-NM-02": "info", "R-NM-03": "good", "R-NM-04": "warn" };

    expect(preview.tone).toBe(expected[rule.ruleId]);
  });

  it("waits for both names", () => {
    expect(nameMatchPreview({ legalName: "Aarav" })).toBeNull();
  });
});

describe("command menu", () => {
  const commands = buildCommands(
    Array.from({ length: 8 }, (_, i) => ({
      id: `s${i}`,
      referenceCode: `VF-0000${i}`,
      legalName: i === 0 ? "" : `Vendor ${i}`,
      status: "approved",
    }))
  );

  it("offers pages, every demo and the newest submissions", () => {
    const shown = filterCommands(commands, "");
    expect(shown.filter((c) => c.group === "Load a demo")).toHaveLength(SCENARIOS.length);
    expect(shown.filter((c) => c.group === "Submissions")).toHaveLength(5);
  });

  it("matches every typed word, ignoring capitals", () => {
    expect(filterCommands(commands, "VENDOR 3").map((c) => c.id)).toContain("s3");
    expect(filterCommands(commands, "vf-00007").map((c) => c.id)).toEqual(["s7"]);
    expect(filterCommands(commands, "e4a")[0].href).toBe("/submit?scenario=name_mismatch_company");
    expect(filterCommands(commands, "zzzz")).toEqual([]);
  });

  it("wraps the selection around", () => {
    expect(moveSelection(0, -1, 4)).toBe(3);
    expect(moveSelection(3, 1, 4)).toBe(0);
    expect(moveSelection(0, 1, 0)).toBe(0);
  });
});

describe("newIds", () => {
  it("is empty on the first load and lists only arrivals after that", () => {
    expect(newIds(null, [{ id: 1 }])).toEqual([]);
    expect(newIds([{ id: 1 }], [{ id: 2 }, { id: 1 }])).toEqual([2]);
  });
});

describe("outcome bar", () => {
  it("splits the total into fixed parts that add up", async () => {
    const { outcomeShares } = await import("@/lib/client/dashboard");
    const parts = outcomeShares({ all: 4, approved: 2, pending: 1, rejected: 1, undecided: 0 });

    expect(parts.map((p) => p.key)).toEqual(["approved", "pending", "rejected", "undecided"]);
    expect(parts.map((p) => p.percent)).toEqual([50, 25, 25, 0]);
    expect(parts.reduce((sum, p) => sum + p.share, 0)).toBe(1);
  });

  it("is all zero when there is nothing yet", async () => {
    const { outcomeShares } = await import("@/lib/client/dashboard");
    expect(outcomeShares({ all: 0 }).every((p) => p.share === 0)).toBe(true);
  });
});
