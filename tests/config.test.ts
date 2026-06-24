import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config.js";

describe("loadConfig", () => {
  it("does not block final scheduling by default", () => {
    const config = loadConfig({});

    expect(config.requireApproval).toBe(false);
  });

  it("allows explicit approval stop through environment", () => {
    const config = loadConfig({ LINKEDIN_REQUIRE_APPROVAL: "true" });

    expect(config.requireApproval).toBe(true);
  });

  it("keeps the browser visible by default and supports headless mode", () => {
    expect(loadConfig({}).browserHeadless).toBe(false);
    expect(loadConfig({ LINKEDIN_BROWSER_HEADLESS: "true" }).browserHeadless).toBe(true);
  });
});
