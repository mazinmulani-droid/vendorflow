// Builds what the run view displays, either from live stream events or from a run
// saved in the database. Every stage shown as finished comes from the server.
import { PIPELINE_STAGES } from "../constants.js";

// A stage the server has not reported yet.
const blankStage = ({ key, label }, index, status) => ({
  key,
  label,
  order: index + 1,
  status,
  durationMs: null,
  checks: [],
});

export const newRun = () => ({
  id: null,
  runNumber: null,
  status: "running",
  pacingMs: null,
  errorMessage: null,
  decision: null,
  stages: PIPELINE_STAGES.map((stage, index) => blankStage(stage, index, "waiting")),
});

const replaceStage = (run, order, changes) => ({
  ...run,
  stages: run.stages.map((stage) => (stage.order === order ? { ...stage, ...changes } : stage)),
});

// Returns the run as it looks after one more event from the server.
export function applyEvent(run, event) {
  switch (event.type) {
    case "run_started":
      return {
        ...run,
        id: event.runId,
        runNumber: event.runNumber,
        rulesVersion: event.rulesVersion,
        pacingMs: event.pacingMs,
      };
    case "stage_started":
      return replaceStage(run, event.order, { status: "running" });
    case "stage_finished":
      return replaceStage(run, event.stage.order, event.stage);
    case "run_completed":
      return { ...run, ...event.run };
    case "run_error":
      return {
        ...run,
        status: "error",
        errorMessage: event.message,
        stages: run.stages.map((stage) =>
          ["waiting", "running"].includes(stage.status) ? { ...stage, status: "not_run" } : stage
        ),
      };
    default:
      return run;
  }
}

// A saved run only contains the stages that happened. Fill in the rest so all
// nine are always listed.
export function fromSavedRun(saved) {
  const done = new Map(saved.stages.map((stage) => [stage.key, stage]));
  const firstMissing = PIPELINE_STAGES.findIndex((stage) => !done.has(stage.key));

  return {
    ...saved,
    pacingMs: null,
    stages: PIPELINE_STAGES.map((stage, index) => {
      if (done.has(stage.key)) return done.get(stage.key);
      if (saved.status !== "running") return blankStage(stage, index, "not_run");
      return blankStage(stage, index, index === firstMissing ? "running" : "waiting");
    }),
  };
}

export const isFinished = (run) => run.status === "completed" || run.status === "error";
