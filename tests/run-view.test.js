// What the run view shows, from live events and from saved runs.
import { describe, expect, it } from "vitest";
import { applyEvent, fromSavedRun, isFinished, newRun } from "@/lib/client/run-state";

const statuses = (run) => run.stages.map((stage) => stage.status);
const finished = (key, order, status = "passed") => ({
  key, order, status, label: key, durationMs: 3, checks: [],
});

describe("applyEvent", () => {
  it("starts with nine waiting stages", () => {
    expect(statuses(newRun())).toEqual(Array(9).fill("waiting"));
  });

  it("changes only the stage the server reports", () => {
    let run = applyEvent(newRun(), { type: "run_started", runId: "r", runNumber: 2, pacingMs: 500 });
    run = applyEvent(run, { type: "stage_started", order: 1 });
    expect(statuses(run).slice(0, 2)).toEqual(["running", "waiting"]);

    run = applyEvent(run, { type: "stage_finished", stage: finished("intake", 1, "failed") });
    expect(statuses(run).slice(0, 2)).toEqual(["failed", "waiting"]);
    expect(run).toMatchObject({ id: "r", runNumber: 2, pacingMs: 500, status: "running" });
  });

  it("marks unfinished stages as not run after an error", () => {
    let run = applyEvent(newRun(), { type: "stage_finished", stage: finished("intake", 1) });
    run = applyEvent(run, { type: "run_error", message: "stopped" });

    expect(statuses(run)).toEqual(["passed", ...Array(8).fill("not_run")]);
    expect(isFinished(run)).toBe(true);
    expect(run.decision).toBeNull();
  });

  it("ignores events it does not know", () => {
    const run = newRun();
    expect(applyEvent(run, { type: "surprise" })).toBe(run);
  });
});

describe("fromSavedRun", () => {
  const saved = (status) => ({ status, stages: [finished("intake", 1)] });

  it("shows the next stage as running while the run is unfinished", () => {
    expect(statuses(fromSavedRun(saved("running"))).slice(0, 3)).toEqual(["passed", "running", "waiting"]);
  });

  it("shows missing stages of a failed run as not run", () => {
    expect(statuses(fromSavedRun(saved("error"))).slice(1)).toEqual(Array(8).fill("not_run"));
  });
});
