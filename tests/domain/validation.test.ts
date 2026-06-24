import { describe, expect, it } from "vitest";
import { assertValidScheduleInput } from "../../src/domain/validation.js";

describe("assertValidScheduleInput", () => {
  it("accepts a parseable date and IANA timezone", () => {
    expect(() => assertValidScheduleInput("2026-06-01T10:00:00", "America/New_York")).not.toThrow();
  });

  it("rejects invalid dates and timezones", () => {
    expect(() => assertValidScheduleInput("next monday", "America/New_York")).toThrow("Invalid publishAt");
    expect(() => assertValidScheduleInput("2026-06-01T10:00:00", "Mars/Olympus")).toThrow("Invalid timezone");
  });
});

