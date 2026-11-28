// Makes small synthetic documents for demo scenarios, in the browser or in
// scripts. A genuine sample is a readable one-page PDF clearly marked as fake.
// The disguised file (scenario E5) is plain text with a .pdf name.
import { DOCUMENT_TYPES } from "../validation/reference-data.js";

// PDF text strings may only contain plain characters; brackets must be escaped.
const pdfText = (value) =>
  String(value).replace(/[^\x20-\x7e]/g, " ").replace(/([\\()])/g, "\\$1");

// Writes a minimal valid one-page PDF containing the given lines.
export function makePdf(lines) {
  const content = [
    "BT",
    "/F1 12 Tf",
    "18 TL",
    "56 780 Td",
    ...lines.map((line) => `(${pdfText(line)}) Tj T*`),
    "ET",
  ].join("\n");

  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];

  // The table at the end records where each object starts (in bytes; the text is
  // plain ASCII, so characters and bytes are the same).
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((body, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });

  const tableStart = pdf.length;
  const entries = offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${entries}`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${tableStart}\n%%EOF\n`;
  return pdf;
}

// What each sample says. The account number is deliberately masked.
function documentLines(docType, details) {
  const account = details.accountNumber ? `XXXXXX${details.accountNumber.slice(-4)}` : "";
  const bodies = {
    pan_card: [`Name: ${details.legalName ?? ""}`, `PAN: ${details.pan ?? ""}`],
    gst_certificate: [`Legal name: ${details.legalName ?? ""}`, `GSTIN: ${details.gstin ?? ""}`],
    cancelled_cheque: [
      "CANCELLED",
      `Account holder: ${details.bankAccountHolder ?? ""}`,
      `Bank: ${details.bankName ?? ""}   IFSC: ${details.ifsc ?? ""}`,
      `Account: ${account}`,
    ],
    msme_certificate: [`Enterprise: ${details.legalName ?? ""}`],
  };

  return [
    "SYNTHETIC SAMPLE - NOT A REAL DOCUMENT",
    "Created by VendorFlow for demonstration only.",
    "",
    DOCUMENT_TYPES[docType] ?? "Document",
    ...(bodies[docType] ?? []),
  ];
}

// document: { docType, originalFilename, detectedType }
// details:  the submission's values, printed on the sample.
export function sampleFile({ docType, originalFilename, detectedType }, details = {}) {
  const content =
    detectedType === "pdf"
      ? makePdf(documentLines(docType, details))
      : "This is an ordinary text file that has been renamed to look like a PDF.\n";

  return new File([content], originalFilename, { type: "application/pdf" });
}
