// Upload limits in the browser, sample documents, and document view links.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeRepository, scenarioFormData, testEnv } from "./fake-repository";

let repository;
vi.mock("@/lib/db/repository", () => ({ getRepository: () => repository }));

import { GET } from "@/app/api/documents/[id]/url/route";
import { checkSelectedFiles } from "@/lib/client/upload-limits";
import { createSubmission } from "@/lib/intake/create-submission";
import { readSubmissionForm } from "@/lib/intake/read-form";
import { makePdf, sampleFile } from "@/lib/samples/files";
import { detectFileType } from "@/lib/validation/documents";

const sized = (name, megabytes) => ({ name, size: megabytes * 1024 * 1024 });

describe("checkSelectedFiles", () => {
  it("accepts allowed files and empty choices", () => {
    expect(checkSelectedFiles({ pan_card: sized("a.pdf", 1), gst_certificate: null })).toBeNull();
  });

  it.each([
    [{ pan_card: sized("a.docx", 0.1) }, /not accepted/],
    [{ pan_card: sized("a.pdf", 3) }, /larger than 2 MB/],
    [{ pan_card: sized("a.pdf", 1.9), cancelled_cheque: sized("b.pdf", 1.9), gst_certificate: sized("c.pdf", 0.5) }, /more than 4 MB/],
  ])("explains what is wrong", (files, message) => {
    expect(checkSelectedFiles(files)).toMatch(message);
  });
});

describe("sample documents", () => {
  it("makes a PDF whose object table points at the right places", () => {
    const pdf = makePdf(["Hello (world) \\ café"]);
    const tableStart = Number(pdf.match(/startxref\n(\d+)/)[1]);
    const offsets = [...pdf.matchAll(/(\d{10}) 00000 n/g)].map((m) => Number(m[1]));

    expect(pdf.slice(tableStart, tableStart + 4)).toBe("xref");
    offsets.forEach((offset, i) => expect(pdf.slice(offset, offset + 7)).toBe(`${i + 1} 0 obj`));
    expect(pdf).toContain("(Hello \\(world\\) \\\\ caf )");
    const stream = pdf.match(/stream\n([\s\S]*)\nendstream/)[1];
    expect(pdf).toContain(`/Length ${stream.length}`);
  });

  it("is detected as PDF, is marked synthetic and masks the account", async () => {
    const file = sampleFile(
      { docType: "cancelled_cheque", originalFilename: "cheque.pdf", detectedType: "pdf" },
      { bankAccountHolder: "Test", accountNumber: "5002001234" }
    );
    const text = await file.text();

    expect(detectFileType(new TextEncoder().encode(text))).toBe("pdf");
    expect(text).toContain("SYNTHETIC SAMPLE");
    expect(text).toContain("XXXXXX1234");
    expect(text).not.toContain("5002001234");
  });

  it("makes the disguised file from plain text", async () => {
    const file = sampleFile({ docType: "cancelled_cheque", originalFilename: "c.pdf", detectedType: "unknown" });
    expect(detectFileType(new TextEncoder().encode(await file.text()))).toBe("unknown");
  });
});

describe("GET /api/documents/:id/url", () => {
  const get = (id) => GET(new Request("http://test.local"), { params: Promise.resolve({ id }) });

  beforeEach(async () => {
    repository = createFakeRepository();
    for (const [name, value] of Object.entries(testEnv())) vi.stubEnv(name, value);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { fields, files } = readSubmissionForm(scenarioFormData("disguised_document"));
    await createSubmission({ fields, files, repository });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  const document = (type) => repository.documents.find((d) => d.doc_type === type);

  it("gives a 60-second link", async () => {
    const body = await (await get(document("pan_card").id)).json();

    expect(body.expiresInSeconds).toBe(60);
    expect(body.url).toContain("expires=60");
    expect(body.url).not.toContain("download");
  });

  it("forces a download for a file that is not a PDF or image", async () => {
    const body = await (await get(document("cancelled_cheque").id)).json();
    expect(body.url).toContain("download=cancelled_cheque.pdf");
  });

  it.each(["nope", "00000000-0000-0000-0000-000000000000"])("answers 404 for %s", async (id) => {
    expect((await get(id)).status).toBe(404);
  });

  it("hides storage errors", async () => {
    repository.createSignedUrl = async () => {
      throw new Error("secret database detail");
    };
    const response = await get(document("pan_card").id);

    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("secret database detail");
  });
});
