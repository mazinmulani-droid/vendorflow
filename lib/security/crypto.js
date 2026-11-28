// Protects bank account numbers. Server only.
//   * encryptText / decryptText: AES-256-GCM, so the stored value is unreadable
//     without ENCRYPTION_KEY, and any tampering is detected.
//   * accountFingerprint: a one-way code that is the same for the same account,
//     so re-used accounts can be found without storing or comparing numbers.
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import { isValidEncryptionKey } from "../env.js";

const ALGORITHM = "aes-256-gcm";
const TAG_BYTES = 16;

function encryptionKey(env) {
  if (!isValidEncryptionKey(env.ENCRYPTION_KEY)) {
    throw new Error("ENCRYPTION_KEY is missing or is not 32 bytes of base64.");
  }
  return Buffer.from(env.ENCRYPTION_KEY.trim(), "base64");
}

// Result looks like "v1:<iv>:<tag>:<data>". A new random iv each time means the
// same account number never produces the same stored text twice.
export function encryptText(plainText, env = process.env) {
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, encryptionKey(env), iv, { authTagLength: TAG_BYTES });
  const data = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
  const parts = [iv, cipher.getAuthTag(), data].map((part) => part.toString("base64"));
  return ["v1", ...parts].join(":");
}

export function decryptText(stored, env = process.env) {
  const [version, iv, tag, data] = String(stored).split(":");
  if (version !== "v1" || !iv || !tag || !data) {
    throw new Error("Unrecognised encrypted value.");
  }
  const decipher = createDecipheriv(ALGORITHM, encryptionKey(env), Buffer.from(iv, "base64"), {
    authTagLength: TAG_BYTES,
  });
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64")), decipher.final()]).toString("utf8");
}

// Built from the bank code (first 4 letters of the IFSC) and the account number,
// so naming a different branch of the same bank does not hide a re-used account.
export function accountFingerprint(ifsc, accountNumber, env = process.env) {
  if (!ifsc || !accountNumber) return null;

  const secret = env.FINGERPRINT_SECRET?.trim();
  if (!secret) throw new Error("FINGERPRINT_SECRET is missing.");

  return createHmac("sha256", secret)
    .update(`${ifsc.slice(0, 4).toUpperCase()}:${accountNumber}`)
    .digest("hex");
}
