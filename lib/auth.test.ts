import { describe, expect, it } from "vitest";
import { isAllowedEmail, parseLoginCredentials } from "./auth";

describe("isAllowedEmail", () => {
  it("accepts only the configured email, case-insensitively", () => {
    expect(isAllowedEmail("user@example.com", "user@example.com")).toBe(true);
    expect(isAllowedEmail(" USER@example.com ", "user@example.com")).toBe(true);
    expect(isAllowedEmail("other@example.com", "user@example.com")).toBe(false);
  });

  it("rejects missing configuration and non-string input", () => {
    expect(isAllowedEmail("user@example.com", undefined)).toBe(false);
    expect(isAllowedEmail(null, "user@example.com")).toBe(false);
  });
});

describe("parseLoginCredentials", () => {
  it("normalizes the email but preserves the password exactly", () => {
    expect(parseLoginCredentials({
      email: " user@example.com ",
      password: "  exact password  ",
    })).toEqual({
      email: "user@example.com",
      password: "  exact password  ",
    });
  });

  it("rejects missing, malformed, and oversized credentials", () => {
    expect(parseLoginCredentials(null)).toBeNull();
    expect(parseLoginCredentials({ email: "user@example.com" })).toBeNull();
    expect(parseLoginCredentials({ email: "user@example.com", password: "" })).toBeNull();
    expect(parseLoginCredentials({ email: "x".repeat(321), password: "secret" })).toBeNull();
    expect(parseLoginCredentials({ email: "user@example.com", password: "x".repeat(1025) })).toBeNull();
  });
});
