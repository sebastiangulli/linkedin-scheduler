import { chromium } from "playwright";
import { loadConfig } from "./config.js";

const config = loadConfig();
const context = await chromium.launchPersistentContext(config.browserProfileDir, {
  headless: false,
  viewport: { width: 1440, height: 1000 }
});

const page = context.pages()[0] ?? (await context.newPage());
await page.goto("https://www.linkedin.com/feed/", { waitUntil: "domcontentloaded" });
console.log("Log in to LinkedIn in the opened browser, then close the browser window to finish bootstrap.");
await page.waitForEvent("close", { timeout: 0 });
await context.close();

