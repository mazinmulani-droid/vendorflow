import { describe, expect, it } from "vitest";
import { REQUIRED_TABLES } from "@/lib/constants";
import { checkDatabase } from "@/lib/setup/check-database";

// A stand-in for the Supabase client, so no network is needed.
function fakeSupabase({ missingTables = [], bucket = { public: false } } = {}) {
  return {
    from: (table) => ({
      select: () => ({
        limit: async () => ({
          error: missingTables.includes(table)
            ? { message: `Could not find the table ${table}` }
            : null,
        }),
      }),
    }),
    storage: {
      getBucket: async () =>
        bucket
          ? { data: bucket, error: null }
          : { data: null, error: { message: "Bucket not found" } },
    },
  };
}

describe("checkDatabase", () => {
  it("passes when all tables and a private bucket exist", async () => {
    const result = await checkDatabase(fakeSupabase());

    expect(result.ok).toBe(true);
    expect(result.tables.map((table) => table.name)).toEqual(REQUIRED_TABLES);
  });

  it("fails and names the table that is missing", async () => {
    const result = await checkDatabase(fakeSupabase({ missingTables: ["runs"] }));

    expect(result.ok).toBe(false);
    expect(result.tables.filter((table) => !table.ok).map((t) => t.name)).toEqual(["runs"]);
  });

  it("fails when the bucket is missing", async () => {
    const result = await checkDatabase(fakeSupabase({ bucket: null }));

    expect(result.ok).toBe(false);
    expect(result.bucket.error).toBe("Bucket not found");
  });

  it("fails when the bucket is public", async () => {
    const result = await checkDatabase(fakeSupabase({ bucket: { public: true } }));

    expect(result.ok).toBe(false);
    expect(result.bucket.error).toMatch(/private/);
  });
});
