import { describe, expect, it } from "vitest";
import {
  gstinCheckDigit,
  gstinPan,
  gstinStateCode,
  hasValidGstinCheckDigit,
  isGstinFormat,
  isValidAccountNumber,
  isValidEmail,
  isValidIfsc,
  isValidPan,
  isValidPhone,
  isValidPincode,
} from "@/lib/validation/identifiers";

const GSTIN = "27ZZACA1234K1Z" + gstinCheckDigit("27ZZACA1234K1Z");
const CHARACTERS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

describe("identifier formats", () => {
  it.each([
    [isValidPan, "ZZACA1234K", true],
    [isValidPan, "ZZACA12345", false],
    [isValidPan, "zzaca1234k", false],
    [isValidPan, "", false],
    [isValidIfsc, "HDFC0000123", true],
    [isValidIfsc, "HDFC1000123", false],
    [isValidIfsc, "HDF00000123", false],
    [isValidAccountNumber, "123456789", true],
    [isValidAccountNumber, "123456789012345678", true],
    [isValidAccountNumber, "12345678", false],
    [isValidAccountNumber, "1234567890123456789", false],
    [isValidAccountNumber, "12345ABC90", false],
    [isValidEmail, "a@vendor.example", true],
    [isValidEmail, "a@vendor", false],
    [isValidPhone, "9876543210", true],
    [isValidPhone, "1234567890", false],
    [isValidPincode, "411001", true],
    [isValidPincode, "011001", false],
  ])("%o accepts or rejects %s", (check, value, expected) => {
    expect(check(value)).toBe(expected);
  });
});

describe("GSTIN", () => {
  it("calculates a stable check digit", () => {
    // Fixed expected value, so an accidental change to the algorithm is caught.
    expect(gstinCheckDigit("27ZZACA1234K1Z")).toBe("V");
  });

  it("accepts a GSTIN with the right check digit", () => {
    expect(isGstinFormat(GSTIN)).toBe(true);
    expect(hasValidGstinCheckDigit(GSTIN)).toBe(true);
  });

  it("detects every possible single mistyped character", () => {
    for (let position = 0; position < 14; position += 1) {
      for (const character of CHARACTERS) {
        if (character === GSTIN[position]) continue;
        const typo = GSTIN.slice(0, position) + character + GSTIN.slice(position + 1);
        expect(hasValidGstinCheckDigit(typo), typo).toBe(false);
      }
    }
  });

  it("reads the state code and the PAN inside it", () => {
    expect(gstinStateCode(GSTIN)).toBe("27");
    expect(gstinPan(GSTIN)).toBe("ZZACA1234K");
  });
});
