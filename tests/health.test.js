import { afterEach, describe, expect, it, vi } from "vitest";

// Replace the database check so the test needs no real Supabase.
vi.mock("@/lib/setup/check-database", () => ({ checkDatabase: vi.fn() }));

import { GET } from "@/app/api/health/route";
import { checkDatabase } from "@/lib/setup/check-database";

function useFakeSettings() {
  vi.stubEnv("SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-only-key");
}

async function callHealth() {
  const response = await GET();
  return { status: response.status, text: await response.text() };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("GET /api/health", () => {
  it("says not_configured when Supabase settings are missing", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");

    const { status, text } = await callHealth();

    expect(status).toBe(200);
    expect(JSON.parse(text)).toMatchObject({ app: "ok", database: "not_configured" });
    expect(checkDatabase).not.toHaveBeenCalled();
  });

  it("says ready when the database check passes", async () => {
    useFakeSettings();
    checkDatabase.mockResolvedValue({ ok: true });

    const { text } = await callHealth();

    expect(JSON.parse(text).database).toBe("ready");
  });

  it("says not_ready without leaking error details or keys", async () => {
    useFakeSettings();
    vi.spyOn(console, "error").mockImplementation(() => {});
    checkDatabase.mockRejectedValue(new Error("secret internal detail"));

    const { text } = await callHealth();

    expect(JSON.parse(text).database).toBe("not_ready");
    expect(text).not.toContain("secret internal detail");
    expect(text).not.toContain("test-only-key");
  });
});
