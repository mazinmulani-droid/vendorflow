// Makes tiny synthetic files for demo scenarios. A "pdf" starts with the PDF
// signature; the disguised file (scenario E5) is plain text with a .pdf name.
// Readable sample documents are produced in a later phase.

export function sampleFile({ docType, originalFilename, detectedType }) {
  const label = `VendorFlow synthetic sample: ${docType}`;
  const content =
    detectedType === "pdf" ? `%PDF-1.4\n% ${label}\n%%EOF\n` : `${label}. This is only text.\n`;

  return new File([content], originalFilename, { type: "application/pdf" });
}
