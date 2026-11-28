// Checks that the secret settings (environment variables) are in place.

export const DATABASE_ENV_VARS = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"];

export const REQUIRED_ENV_VARS = [
  ...DATABASE_ENV_VARS,
  "ENCRYPTION_KEY",
  "FINGERPRINT_SECRET",
];

// Returns the names (never the values) of settings that are absent or blank.
export function findMissingEnvVars(env, names = REQUIRED_ENV_VARS) {
  return names.filter((name) => !env[name]?.trim());
}

// The bank-account encryption (AES-256) needs a key of exactly 32 bytes,
// written as base64 text.
export function isValidEncryptionKey(value) {
  if (!value) return false;
  const text = value.trim();
  if (!/^[A-Za-z0-9+/]{43}=$/.test(text)) return false;
  return Buffer.from(text, "base64").length === 32;
}
