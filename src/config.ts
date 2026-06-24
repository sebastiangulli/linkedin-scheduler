import { resolve } from "node:path";

export interface AppConfig {
  browserProfileDir: string;
  screenshotDir: string;
  requireApproval: boolean;
  browserHeadless: boolean;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  return {
    browserProfileDir: resolve(env.LINKEDIN_BROWSER_PROFILE ?? "data/chrome-profile"),
    screenshotDir: resolve(env.LINKEDIN_SCREENSHOT_DIR ?? "data/screenshots"),
    requireApproval: env.LINKEDIN_REQUIRE_APPROVAL === "true",
    browserHeadless: env.LINKEDIN_BROWSER_HEADLESS === "true"
  };
}
