// Whole verification runs, with an in-memory database.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PIPELINE_STAGES, RUN_TIMEOUT_MS } from "@/lib/constants";
import { createSubmission } from "@/lib/intake/create-submission";
import { readSubmissionForm } from "@/lib/intake/read-form";
import { executeRun, pacingDelay, startRun } from "@/lib/pipeline/run-pipeline";
import { buildBaselineVendor, SCENARIOS } from "@/lib/samples/scenarios";
import { createFakeRepository, scenarioFormData, testEnv } from "./fake-repository";

const env = testEnv();
const STAGE_KEYS = PIPELINE_STAGES.map((stage) => stage.key);

beforeEach(() => vi.spyOn(console, "error").mockImplementation(() => {}));
afterEach(() => vi.restoreAllMocks());

async function submit(repository, key = "happy_path", serial = 4321) {
  // The baseline vendor is the "already_onboarded" scenario.
  const { fields, files } = readSubmissionForm(scenarioFormData(key, serial));
  return createSubmission({ fields, files, repository, env });
}

async function run(repository, submissionId, options = {}) {
  const events = [];
  const started = await startRun({ submissionId, repository });
  if (!started.ok) return { started, events };

  const view = await executeRun(started.context, {
    repository,
    env,
    pacingMs: 0,
    emit: (event) => events.push(event),
    ...options,
  });
  return { started, events, view };
}

const statusOf = (repository, id) => repository.submissions.find((s) => s.id === id).status;

// The deciding rules each scenario must end with.
const EXPECTED_RULES = {
  happy_path: [],
  incomplete_typo: ["R-FMT-05", "R-DOC-01"],
  gstin_other_taxpayer: ["R-XF-01"],
  reused_bank_account: ["R-DUP-02"],
  name_mismatch_company: ["R-NM-04"],
  sole_proprietor_account: [],
  disguised_document: ["R-DOC-02"],
  already_onboarded: ["R-DUP-01"],
};

describe("every demo scenario through the full pipeline", () => {
  it.each(SCENARIOS)("$code ends as $expected", async ({ key, expected }) => {
    const repository = createFakeRepository();
    const baseline = await submit(repository, "already_onboarded");
    expect((await run(repository, baseline.id)).view.decision).toBe("approved");

    const { id } = await submit(repository, key);
    const { view } = await run(repository, id);

    expect(view.decision, view.summary).toBe(expected);
    expect([...new Set(view.reasons.map((r) => r.ruleId))]).toEqual(EXPECTED_RULES[key]);
    expect(statusOf(repository, id)).toBe(expected);
    expect(view.followUp.body).toContain("VF-00002");
    expect(JSON.stringify(view)).not.toContain(buildBaselineVendor().accountNumber);
  });
});

describe("a completed run", () => {
  it("saves nine stages in order and links the run to the submission", async () => {
    const repository = createFakeRepository();
    const { id } = await submit(repository);
    const { view } = await run(repository, id);

    expect(repository.stages.map((s) => s.stage_key)).toEqual(STAGE_KEYS);
    expect(repository.stages.map((s) => s.stage_order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(view.stages.find((s) => s.key === "external").status).toBe("skipped");
    expect(view.stages.every((s) => Number.isInteger(s.durationMs) && s.durationMs >= 0)).toBe(true);
    expect(repository.submissions[0].latest_run_id).toBe(view.id);
    expect(repository.runs[0]).toMatchObject({ status: "completed", rules_version: "2026.11-v1" });
  });

  it("reports each stage only after it has been saved", async () => {
    const repository = createFakeRepository();
    const { id } = await submit(repository);
    const savedAtReport = [];
    const started = await startRun({ submissionId: id, repository });
    const events = [];

    await executeRun(started.context, {
      repository,
      env,
      pacingMs: 0,
      emit: (event) => {
        events.push(event.type);
        if (event.type === "stage_finished") savedAtReport.push(repository.stages.length);
      },
    });

    expect(savedAtReport).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(events[0]).toBe("run_started");
    expect(events.slice(1, -1)).toEqual(Array(9).fill(["stage_started", "stage_finished"]).flat());
    expect(events.at(-1)).toBe("run_completed");
  });

  it("pauses between stages, and not before the first", async () => {
    const repository = createFakeRepository();
    const { id } = await submit(repository);
    const sleep = vi.fn(async () => {});
    const { events } = await run(repository, id, { pacingMs: 250, sleep });

    expect(sleep).toHaveBeenCalledTimes(8);
    expect(sleep).toHaveBeenCalledWith(250);
    expect(events[0].pacingMs).toBe(250);
  });

  it("finishes even if the viewer disconnects", async () => {
    const repository = createFakeRepository();
    const { id } = await submit(repository);
    const { view } = await run(repository, id, {
      emit: () => {
        throw new Error("stream closed");
      },
    });

    expect(view.decision).toBe("approved");
    expect(repository.stages).toHaveLength(9);
  });

  it("keeps history when run again, and does not match itself", async () => {
    const repository = createFakeRepository();
    const { id } = await submit(repository);
    await run(repository, id);
    const { view } = await run(repository, id);

    expect(view).toMatchObject({ runNumber: 2, decision: "approved" });
    expect(repository.runs).toHaveLength(2);
    expect(repository.stages).toHaveLength(18);
    expect(repository.submissions[0].latest_run_id).toBe(view.id);
  });

  it("can change its answer when other records change", async () => {
    const repository = createFakeRepository();
    const first = await submit(repository, "happy_path", 1111);
    const second = await submit(repository, "happy_path", 1111);
    await run(repository, first.id);

    const { view } = await run(repository, second.id);

    expect(view.decision).toBe("rejected");
    expect(view.reasons.map((r) => r.ruleId)).toEqual(["R-DUP-01"]);
  });
});

describe("a run that fails (acceptance test X8)", () => {
  const expectNoDecision = (repository) => {
    expect(repository.runs.at(-1)).toMatchObject({ status: "error", decision: null });
    expect(repository.runs.at(-1).follow_up_body).toBeNull();
  };

  it("marks the failing stage and makes no decision", async () => {
    const repository = createFakeRepository({ failOn: "findRelated" });
    const { id } = await submit(repository);
    const { view, events } = await run(repository, id);

    expect(view).toBeNull();
    expect(repository.stages.map((s) => s.status).at(-1)).toBe("error");
    expect(repository.stages.map((s) => s.stage_key)).toEqual(STAGE_KEYS.slice(0, 5));
    expect(events.at(-1)).toMatchObject({ type: "run_error" });
    expect(JSON.stringify([events, repository.runs])).not.toContain("secret database detail");
    expect(statusOf(repository, id)).toBe("error");
    expectNoDecision(repository);
  });

  it.each(["saveStage:formats", "completeRun", "finishSubmission"])(
    "leaves no decision if %s fails",
    async (failOn) => {
      const repository = createFakeRepository({ failOn });
      const { id } = await submit(repository);
      const { events } = await run(repository, id);

      expect(events.at(-1).type).toBe("run_error");
      expect(events.map((e) => e.type)).not.toContain("run_completed");
      expect(statusOf(repository, id)).toBe("error");
      expectNoDecision(repository);
    }
  );

  it("reports a wrong encryption key at the first stage", async () => {
    const repository = createFakeRepository();
    const { id } = await submit(repository);
    const { events } = await run(repository, id, { env: testEnv(9) });

    expect(events.at(-1).message).toContain("Intake and completeness");
    expectNoDecision(repository);
  });

  it("keeps the earlier decision if a re-run fails", async () => {
    const repository = createFakeRepository();
    const { id } = await submit(repository);
    const { view } = await run(repository, id);
    repository.findRelated = async () => {
      throw new Error("database down");
    };
    await run(repository, id);

    expect(statusOf(repository, id)).toBe("approved");
    expect(repository.submissions[0].latest_run_id).toBe(view.id);
    expectNoDecision(repository);
  });
});

describe("starting a run", () => {
  it("answers 404 for an unknown submission", async () => {
    const started = await startRun({ submissionId: "missing", repository: createFakeRepository() });
    expect(started).toMatchObject({ ok: false, status: 404 });
  });

  it("refuses a second run while one is in progress", async () => {
    const repository = createFakeRepository();
    const { id } = await submit(repository);
    await startRun({ submissionId: id, repository });

    const second = await startRun({ submissionId: id, repository });

    expect(second).toMatchObject({ ok: false, status: 409 });
  });

  it("closes an interrupted run and starts a new one", async () => {
    const repository = createFakeRepository();
    const { id } = await submit(repository);
    await startRun({ submissionId: id, repository });
    const later = () => new Date(Date.now() + RUN_TIMEOUT_MS + 1000);

    const second = await startRun({ submissionId: id, repository, now: later });

    expect(second.ok).toBe(true);
    expect(repository.runs.map((r) => r.status)).toEqual(["error", "running"]);
  });

  it("refuses if another request takes the run number first", async () => {
    const repository = createFakeRepository();
    const { id } = await submit(repository);
    repository.createRun = async () => null;

    expect(await startRun({ submissionId: id, repository })).toMatchObject({ status: 409 });
  });
});

describe("pacingDelay", () => {
  it.each([
    [undefined, 500],
    ["", 500],
    ["abc", 500],
    ["0", 0],
    ["800", 800],
    ["-5", 0],
    ["999999", 3000],
  ])("reads %o as %i ms", (value, expected) => {
    expect(pacingDelay({ DEMO_STAGE_DELAY_MS: value })).toBe(expected);
  });
});
