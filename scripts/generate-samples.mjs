// Writes synthetic documents into public/samples, for trying the upload boxes by
// hand. Run with: npm run samples
import { mkdirSync, writeFileSync } from "node:fs";
import { sampleFile } from "../lib/samples/files.js";

const details = {
  legalName: "Sample Vendor Pvt Ltd",
  pan: "ZZACS0000A",
  gstin: "(sample)",
  bankAccountHolder: "Sample Vendor Pvt Ltd",
  bankName: "Sample Bank",
  ifsc: "ZZZZ0000000",
  accountNumber: "0000000000",
};

const files = [
  ["pan_card.pdf", "pan_card", "pdf"],
  ["gst_certificate.pdf", "gst_certificate", "pdf"],
  ["cancelled_cheque.pdf", "cancelled_cheque", "pdf"],
  // A text file with a .pdf name, for the "disguised document" edge case.
  ["disguised_cheque.pdf", "cancelled_cheque", "unknown"],
];

mkdirSync("public/samples", { recursive: true });
for (const [name, docType, detectedType] of files) {
  const file = sampleFile({ docType, originalFilename: name, detectedType }, details);
  writeFileSync(`public/samples/${name}`, await file.text());
  console.log(`public/samples/${name}`);
}
