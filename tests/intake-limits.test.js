// If a size limit were ever missing, uploads must be refused, not allowed.
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/constants", async (original) => ({
  ...(await original()),
  MAX_FILE_BYTES: undefined,
}));

import { readSubmissionForm } from "@/lib/intake/read-form";

describe("upload limits fail closed", () => {
  it("refuses a file when the limit is unavailable", () => {
    const formData = new FormData();
    formData.set("pan_card", new File(["%PDF"], "pan.pdf"));

    expect(() => readSubmissionForm(formData)).toThrow(expect.objectContaining({ status: 413 }));
  });
});
