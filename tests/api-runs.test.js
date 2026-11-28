// The streaming run endpoint.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeRepository, scenarioFormData, testEnv } from "./fake-repository";

let repository;
vi.mock("@/lib/db/repository", () => ({ getRepository: () => repository }));
// after() only works inside a real server request.
vi.mock("next/server", () => ({ after: vi.fn() }));

import { POST as startRunRoute } from "@/app/api/submissions/[id]/runs/route";
import { GET as getOne } from "@/app/api/submissions/[id]/route";
import { createSubmission } from "@/lib/intake/create-submission";
import { readSubmissionForm } from "@/lib/intake/read-form";

const context = (id) => ({ params: Promise.resolve({ id }) });
const post = (id) => startRunRoute(new Request("http://test.local", { method: "POST" }), context(id));
const lines = (text) => text.trim().split("\n").map((line) => JSON.parse(line));

async function submit() {
  const { fields, files } = readSubmissionForm(scenarioFormData("happy_path"));
  return createSubmission({ fields, files, repository });
}

beforeEach(() => {
  repository = createFakeRepository();
  for (const [name, value] of Object.entries(testEnv())) vi.stubEnv(name, value);
  vi.stubEnv("DEMO_STAGE_DELAY_MS", "0");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("POST /api/submissions/:id/runs", () => {
  it("streams one JSON line per event", async () => {
    const { id } = await submit();
    const response = await post(id);
    const events = lines(await response.text());

    expect(response.headers.get("content-type")).toContain("application/x-ndjson");
    expect(response.headers.get("cache-control")).toContain("no-transform");
    expect(response.headers.get("content-encoding")).toBe("identity");
    expect(events).toHaveLength(20);
    expect(events.at(-1).run.decision).toBe("approved");
  });

  it("sends the first stage before the run has finished", async () => {
    vi.stubEnv("DEMO_STAGE_DELAY_MS", "200");
    const { id } = await submit();
    const reader = (await post(id)).body.getReader();

    let received = "";
    while (!received.includes("stage_finished")) {
      received += new TextDecoder().decode((await reader.read()).value);
    }

    expect(repository.runs[0].status).toBe("running");
    while (!(await reader.read()).done);
    expect(repository.runs[0].status).toBe("completed");
  });

  it("keeps running after the viewer cancels", async () => {
    const { id } = await submit();
    await (await post(id)).body.cancel();

    await vi.waitFor(() => expect(repository.runs[0].status).toBe("completed"));
    expect(repository.stages).toHaveLength(9);
  });

  it("appears in the submission's history", async () => {
    const { id } = await submit();
    await (await post(id)).text();
    const response = await getOne(new Request("http://test.local"), context(id));
    const text = await response.text();
    const { runs, submission } = JSON.parse(text);

    expect(submission.status).toBe("approved");
    expect(runs).toHaveLength(1);
    expect(runs[0].stages).toHaveLength(9);
    expect(text).not.toMatch(/account_number_enc|account_fingerprint|"v1:/);
  });

  it.each(["nonsense", "00000000-0000-0000-0000-000000000000"])("answers 404 for %s", async (id) => {
    expect((await post(id)).status).toBe(404);
  });

  it("answers 409 while a run is in progress", async () => {
    vi.stubEnv("DEMO_STAGE_DELAY_MS", "100");
    const { id } = await submit();
    const first = await post(id);

    expect((await post(id)).status).toBe(409);
    await first.text();
  });

  it("answers 500 without details if the run cannot start", async () => {
    const { id } = await submit();
    repository.createRun = async () => {
      throw new Error("secret database detail");
    };
    const response = await post(id);

    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("secret database detail");
  });

  it("answers 503 when the server is not configured", async () => {
    vi.stubEnv("FINGERPRINT_SECRET", "");
    expect((await post("00000000-0000-0000-0000-000000000000")).status).toBe(503);
  });
});
