// Starts a verification run and follows it to the end.
//
// Normal case: read the live stream, one event per line.
// If the connection stalls or drops, or another run is already in progress, the
// saved run is read from the database every second or so instead. Either way,
// the screen only ever shows what the server recorded.
import { applyEvent, fromSavedRun, isFinished, newRun } from "./run-state.js";

export const IDLE_MS = 8000; // silence on the stream before switching to reading saved results
const POLL_MS = 1500;
const GIVE_UP_MS = 90_000;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function errorMessageFrom(response) {
  try {
    return (await response.json()).error ?? `Request failed (${response.status}).`;
  } catch {
    return `Request failed (${response.status}).`;
  }
}

// Reads the stream line by line. Throws if nothing arrives for idleMs.
export async function readEvents(body, onEvent, idleMs = IDLE_MS) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let unfinished = "";

  try {
    for (;;) {
      let timer;
      const silence = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("The live connection stalled.")), idleMs);
      });
      const { value, done } = await Promise.race([reader.read(), silence]).finally(() =>
        clearTimeout(timer)
      );
      if (done) return;

      const lines = (unfinished + decoder.decode(value, { stream: true })).split("\n");
      unfinished = lines.pop();
      lines.filter(Boolean).forEach((line) => onEvent(JSON.parse(line)));
    }
  } finally {
    // Stops reading; the server finishes the run regardless.
    reader.cancel().catch(() => {});
  }
}

// previousRunNumber: the newest run that existed before this one was requested,
// so that an old result is never mistaken for the new one.
export async function followRun({
  submissionId,
  previousRunNumber = 0,
  onUpdate,
  fetchImpl = (...args) => fetch(...args),
  idleMs = IDLE_MS,
  sleep = wait,
  now = Date.now,
}) {
  let run = newRun();
  const update = (next) => {
    run = next;
    onUpdate(run);
  };
  update(run);

  let alreadyRunning = false;
  try {
    const response = await fetchImpl(`/api/submissions/${submissionId}/runs`, { method: "POST" });
    if (response.status === 409) {
      alreadyRunning = true;
    } else if (!response.ok) {
      // The server refused: nothing was started, so there is nothing to follow.
      throw Object.assign(new Error(await errorMessageFrom(response)), { refused: true });
    } else {
      await readEvents(response.body, (event) => update(applyEvent(run, event)), idleMs);
    }
  } catch (error) {
    if (error.refused) throw error;
    // A network problem: fall through and read the saved run.
  }

  if (isFinished(run)) return run;

  // A run that was already going counts, even if it is the "previous" one.
  const oldest = alreadyRunning ? previousRunNumber : previousRunNumber + 1;
  const started = now();
  let seen = false;

  while (now() - started < GIVE_UP_MS) {
    try {
      const response = await fetchImpl(`/api/submissions/${submissionId}`, { cache: "no-store" });
      if (response.ok) {
        const { runs } = await response.json();
        const latest = runs[0];
        if (latest && latest.runNumber >= oldest) {
          seen = true;
          update({ ...fromSavedRun(latest), reconnected: true });
          if (isFinished(run)) return run;
        }
      }
    } catch {
      // Still offline: try again.
    }
    // If no new run ever appears, the request probably never reached the server.
    if (!seen && now() - started > idleMs) break;
    await sleep(POLL_MS);
  }

  throw new Error(
    seen
      ? "The run is taking too long. Reload the page to see its latest state."
      : "The verification could not be started. Check your connection and try again."
  );
}
