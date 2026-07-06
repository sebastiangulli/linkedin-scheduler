import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium, type BrowserContext, type Locator, type Page } from "playwright";
import type { PostRecord, ScheduleEvidence } from "../domain/types.js";
import type { LinkedInAutomationAdapter } from "./adapter.js";
import { linkedInLabels } from "./labels.js";
import {
  formatLinkedInScheduleDate,
  formatLinkedInScheduleTime,
  resolveLinkedInDateLocale
} from "./schedule-format.js";

const FAST_TIMEOUT_MS = 1_500;
const DEFAULT_TIMEOUT_MS = 15_000;
const SLOW_TIMEOUT_MS = 45_000;

export interface PlaywrightLinkedInAdapterOptions {
  profileDir: string;
  screenshotDir: string;
  headless?: boolean;
  approve?: (summary: {
    action: "schedule" | "publish";
    post: PostRecord;
    page: Page;
    publishAt?: string;
    timezone?: string;
  }) => Promise<boolean>;
}

export class PlaywrightLinkedInAdapter implements LinkedInAutomationAdapter {
  constructor(private readonly options: PlaywrightLinkedInAdapterOptions) {}

  async schedulePost(post: PostRecord, publishAt: string, timezone: string): Promise<ScheduleEvidence> {
    return this.withPage(async (page) => {
      await page.goto("https://www.linkedin.com/feed/", { waitUntil: "domcontentloaded", timeout: SLOW_TIMEOUT_MS });
      await this.ensureAuthenticated(page);
      await page.keyboard.press("Escape").catch(() => undefined);
      await this.openComposer(page);
      const composerDialog = page.getByRole("dialog").last();
      await composerDialog.waitFor({ state: "visible", timeout: SLOW_TIMEOUT_MS });

      await this.openScheduleControls(composerDialog);
      await this.fillScheduleModal(page, publishAt, timezone);
      await this.confirmScheduleDetails(page);

      const scheduledComposerDialog = page.getByRole("dialog").last();
      await scheduledComposerDialog.waitFor({ state: "visible", timeout: SLOW_TIMEOUT_MS });
      await this.fillComposer(scheduledComposerDialog, post.content);
      await this.attachMedia(page, scheduledComposerDialog, post.mediaPath);

      const beforePath = await this.screenshot(page, `${post.id}-before-confirm`);
      const approved = this.options.approve
        ? await this.options.approve({ action: "schedule", post, publishAt, timezone, page })
        : false;

      if (!approved) {
        return {
          status: "needs_manual",
          screenshotPath: beforePath,
          message: "Human approval was not granted before final scheduling"
        };
      }

      await this.confirmFinalScheduling(page);
      const afterPath = await this.screenshot(page, `${post.id}-scheduled`);

      return {
        status: "scheduled",
        screenshotPath: afterPath,
        message: "Scheduled in LinkedIn UI"
      };
    });
  }

  async publishPost(post: PostRecord): Promise<ScheduleEvidence> {
    return this.withPage(async (page) => {
      await page.goto("https://www.linkedin.com/feed/", { waitUntil: "domcontentloaded", timeout: SLOW_TIMEOUT_MS });
      await this.ensureAuthenticated(page);
      await page.keyboard.press("Escape").catch(() => undefined);
      await this.openComposer(page);

      const composerDialog = page.getByRole("dialog").last();
      await composerDialog.waitFor({ state: "visible", timeout: SLOW_TIMEOUT_MS });
      await this.fillComposer(composerDialog, post.content);
      await this.attachMedia(page, composerDialog, post.mediaPath);

      const beforePath = await this.screenshot(page, `${post.id}-before-publish`);
      const approved = this.options.approve
        ? await this.options.approve({ action: "publish", post, page })
        : false;

      if (!approved) {
        return {
          status: "needs_manual",
          screenshotPath: beforePath,
          message: "Human approval was not granted before final publishing"
        };
      }

      await this.confirmFinalPublish(page);
      const afterPath = await this.screenshot(page, `${post.id}-published`);

      return {
        status: "published",
        screenshotPath: afterPath,
        message: "Published in LinkedIn UI"
      };
    });
  }

  private async withPage<T>(fn: (page: Page, context: BrowserContext) => Promise<T>): Promise<T> {
    mkdirSync(this.options.profileDir, { recursive: true });
    mkdirSync(this.options.screenshotDir, { recursive: true });

    const context = await chromium.launchPersistentContext(this.options.profileDir, {
      headless: this.options.headless ?? false,
      viewport: { width: 1440, height: 1000 }
    });

    try {
      const page = context.pages()[0] ?? (await context.newPage());
      page.setDefaultTimeout(DEFAULT_TIMEOUT_MS);
      return await fn(page, context);
    } finally {
      await context.close();
    }
  }

  private async ensureAuthenticated(page: Page): Promise<void> {
    if (/\/login|checkpoint|challenge/.test(page.url())) {
      throw new Error("LinkedIn session requires manual authentication");
    }
  }

  private async openComposer(page: Page): Promise<void> {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      await page.keyboard.press("Escape").catch(() => undefined);
      await page.locator("main").waitFor({ state: "visible", timeout: SLOW_TIMEOUT_MS });

      if (await this.tryOpenComposer(page)) {
        await page.getByRole("dialog").last().locator("[contenteditable='true']").first().waitFor({
          state: "visible",
          timeout: SLOW_TIMEOUT_MS
        });
        return;
      }

      await page.reload({ waitUntil: "domcontentloaded", timeout: SLOW_TIMEOUT_MS }).catch(() => undefined);
      await this.ensureAuthenticated(page);
    }

    throw new Error("Could not open LinkedIn post composer");
  }

  private async tryOpenComposer(page: Page): Promise<boolean> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const triggers = [
        page
          .locator(
            [
              ".share-box-feed-entry__trigger",
              "button.share-box-feed-entry__trigger",
              "[data-control-name='share.sharebox_focus']"
            ].join(", ")
          )
          .first(),
        page.locator("button, [role='button']").filter({ hasText: linkedInLabels.openComposer }).first(),
        page.getByRole("button", { name: linkedInLabels.openComposer }).first()
      ];

      const trigger = await this.firstVisible(triggers, SLOW_TIMEOUT_MS);
      if (!trigger) {
        return false;
      }

      try {
        await trigger.scrollIntoViewIfNeeded({ timeout: FAST_TIMEOUT_MS }).catch(() => undefined);
        await trigger.click({ timeout: DEFAULT_TIMEOUT_MS });
        return true;
      } catch {
        // LinkedIn can re-render the feed share box between visibility and click.
      }
    }

    return false;
  }

  private async firstVisible(locators: Locator[], timeout: number): Promise<Locator | null> {
    const visible = locators.map(async (locator) => {
      await locator.waitFor({ state: "visible", timeout });
      return locator;
    });

    return Promise.any(visible).catch(() => null);
  }

  private async attachMedia(page: Page, dialog: Locator, mediaPath: string | null): Promise<void> {
    if (!mediaPath) {
      return;
    }

    const fileChooserPromise = page.waitForEvent("filechooser");
    await dialog.getByRole("button", { name: linkedInLabels.mediaButton }).click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(mediaPath);
  }

  private async fillComposer(dialog: Locator, content: string): Promise<void> {
    const editor = dialog.locator("[contenteditable='true']").first();
    await editor.waitFor({ state: "visible", timeout: SLOW_TIMEOUT_MS });
    await editor.fill(content);

    const actualText = (await editor.innerText()).trim();
    if (!actualText.includes(content.trim().slice(0, 24))) {
      throw new Error("LinkedIn composer did not receive the post content");
    }
  }

  private async openScheduleControls(dialog: Locator): Promise<void> {
    await this.clickFirstVisible([
      dialog.getByRole("button", { name: linkedInLabels.scheduleButton }).first(),
      dialog.locator("button[aria-label*='Schedule' i], button[aria-label*='Programar' i]").first()
    ]);
  }

  private async fillScheduleModal(page: Page, publishAt: string, timezone: string): Promise<void> {
    const dialog = page.getByRole("dialog").last();
    await dialog.waitFor({ state: "visible", timeout: SLOW_TIMEOUT_MS });
    const modalText = await dialog.innerText().catch(() => "");
    const locale = resolveLinkedInDateLocale({
      modalText,
      documentLanguage: await page.evaluate(() => document.documentElement.lang).catch(() => ""),
      navigatorLanguage: await page.evaluate(() => navigator.language).catch(() => "en-US")
    });
    const dateText = formatLinkedInScheduleDate(publishAt, timezone, locale);
    const timeText = formatLinkedInScheduleTime(publishAt, timezone, locale);

    await this.fillFirstVisibleInput(
      [
        dialog.locator("input[aria-label*='Date' i], input[aria-label*='Fecha' i]").first(),
        dialog.locator("input[placeholder*='Date' i], input[placeholder*='Fecha' i]").first(),
        dialog.locator("input[name*='date' i], input[id*='date' i], input[name*='fecha' i], input[id*='fecha' i]").first(),
        dialog.locator("input").nth(0)
      ],
      dateText,
      "date"
    );
    const timeInput = await this.fillFirstVisibleInput(
      [
        dialog.locator("input[aria-label*='Time' i], input[aria-label*='Hora' i]").first(),
        dialog.locator("input[placeholder*='Time' i], input[placeholder*='Hora' i]").first(),
        dialog.locator("input[name*='time' i], input[id*='time' i], input[name*='hora' i], input[id*='hora' i]").first(),
        dialog.locator("input").nth(1)
      ],
      timeText,
      "time"
    );
    await this.commitTimeSelection(timeInput);
  }

  private async confirmScheduleDetails(page: Page): Promise<void> {
    const button = page.getByRole("button", { name: linkedInLabels.nextSchedule }).last();
    await button.waitFor({ state: "visible", timeout: SLOW_TIMEOUT_MS });
    await button.click({ timeout: SLOW_TIMEOUT_MS, force: true });
    await page.getByRole("dialog").last().locator("[contenteditable='true']").first().waitFor({
      state: "visible",
      timeout: SLOW_TIMEOUT_MS
    });
  }

  private async confirmFinalScheduling(page: Page): Promise<void> {
    const dialog = page.getByRole("dialog").last();
    await dialog.waitFor({ state: "visible", timeout: SLOW_TIMEOUT_MS });
    const button = dialog.getByRole("button", { name: linkedInLabels.finalSchedule }).last();
    await button.waitFor({ state: "visible", timeout: SLOW_TIMEOUT_MS });
    await button.waitFor({ state: "attached", timeout: SLOW_TIMEOUT_MS });
    await button.click({ timeout: SLOW_TIMEOUT_MS });
  }

  private async confirmFinalPublish(page: Page): Promise<void> {
    const dialog = page.getByRole("dialog").last();
    await dialog.waitFor({ state: "visible", timeout: SLOW_TIMEOUT_MS });
    const button = dialog.getByRole("button", { name: linkedInLabels.finalPublish }).last();
    await button.waitFor({ state: "visible", timeout: SLOW_TIMEOUT_MS });
    await button.waitFor({ state: "attached", timeout: SLOW_TIMEOUT_MS });
    await button.click({ timeout: SLOW_TIMEOUT_MS });
  }

  private async clickFirstVisible(locators: Locator[]): Promise<void> {
    for (const locator of locators) {
      try {
        await locator.waitFor({ state: "visible", timeout: FAST_TIMEOUT_MS });
        await locator.click({ timeout: FAST_TIMEOUT_MS });
        return;
      } catch {
        // Try the next selector variant. LinkedIn labels vary by locale and account.
      }
    }

    throw new Error("Could not find LinkedIn scheduling control");
  }

  private async fillFirstVisibleInput(locators: Locator[], value: string, fieldName: string): Promise<Locator> {
    for (const locator of locators) {
      try {
        await locator.waitFor({ state: "visible", timeout: FAST_TIMEOUT_MS });
        await locator.fill(value, { timeout: FAST_TIMEOUT_MS });
        return locator;
      } catch {
        // Try the next input selector. LinkedIn reuses Spanish labels on buttons and inputs.
      }
    }

    throw new Error(`Could not find LinkedIn ${fieldName} input`);
  }

  private async commitTimeSelection(timeInput: Locator): Promise<void> {
    await timeInput.press("Enter").catch(() => undefined);
    await timeInput.press("Tab").catch(() => undefined);
  }

  private async screenshot(page: Page, name: string): Promise<string> {
    const path = join(this.options.screenshotDir, `${name}-${Date.now()}.png`);
    await page.screenshot({ path, fullPage: true });
    return path;
  }
}
