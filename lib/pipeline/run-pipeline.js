// Runs one verification: the nine stages in order. Each stage's result is saved
// to the database and then reported through emit(), so what the screen shows is
// always something that really happened.
//
// startRun()   checks that a run may begin and creates its database record.
// executeRun() does the work.
import {
  DEFAULT_STAGE_DELAY_MS,
  MAX_STAGE_DELAY_MS,
  PIPELINE_STAGES,
  RULES_VERSION,
  RUN_TIMEOUT_MS,
} from "../constants.js";
import { toPipelineInput, toRunView, toStageView } from "../db/submission-mapper.js";
import { note, stageStatus } from "./checks.js";
import { decide } from "./decide.js";
import { buildFollowUp } from "./follow-up.js";
import { CHECK_STAGES } from "./stages/index.js";

// How the decision stage is coloured in the run view.
const DECISION_STAGE_STATUS = { approved: "passed", pending: "warning", rejected: "failed" };

export function pacingDelay(env = process.env) {
  const value = env.DEMO_STAGE_DELAY_MS?.trim();
  const delay = value ? Number(value) : DEFAULT_STAGE_DELAY_MS;
  if (!Number.isFinite(delay)) return DEFAULT_STAGE_DELAY_MS;
  return Math.min(Math.max(delay, 0), MAX_STAGE_DELAY_MS);
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const refuse = (status, message) => ({ ok: false, status, message });
const BUSY = "A verification run is already in progress for this submission.";

export async function startRun({ submissionId, repository, now = () => new Date() }) {
  const found = await repository.getSubmission(submissionId);
  if (!found) return refuse(404, "Submission not found.");

  const runs = await repository.listRuns(submissionId);
  const unfinished = runs.filter((run) => run.status === "running");
  const isRecent = (run) => now() - new Date(run.started_at) < RUN_TIMEOUT_MS;
  if (unfinished.some(isRecent)) return refuse(409, BUSY);

  // Older "running" records were cut off (for example by a server timeout).
  for (const run of unfinished) {
    await repository.updateRun(run.id, {
      status: "error",
      error_message: "Interrupted before finishing.",
      finished_at: now().toISOString(),
    });
  }

  const run = await repository.createRun({
    submission_id: submissionId,
    run_number: Math.max(0, ...runs.map((item) => item.run_number)) + 1,
    started_at: now().toISOString(),
    status: "running",
    rules_version: RULES_VERSION,
  });
  if (!run) return refuse(409, BUSY);

  return { ok: true, context: { ...found, run } };
}

// The nine steps. Each compute() returns { status, checks }. Later steps use
// what earlier ones collected in "state".
function buildSteps({ submission, documents }, { repository, env }) {
  const state = { input: null, checks: [], outcome: null, followUp: null };
  const findRelated = (input) => repository.findRelated(input);

  const checkSteps = CHECK_STAGES.map(({ key, run }) => ({
    key,
    async compute() {
      // Built inside the first step so that a failure here is reported too.
      state.input ??= toPipelineInput(submission, documents, env);
      const checks = await run(state.input, { findRelated });
      state.checks.push(...checks);
      return { status: stageStatus(checks), checks };
    },
  }));

  const decisionStep = {
    key: "decision",
    async compute() {
      state.outcome = decide(state.checks);
      return { status: DECISION_STAGE_STATUS[state.outcome.decision], checks: state.outcome.reasons };
    },
  };

  const followUpStep = {
    key: "follow_up",
    async compute() {
      state.followUp = buildFollowUp({
        referenceCode: submission.reference_code,
        submission: state.input,
        outcome: state.outcome,
        checks: state.checks,
      });
      const drafted = note(null, "Vendor message", "A draft was prepared for the vendor. Nothing has been sent.");
      return { status: "passed", checks: [drafted] };
    },
  };

  return { steps: [...checkSteps, decisionStep, followUpStep], state };
}

const stageInfo = (key) => {
  const index = PIPELINE_STAGES.findIndex((stage) => stage.key === key);
  return { key, order: index + 1, label: PIPELINE_STAGES[index].label };
};

export async function executeRun(
  context,
  { repository, emit = () => {}, env = process.env, pacingMs = pacingDelay(env), sleep = wait }
) {
  const { submission, run } = context;
  const runStarted = Date.now();
  const savedStages = [];
  let current = null; // the stage being worked on, for error reporting

  // A viewer who closes the page must not stop or break the run.
  const report = (event) => {
    try {
      emit(event);
    } catch {
      // nothing to do: the result is saved in the database either way
    }
  };

  // A submission with an earlier decision keeps it while being checked again.
  const hadDecision = ["approved", "pending", "rejected"].includes(submission.status);

  async function saveStage(stage, status, checks, startedAt, durationMs) {
    const row = {
      run_id: run.id,
      stage_key: stage.key,
      stage_order: stage.order,
      label: stage.label,
      status,
      started_at: startedAt.toISOString(),
      finished_at: new Date(startedAt.getTime() + durationMs).toISOString(),
      duration_ms: durationMs,
      checks,
    };
    await repository.saveStage(row);
    savedStages.push(row);
    report({ type: "stage_finished", stage: toStageView(row) });
  }

  // Marks the run as failed without ever leaving a decision behind. Each save is
  // attempted separately, because the database may be what is failing.
  async function recordFailure(message) {
    const attempt = async (action) => {
      try {
        await action();
      } catch (error) {
        console.error("Could not record the failure:", error.message);
      }
    };

    if (current) {
      const { stage, startedAt, clock } = current;
      await attempt(() =>
        saveStage(stage, "error", [], startedAt, Math.round(performance.now() - clock))
      );
    }
    await attempt(() =>
      repository.updateRun(run.id, {
        status: "error",
        error_message: message,
        finished_at: new Date().toISOString(),
        duration_ms: Date.now() - runStarted,
        decision: null,
        next_action: null,
        decision_summary: null,
        reasons: [],
        internal_notes: [],
        follow_up_subject: null,
        follow_up_body: null,
      })
    );
    if (!hadDecision) {
      await attempt(() => repository.updateSubmission(submission.id, { status: "error" }));
    }
  }

  try {
    report({
      type: "run_started",
      runId: run.id,
      runNumber: run.run_number,
      rulesVersion: run.rules_version,
      pacingMs,
      stages: PIPELINE_STAGES.map(({ key }) => stageInfo(key)),
    });
    if (!hadDecision) await repository.updateSubmission(submission.id, { status: "processing" });

    const { steps, state } = buildSteps(context, { repository, env });

    for (const [index, step] of steps.entries()) {
      if (index > 0 && pacingMs > 0) await sleep(pacingMs);

      const stage = stageInfo(step.key);
      const startedAt = new Date();
      current = { stage, startedAt, clock: performance.now() };
      report({ type: "stage_started", key: stage.key, order: stage.order });

      const { status, checks } = await step.compute();
      // Measured time of the checks only: excludes saving and the pacing pause.
      const durationMs = Math.round(performance.now() - current.clock);
      await saveStage(stage, status, checks, startedAt, durationMs);
      current = null;
    }

    const { outcome, followUp } = state;
    const finished = await repository.updateRun(run.id, {
      status: "completed",
      finished_at: new Date().toISOString(),
      duration_ms: Date.now() - runStarted,
      decision: outcome.decision,
      next_action: outcome.nextAction,
      decision_summary: outcome.summary,
      reasons: outcome.reasons,
      internal_notes: followUp.internalNotes,
      follow_up_subject: followUp.subject,
      follow_up_body: followUp.body,
    });
    await repository.updateSubmission(submission.id, {
      status: outcome.decision,
      latest_run_id: run.id,
    });

    const view = toRunView(finished, savedStages);
    report({ type: "run_completed", run: view });
    return view;
  } catch (error) {
    // Details go to the server log; the stored and displayed message is plain.
    console.error(`Run ${run.id} failed:`, error.message);
    const message = current
      ? `The "${current.stage.label}" stage could not be completed. No decision was made.`
      : "The results could not be saved. No decision was made.";

    await recordFailure(message);
    report({ type: "run_error", message });
    return null;
  }
}
