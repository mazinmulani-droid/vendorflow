import { describe, expect, it } from "vitest";
import {
  REQUIRED_ENV_VARS,
  findMissingEnvVars,
  isValidEncryptionKey,
} from "@/lib/env";

describe("findMissingEnvVars", () => {
  it("lists every required setting when none are present", () => {
    expect(findMissingEnvVars({})).toEqual(REQUIRED_ENV_VARS);
  });

  it("treats blank values as missing", () => {
    const env = { SUPABASE_URL: "   " };
    expect(findMissingEnvVars(env, ["SUPABASE_URL"])).toEqual(["SUPABASE_URL"]);
  });

  it("returns nothing when all settings have values", () => {
    const env = Object.fromEntries(REQUIRED_ENV_VARS.map((name) => [name, "x"]));
    expect(findMissingEnvVars(env)).toEqual([]);
  });
});

describe("isValidEncryptionKey", () => {
  it("accepts 32 bytes written as base64", () => {
    expect(isValidEncryptionKey(Buffer.alloc(32, 7).toString("base64"))).toBe(true);
  });

  it("rejects keys of the wrong length", () => {
    expect(isValidEncryptionKey(Buffer.alloc(16, 7).toString("base64"))).toBe(false);
    expect(isValidEncryptionKey(Buffer.alloc(64, 7).toString("base64"))).toBe(false);
  });

  it("rejects empty or non-base64 text", () => {
    expect(isValidEncryptionKey("")).toBe(false);
    expect(isValidEncryptionKey(undefined)).toBe(false);
    expect(isValidEncryptionKey("not a key")).toBe(false);
  });
});
