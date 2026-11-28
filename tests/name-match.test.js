import { describe, expect, it } from "vitest";
import { editDistance, nameSimilarity, normaliseName } from "@/lib/validation/name-match";

describe("normaliseName", () => {
  it.each([
    ["Aarav Precision Tools Pvt. Ltd.", "AARAV PRECISION TOOLS"],
    ["M/s Aarav Precision Tools (P) Ltd", "AARAV PRECISION TOOLS"],
    ["The Sharma & Co", "SHARMA"],
    ["Rao & Sons LLP", "RAO AND SONS"],
  ])("%s becomes %s", (input, expected) => {
    expect(normaliseName(input)).toBe(expected);
  });
});

describe("nameSimilarity", () => {
  it("treats different legal suffixes as the same name", () => {
    expect(nameSimilarity("Aarav Tools Pvt Ltd", "AARAV TOOLS PRIVATE LIMITED")).toBe(1);
  });

  it("ignores word order", () => {
    expect(nameSimilarity("Meera Kulkarni", "Kulkarni Meera")).toBe(1);
  });

  it("scores unrelated names low", () => {
    expect(nameSimilarity("Zenith Components Pvt Ltd", "Zenith Trading Co")).toBeLessThan(0.7);
  });

  it("is zero when a name is empty or only a legal suffix", () => {
    expect(nameSimilarity("", "Aarav")).toBe(0);
    expect(nameSimilarity("Pvt Ltd", "Pvt Ltd")).toBe(0);
  });

  it("counts single-character edits", () => {
    expect(editDistance("kitten", "sitting")).toBe(3);
  });
});
