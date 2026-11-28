// Rules about uploaded files. We read only the first few bytes of a file to see
// what it really is; we do not read the document's contents (no OCR).

// Each allowed file type starts with a fixed "signature".
const SIGNATURES = {
  pdf: [0x25, 0x50, 0x44, 0x46], // %PDF
  png: [0x89, 0x50, 0x4e, 0x47],
  jpeg: [0xff, 0xd8, 0xff],
};

const EXTENSIONS = { pdf: "pdf", png: "png", jpg: "jpeg", jpeg: "jpeg" };

// bytes: a Uint8Array (or Buffer) holding at least the start of the file.
export function detectFileType(bytes) {
  const match = Object.entries(SIGNATURES).find(([, signature]) =>
    signature.every((byte, index) => bytes?.[index] === byte)
  );
  return match ? match[0] : "unknown";
}

// The type the file name claims to be, or "unknown".
export function typeFromFilename(filename) {
  const extension = String(filename ?? "").toLowerCase().split(".").pop();
  return EXTENSIONS[extension] ?? "unknown";
}

export function requiredDocumentTypes({ gstRegistered }) {
  const required = ["pan_card", "cancelled_cheque"];
  if (gstRegistered === true) required.push("gst_certificate");
  return required;
}
