import { describe, expect, it } from "vitest";
import { detectFileType, requiredDocumentTypes, typeFromFilename } from "@/lib/validation/documents";
import { normalisePhone, normaliseSubmission, normaliseYesNo } from "@/lib/validation/normalise";

describe("normaliseSubmission", () => {
  it("tidies spacing and capital letters (acceptance test X7)", () => {
    const result = normaliseSubmission({
      pan: "  zzaca1234k ",
      ifsc: "hdfc0000123",
      email: " Accounts@Vendor.Example ",
      legalName: "  Aarav   Tools ",
      accountNumber: "5002 0012 34",
    });

    expect(result).toMatchObject({
      pan: "ZZACA1234K",
      ifsc: "HDFC0000123",
      email: "accounts@vendor.example",
      legalName: "Aarav Tools",
      accountNumber: "5002001234",
    });
  });

  it("turns missing fields into empty text", () => {
    expect(normaliseSubmission({}).pan).toBe("");
    expect(normaliseSubmission({}).documents).toEqual([]);
  });

  it.each(["+91 98765 43210", "919876543210", "09876543210", "98765-43210"])(
    "reads the phone number %s",
    (value) => expect(normalisePhone(value)).toBe("9876543210")
  );

  it("only treats clear answers as yes or no", () => {
    expect(normaliseYesNo("yes")).toBe(true);
    expect(normaliseYesNo("false")).toBe(false);
    expect(normaliseYesNo("")).toBeNull();
    expect(normaliseYesNo(undefined)).toBeNull();
  });
});

describe("document helpers", () => {
  const bytes = (...values) => Uint8Array.from(values);

  it("recognises files by their first bytes", () => {
    expect(detectFileType(Buffer.from("%PDF-1.7 ..."))).toBe("pdf");
    expect(detectFileType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d))).toBe("png");
    expect(detectFileType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("jpeg");
    expect(detectFileType(Buffer.from("just some text"))).toBe("unknown");
    expect(detectFileType(bytes())).toBe("unknown");
  });

  it("reads the type a file name claims", () => {
    expect(typeFromFilename("Cheque.PDF")).toBe("pdf");
    expect(typeFromFilename("scan.jpg")).toBe("jpeg");
    expect(typeFromFilename("notes.docx")).toBe("unknown");
  });

  it("requires a GST certificate only from GST registered vendors", () => {
    expect(requiredDocumentTypes({ gstRegistered: true })).toContain("gst_certificate");
    expect(requiredDocumentTypes({ gstRegistered: false })).toEqual(["pan_card", "cancelled_cheque"]);
  });
});
