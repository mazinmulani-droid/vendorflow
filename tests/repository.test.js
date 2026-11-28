// The database queries, checked against a stand-in that records them.
import { describe, expect, it } from "vitest";
import { createRepository } from "@/lib/db/repository";

function recordingSupabase({ rows = {}, error = null } = {}) {
  const queries = [];
  const from = () => {
    const query = { filters: [] };
    queries.push(query);
    const builder = {
      select: () => builder,
      eq: (column, value) => (query.filters.push(["eq", column, value]), builder),
      neq: (column, value) => (query.filters.push(["neq", column, value]), builder),
      in: (column, value) => (query.filters.push(["in", column, value]), builder),
      order: () => builder,
      insert: () => builder,
      single: async () => ({ data: null, error }),
      limit: async () => ({ data: rows[query.filters[0][1]] ?? [], error }),
    };
    return builder;
  };
  return { queries, supabase: { from, storage: { from: () => ({}) } } };
}

const row = { id: "other", reference_code: "VF-00009", status: "approved", pan: "P", email: "e", phone: null };

describe("findRelated", () => {
  const submission = { id: "me", pan: "P", accountFingerprint: "F", email: "e", phone: "" };

  it("searches each value that exists, excluding itself and unfinished ones", async () => {
    const { queries, supabase } = recordingSupabase();
    await createRepository(supabase).findRelated(submission);

    expect(queries.map((q) => q.filters[0])).toEqual([
      ["eq", "pan", "P"],
      ["eq", "account_fingerprint", "F"],
      ["eq", "email", "e"],
    ]);
    for (const query of queries) {
      expect(query.filters).toContainEqual(["neq", "id", "me"]);
      expect(query.filters).toContainEqual(["in", "status", ["approved", "pending", "rejected"]]);
    }
  });

  it("lists a submission once even if several values match", async () => {
    const { supabase } = recordingSupabase({ rows: { pan: [row], email: [row] } });
    const found = await createRepository(supabase).findRelated(submission);

    expect(found).toEqual([
      expect.objectContaining({ referenceCode: "VF-00009", pan: "P", accountFingerprint: "", phone: "" }),
    ]);
  });

  it("throws if a search fails, so a duplicate check cannot silently pass", async () => {
    const { supabase } = recordingSupabase({ error: { message: "timeout" } });
    await expect(createRepository(supabase).findRelated(submission)).rejects.toThrow("timeout");
  });
});

describe("createRun", () => {
  it("returns null when the run number is already taken", async () => {
    const { supabase } = recordingSupabase({ error: { code: "23505", message: "duplicate" } });
    expect(await createRepository(supabase).createRun({})).toBeNull();
  });

  it("throws on any other error", async () => {
    const { supabase } = recordingSupabase({ error: { code: "42501", message: "denied" } });
    await expect(createRepository(supabase).createRun({})).rejects.toThrow("denied");
  });
});
