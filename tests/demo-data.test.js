// The reset tool (tested on a stand-in, never on real data) and sample files.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { deleteAllData } from "@/lib/setup/reset-data";
import { detectFileType } from "@/lib/validation/documents";

function fakeSupabase({ paths = [], failOn } = {}) {
  const log = [];
  const reply = (step, data) => ({ data, error: failOn === step ? { message: "boom" } : null });
  return {
    log,
    from: (table) => ({
      select: () => ({
        order: () => ({ range: async (a, b) => reply("list", paths.slice(a, b + 1).map((p) => ({ storage_path: p }))) }),
      }),
      delete: () => ({
        not: () => ({ select: async () => (log.push(`delete ${table}`), reply("delete", [{ id: 1 }, { id: 2 }])) }),
      }),
    }),
    storage: {
      from: () => ({ remove: async (batch) => (log.push(`remove ${batch.length}`), reply("remove", [])) }),
    },
  };
}

describe("deleteAllData", () => {
  it("removes files in batches, then the submissions", async () => {
    const supabase = fakeSupabase({ paths: Array.from({ length: 150 }, (_, i) => `p${i}`) });

    expect(await deleteAllData(supabase)).toEqual({ files: 150, submissions: 2 });
    expect(supabase.log).toEqual(["remove 100", "remove 50", "delete submissions"]);
  });

  it("keeps the records if the files cannot be removed", async () => {
    const supabase = fakeSupabase({ paths: ["a"], failOn: "remove" });

    await expect(deleteAllData(supabase)).rejects.toThrow("boom");
    expect(supabase.log).not.toContain("delete submissions");
  });
});

describe("sample files in public/samples", () => {
  const typeOf = (name) => detectFileType(readFileSync(`public/samples/${name}`));

  it.each(["pan_card.pdf", "cancelled_cheque.pdf", "gst_certificate.pdf"])("%s is a PDF", (name) => {
    expect(typeOf(name)).toBe("pdf");
  });

  it("the disguised file is not", () => {
    expect(typeOf("disguised_cheque.pdf")).toBe("unknown");
  });
});
