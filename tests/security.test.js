// Encryption, fingerprints and masking of sensitive values.
import { describe, expect, it } from "vitest";
import { accountFingerprint, decryptText, encryptText } from "@/lib/security/crypto";
import { lastFour, maskAccount, maskGstin, maskPan } from "@/lib/security/mask";
import { testEnv } from "./fake-repository";

const env = testEnv();
const ACCOUNT = "50020012345678";

describe("account number encryption", () => {
  it("can be reversed with the right key", () => {
    expect(decryptText(encryptText(ACCOUNT, env), env)).toBe(ACCOUNT);
  });

  it("does not contain the number, and differs every time", () => {
    const first = encryptText(ACCOUNT, env);
    expect(first).toMatch(/^v1:/);
    expect(first).not.toContain(ACCOUNT);
    expect(encryptText(ACCOUNT, env)).not.toBe(first);
  });

  it("fails with a different key", () => {
    const stored = encryptText(ACCOUNT, env);
    expect(() => decryptText(stored, testEnv(9))).toThrow();
  });

  it("detects tampering", () => {
    const parts = encryptText(ACCOUNT, env).split(":");
    const data = Buffer.from(parts[3], "base64");
    data[0] ^= 1;
    parts[3] = data.toString("base64");

    expect(() => decryptText(parts.join(":"), env)).toThrow();
  });

  it("rejects a shortened authentication tag and unknown formats", () => {
    const parts = encryptText(ACCOUNT, env).split(":");
    parts[2] = Buffer.from(parts[2], "base64").subarray(0, 4).toString("base64");

    expect(() => decryptText(parts.join(":"), env)).toThrow();
    expect(() => decryptText("plain text", env)).toThrow(/Unrecognised/);
  });

  it("refuses to run without a proper key", () => {
    expect(() => encryptText(ACCOUNT, {})).toThrow(/ENCRYPTION_KEY/);
  });
});

describe("account fingerprint", () => {
  const print = (ifsc, number = ACCOUNT, settings = env) => accountFingerprint(ifsc, number, settings);

  it("is the same for any branch of the same bank", () => {
    expect(print("HDFC0000123")).toBe(print("HDFC0009999"));
  });

  it("differs for another bank, another number or another secret", () => {
    expect(print("ICIC0000123")).not.toBe(print("HDFC0000123"));
    expect(print("HDFC0000123", "123456789")).not.toBe(print("HDFC0000123"));
    expect(print("HDFC0000123", ACCOUNT, testEnv(9))).not.toBe(print("HDFC0000123"));
  });

  it("does not contain the account number", () => {
    expect(print("HDFC0000123")).toMatch(/^[0-9a-f]{64}$/);
  });

  it("is empty when there is nothing to compare, and needs the secret", () => {
    expect(print("", ACCOUNT)).toBeNull();
    expect(print("HDFC0000123", "")).toBeNull();
    expect(() => accountFingerprint("HDFC0000123", ACCOUNT, {})).toThrow(/FINGERPRINT_SECRET/);
  });
});

describe("masking", () => {
  it("shows only the last four digits of an account", () => {
    expect(maskAccount(lastFour(ACCOUNT))).toBe("XXXXXX5678");
  });

  it("keeps no digits of a very short number", () => {
    expect(lastFour("1234567")).toBeNull();
    expect(maskAccount(null)).toBe("XXXXXX");
  });

  it("masks PAN and GSTIN", () => {
    expect(maskPan("ZZACA1234K")).toBe("ZZAC•••••K");
    expect(maskGstin("27ZZACA1234K1ZV")).toBe("27•••••••••••ZV");
    expect(maskPan("ABC")).toBe("AB•");
    expect(maskPan(null)).toBe("");
  });
});
