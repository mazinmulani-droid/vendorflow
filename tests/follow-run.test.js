// Following a run: the live stream, and what happens when the connection fails.
import { describe, expect, it, vi } from "vitest";
import { followRun } from "@/lib/client/follow-run";

const encoder = new TextEncoder();
const line = (event) => encoder.encode(`${JSON.stringify(event)}\n`);
const stage = { key: "intake", order: 1, label: "Intake", status: "passed", durationMs: 1, checks: [] };
const completedRun = (runNumber = 1) => ({
  id: "run", runNumber, status: "completed", decision: "approved", stages: [stage],
});

const STARTED = { type: "run_started", runId: "run", runNumber: 1, pacingMs: 0 };
const EVENTS = [STARTED, { type: "stage_finished", stage }, { type: "run_completed", run: completedRun() }];

// A response whose body sends the given pieces, then closes, errors or hangs.
function streaming(pieces, ending = "close") {
  const body = new ReadableStream({
    start(controller) {
      pieces.forEach((piece) => controller.enqueue(piece));
      if (ending === "close") controller.close();
      if (ending === "error") setTimeout(() => controller.error(new Error("network lost")), 5);
    },
  });
  return new Response(body, { status: 200 });
}

// post: reply to starting a run. saved: successive replies when reading it back.
function server({ post, saved = [] }) {
  const calls = { post: 0, get: 0 };
  const fetchImpl = vi.fn(async (url, options) => {
    if (options?.method === "POST") {
      calls.post += 1;
      return post();
    }
    const runs = saved[Math.min(calls.get, saved.length - 1)] ?? [];
    calls.get += 1;
    return Response.json({ runs });
  });
  return { fetchImpl, calls };
}

// A clock that moves forward each time we "sleep", so tests do not wait.
function follow(fetchImpl, options = {}) {
  const updates = [];
  let time = 0;
  const promise = followRun({
    submissionId: "s",
    fetchImpl,
    idleMs: 30,
    onUpdate: (run) => updates.push(run),
    now: () => time,
    sleep: async (ms) => {
      time += ms;
    },
    ...options,
  });
  return { promise, updates };
}

describe("followRun", () => {
  it("builds the run from the live stream", async () => {
    const { fetchImpl, calls } = server({ post: () => streaming(EVENTS.map(line)) });
    const { promise, updates } = follow(fetchImpl);

    expect(await promise).toMatchObject({ status: "completed", decision: "approved" });
    expect(updates.at(-1).reconnected).toBeUndefined();
    expect(calls.get).toBe(0);
  });

  it("copes with a line split across two pieces", async () => {
    const all = encoder.encode(EVENTS.map((e) => JSON.stringify(e)).join("\n") + "\n");
    const { fetchImpl } = server({ post: () => streaming([all.slice(0, 25), all.slice(25)]) });

    expect((await follow(fetchImpl).promise).status).toBe("completed");
  });

  it.each(["error", "hang", "close"])(
    "reads the saved run if the stream ends early (%s)",
    async (ending) => {
      const { fetchImpl, calls } = server({
        post: () => streaming([line(STARTED)], ending),
        saved: [[{ ...completedRun(), status: "running" }], [completedRun()]],
      });
      const result = await follow(fetchImpl).promise;

      expect(result).toMatchObject({ status: "completed", reconnected: true });
      expect(calls.get).toBe(2);
    }
  );

  it("follows the run already in progress after a 409", async () => {
    const { fetchImpl } = server({
      post: () => Response.json({ error: "busy" }, { status: 409 }),
      saved: [[completedRun(3)]],
    });
    const result = await follow(fetchImpl, { previousRunNumber: 3 }).promise;

    expect(result.runNumber).toBe(3);
  });

  it("never shows an older run as the new result", async () => {
    const { fetchImpl } = server({
      post: () => {
        throw new TypeError("offline");
      },
      saved: [[completedRun(2)]],
    });
    const { promise, updates } = follow(fetchImpl, { previousRunNumber: 2 });

    await expect(promise).rejects.toThrow(/could not be started/);
    expect(updates.every((run) => run.decision === null)).toBe(true);
  });

  it("passes on the server's reason when it refuses", async () => {
    const { fetchImpl, calls } = server({
      post: () => Response.json({ error: "Submission not found." }, { status: 404 }),
    });

    await expect(follow(fetchImpl).promise).rejects.toThrow("Submission not found.");
    expect(calls.get).toBe(0);
  });
});
