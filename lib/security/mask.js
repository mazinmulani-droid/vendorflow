// Hides most of a sensitive value for display.

const BULLET = "•";

// Bank account: only the last 4 digits are ever shown.
export function maskAccount(last4) {
  return `XXXXXX${last4 ?? ""}`;
}

// The last digits are kept only for numbers long enough that 4 digits do not
// give most of the number away.
export function lastFour(accountNumber) {
  return accountNumber && accountNumber.length >= 8 ? accountNumber.slice(-4) : null;
}

function maskMiddle(value, keepStart, keepEnd) {
  if (!value) return "";
  // For an unexpectedly short value, show only the first two characters.
  if (value.length <= keepStart + keepEnd) {
    return value.slice(0, 2) + BULLET.repeat(Math.max(value.length - 2, 0));
  }
  const hidden = BULLET.repeat(value.length - keepStart - keepEnd);
  return value.slice(0, keepStart) + hidden + value.slice(value.length - keepEnd);
}

export const maskPan = (pan) => maskMiddle(pan, 4, 1); // ZZAC•••••K
export const maskGstin = (gstin) => maskMiddle(gstin, 2, 2);
