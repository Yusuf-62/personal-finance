import { describe, expect, it } from "vitest";
import { isAllowedUsername } from "./auth";

describe("isAllowedUsername", () => {
  it("accepts only the configured username", () => {
    expect(isAllowedUsername("yusu62", "yusu62")).toBe(true);
    expect(isAllowedUsername("Yusu62", "yusu62")).toBe(false);
    expect(isAllowedUsername("another-user", "yusu62")).toBe(false);
  });

  it("rejects missing configuration and non-string input", () => {
    expect(isAllowedUsername("yusu62", undefined)).toBe(false);
    expect(isAllowedUsername(null, "yusu62")).toBe(false);
  });
});
