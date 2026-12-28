// Dashboard data: filtering, totals, the runs endpoint and the rules page list.
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeRepository, scenarioFormData, testEnv } from "./fake-repository";

let repository;
vi.mock("@/lib/db/repository", () => ({ getRepository: () => repository }));

import { GET as getRuns } from "@/app/api/runs/route";
import { GET as list } from "@/app/api/submissions/route";
import { countByFilter, filterSubmissions, toCsv } from "@/lib/client/dashboard";
import { PIPELINE_STAGES } from "@/lib/constants";
import { createSubmission } from "@/lib/intake/create-submission";
import { readSubmissionForm } from "@/lib/intake/read-form";
import { executeRun, startRun } from "@/lib/pipeline/run-pipeline";
import { RULE_CATALOG } from "@/lib/rules-catalog";
import { buildScenario } from "@/lib/samples/scenarios";

const items = [
  { referenceCode: "VF-00001", legalName: "Aarav Tools", status: "approved" },
  { referenceCode: "VF-00002", legalName: "Zenith", status: "pending" },
  { referenceCode: "VF-00003", legalName: "", status: "error" },
  { referenceCode: "VF-00004", legalName: "Orbit", status: "submitted" },
];

describe("dashboard filtering", () => {
  it("counts each group", () => {
    expect(countByFilter(items)).toEqual({ all: 4, approved: 1, pending: 1, rejected: 0, undecided: 2 });
  });

  it("filters by status and searches name or reference", () => {
    expect(filterSubmissions(items, { status: "undecided" })).toHaveLength(2);
    expect(filterSubmissions(items, { query: " zen " })).toEqual([items[1]]);
    expect(filterSubmissions(items, { query: "00004" })).toEqual([items[3]]);
    expect(filterSubmissions(items, { status: "approved", query: "zenith" })).toEqual([]);
  });
});

describe("CSV download", () => {
  it("quotes values and stops spreadsheet formulas", () => {
    const [heading, first, second] = toCsv([
      { referenceCode: "VF-00001", legalName: 'Tools, "A" Ltd', status: "approved" },
      { referenceCode: "VF-00002", legalName: "=HYPERLINK(1)", status: "pending" },
    ]).split("\r\n");

    expect(heading).toMatch(/^"Reference","Vendor"/);
    expect(first).toContain('"Tools, ""A"" Ltd"');
    expect(second).toContain(`"'=HYPERLINK(1)"`);
  });
});

describe("dashboard endpoints", () => {
  beforeEach(async () => {
    repository = createFakeRepository();
    for (const [name, value] of Object.entries(testEnv())) vi.stubEnv(name, value);
    vi.spyOn(console, "error").mockImplementation(() => {});

    const { fields, files } = readSubmissionForm(scenarioFormData("incomplete_typo"));
    const { id } = await createSubmission({ fields, files, repository });
    const started = await startRun({ submissionId: id, repository });
    await executeRun(started.context, { repository, pacingMs: 0 });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("lists each submission with its next action", async () => {
    const { submissions } = await (await list()).json();
    expect(submissions[0]).toMatchObject({ status: "pending", nextAction: "Awaiting vendor corrections" });
  });

  it("lists recent runs without sensitive values", async () => {
    const text = await (await getRuns()).text();
    const { accountNumber, pan } = buildScenario("incomplete_typo", 1234);

    expect(JSON.parse(text).runs[0]).toMatchObject({
      referenceCode: "VF-00001",
      legalName: "Bluepeak Packaging Pvt Ltd",
      decision: "pending",
      runNumber: 1,
    });
    expect(text).not.toContain(accountNumber);
    expect(text).not.toContain(pan);
  });

  it("hides database errors", async () => {
    repository.listRecentRuns = async () => {
      throw new Error("secret database detail");
    };
    const response = await getRuns();

    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("secret database detail");
  });
});

describe("rules page", () => {
  const documented = readFileSync("docs/DECISION_RULES.md", "utf8")
    .split("\n")
    .filter((line) => line.startsWith("| R-"))
    .map((line) => line.match(/R-[A-Z]+-\d{2}/)[0]);

  it("lists exactly the documented rules", () => {
    const shown = RULE_CATALOG.flatMap((group) => group.rules.map(([id]) => id));
    expect([...shown].sort()).toEqual([...documented].sort());
  });

  it("groups them under real checking stages, in order", () => {
    expect(RULE_CATALOG.map((group) => group.stage)).toEqual(PIPELINE_STAGES.slice(0, 7).map((s) => s.key));
  });
});
