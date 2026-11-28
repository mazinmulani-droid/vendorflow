// Keeps the written rules and the code in step: every rule ID in the code must be
// documented in docs/DECISION_RULES.md, and every documented rule must exist.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const RULE_ID = /R-[A-Z]+-\d{2}/g;
const ids = (text) => text.match(RULE_ID) ?? [];
const unique = (list) => [...new Set(list)].sort();

describe("decision rules document", () => {
  it("lists the same rule IDs as the check stages", () => {
    const folder = "lib/pipeline/stages";
    const code = readdirSync(folder).flatMap((file) => ids(readFileSync(`${folder}/${file}`, "utf8")));
    // Only the rule tables count as "documented": rows that start with "| R-".
    const documented = readFileSync("docs/DECISION_RULES.md", "utf8")
      .split("\n")
      .filter((line) => line.startsWith("| R-"))
      .map((line) => ids(line)[0]);

    expect(unique(documented)).toEqual(unique(code));
  });
});
