import { describe, expect, it } from "vitest";
import { isAllowedEmail } from "./auth";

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
