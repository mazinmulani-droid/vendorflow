// The API endpoints, with an in-memory repository instead of Supabase.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeRepository, scenarioFormData, testEnv } from "./fake-repository";

let repository;
vi.mock("@/lib/db/repository", () => ({ getRepository: () => repository }));

import { GET as getOne } from "@/app/api/submissions/[id]/route";
import { GET as list, POST } from "@/app/api/submissions/route";
import { MAX_SUBMISSIONS_PER_MINUTE } from "@/lib/constants";
import { buildScenario } from "@/lib/samples/scenarios";

const URL_BASE = "http://test.local/api/submissions";
const post = (body, headers) => POST(new Request(URL_BASE, { method: "POST", body, headers }));
const detail = (id) => getOne(new Request(`${URL_BASE}/${id}`), { params: Promise.resolve({ id }) });

beforeEach(() => {
  repository = createFakeRepository();
  for (const [name, value] of Object.entries(testEnv())) vi.stubEnv(name, value);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("POST /api/submissions", () => {
  it("saves a submission and returns its reference", async () => {
    const response = await post(scenarioFormData("happy_path"));

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ referenceCode: "VF-00001", status: "submitted" });
    expect(repository.documents).toHaveLength(3);
  });

  it("refuses data that is not a form", async () => {
    const response = await post("{}", { "content-type": "application/json" });
    expect(response.status).toBe(400);
  });

  it("explains a refused file", async () => {
    const formData = new FormData();
    formData.set("pan_card", new File(["x"], "pan.exe"));
    const response = await post(formData);

    expect(response.status).toBe(400);
    expect((await response.json()).error).toMatch(/PDF, PNG or JPEG/);
    expect(repository.submissions).toEqual([]);
  });

  it("refuses an oversized request before reading it", async () => {
    const response = await post(new FormData(), { "content-length": String(6 * 1024 * 1024) });
    expect(response.status).toBe(413);
  });

  it("refuses new submissions once the limit for a minute is reached", async () => {
    repository.countSubmissionsSince = async () => MAX_SUBMISSIONS_PER_MINUTE;
    const response = await post(scenarioFormData("happy_path"));

    expect(response.status).toBe(429);
    expect(repository.submissions).toEqual([]);
  });

  it("hides internal error details", async () => {
    repository = createFakeRepository({ failOn: "insertSubmission" });
    const response = await post(scenarioFormData("happy_path"));
    const text = await response.text();

    expect(response.status).toBe(500);
    expect(text).not.toContain("secret database detail");
  });
});

describe("reading submissions", () => {
  const { accountNumber, pan } = buildScenario("happy_path", 1234);

  const expectNoBankSecrets = (text) => {
    expect(text).not.toContain(accountNumber);
    expect(text).not.toMatch(/account_number_enc|account_fingerprint|v1:/);
    expect(text).not.toContain(repository.submissions[0].account_fingerprint);
  };

  it("lists submissions with masked identifiers and totals", async () => {
    await post(scenarioFormData("happy_path"));
    const text = await (await list()).text();
    const body = JSON.parse(text);

    expect(body.stats).toEqual({ total: 1, submitted: 1 });
    expect(body.submissions[0].pan).toContain("•");
    expect(text).not.toContain(pan);
    expectNoBankSecrets(text);
  });

  it("returns one submission with a masked account and its documents", async () => {
    const { id } = await (await post(scenarioFormData("happy_path"))).json();
    const response = await detail(id);
    const text = await response.text();
    const body = JSON.parse(text);

    expect(response.status).toBe(200);
    expect(body.submission.accountNumberMasked).toBe(`XXXXXX${accountNumber.slice(-4)}`);
    expect(body.submission.pan).toBe(pan);
    expect(body.documents).toHaveLength(3);
    expect(text).not.toContain("storage_path");
    expectNoBankSecrets(text);
  });

  it.each(["not-an-id", "00000000-0000-0000-0000-000000000000"])(
    "answers 404 for %s",
    async (id) => expect((await detail(id)).status).toBe(404)
  );

  it("answers 500 without details if the database fails", async () => {
    repository = createFakeRepository({ failOn: "list" });
    const response = await list();

    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("secret database detail");
  });

  it("answers 503 when the server is not configured", async () => {
    vi.stubEnv("ENCRYPTION_KEY", "");

    expect((await list()).status).toBe(503);
    expect((await post(new FormData())).status).toBe(503);
  });
});
