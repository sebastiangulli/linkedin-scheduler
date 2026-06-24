import pino from "pino";
import { SchedulerService } from "./application/scheduler-service.js";
import { loadConfig } from "./config.js";
import { PlaywrightLinkedInAdapter } from "./linkedin/playwright-adapter.js";

export function createApp() {
  const config = loadConfig();
  const logger = pino({ name: "linkedin-scheduler-mcp" }, pino.destination(2));

  const adapter = new PlaywrightLinkedInAdapter({
    profileDir: config.browserProfileDir,
    screenshotDir: config.screenshotDir,
    headless: config.browserHeadless,
    approve: async ({ action, publishAt, timezone }) => {
      if (config.requireApproval) {
        logger.warn({ action, publishAt, timezone }, "Manual approval required by LINKEDIN_REQUIRE_APPROVAL=true");
        return false;
      }

      logger.info({ action, publishAt, timezone }, "Auto-approving final LinkedIn action");
      return true;
    }
  });

  return {
    config,
    logger,
    service: new SchedulerService(adapter)
  };
}
