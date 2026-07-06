import { describe, expect, it, vi } from "vitest";
import { PlaywrightLinkedInAdapter } from "../../src/linkedin/playwright-adapter.js";

describe("PlaywrightLinkedInAdapter", () => {
  it("waits patiently for a late-loading composer trigger without cycling through short selector waits", async () => {
    const page = createLateComposerPage();
    const adapter = new PlaywrightLinkedInAdapter({
      profileDir: "data/chrome-profile",
      screenshotDir: "data/screenshots"
    });

    await (adapter as unknown as { openComposer(page: unknown): Promise<void> }).openComposer(page);

    expect(page.reload).not.toHaveBeenCalled();
    expect(page.composerTrigger.click).toHaveBeenCalledTimes(1);
  });

  it("clicks a visible text composer trigger without waiting for an absent css trigger first", async () => {
    const page = createLateComposerPage({
      cssTriggerVisibleAfterMs: 60_000,
      textTriggerVisibleAfterMs: 0
    });
    const adapter = new PlaywrightLinkedInAdapter({
      profileDir: "data/chrome-profile",
      screenshotDir: "data/screenshots"
    });

    const opening = (adapter as unknown as { openComposer(page: unknown): Promise<void> }).openComposer(page);
    const result = await Promise.race([
      opening.then(() => "opened"),
      new Promise((resolve) => setTimeout(() => resolve("pending"), 10))
    ]);

    expect(result).toBe("opened");
    expect(page.textTrigger.click).toHaveBeenCalledTimes(1);
    expect(page.composerTrigger.click).not.toHaveBeenCalled();
  });

  it("retries opening the composer when LinkedIn replaces the trigger before click", async () => {
    const page = createLateComposerPage({
      cssTriggerClickFailures: 1,
      textTriggerVisibleAfterMs: 60_000
    });
    const adapter = new PlaywrightLinkedInAdapter({
      profileDir: "data/chrome-profile",
      screenshotDir: "data/screenshots"
    });

    await (adapter as unknown as { openComposer(page: unknown): Promise<void> }).openComposer(page);

    expect(page.reload).not.toHaveBeenCalled();
    expect(page.composerTrigger.click).toHaveBeenCalledTimes(2);
  });

  it("clicks the final schedule button inside the composer dialog", async () => {
    const finalScheduleButton = createLocator();
    const page = {
      getByRole: vi.fn((role: string, options?: { name?: RegExp }) => {
        if (role === "dialog") {
          return {
            last: vi.fn(() => ({
              waitFor: vi.fn(async () => undefined),
              getByRole: vi.fn(() => ({
                last: vi.fn(() => finalScheduleButton)
              }))
            }))
          };
        }

        throw new Error(`Unexpected role lookup: ${role} ${String(options?.name)}`);
      })
    };
    const adapter = new PlaywrightLinkedInAdapter({
      profileDir: "data/chrome-profile",
      screenshotDir: "data/screenshots"
    });

    await (adapter as unknown as { confirmFinalScheduling(page: unknown): Promise<void> }).confirmFinalScheduling(page);

    expect(finalScheduleButton.waitFor).toHaveBeenCalled();
    expect(finalScheduleButton.click).toHaveBeenCalledWith({ timeout: 45_000 });
  });
});

function createLateComposerPage(
  options: { cssTriggerVisibleAfterMs?: number; cssTriggerClickFailures?: number; textTriggerVisibleAfterMs?: number } = {}
) {
  const editor = createLocator();
  const dialog = {
    locator: vi.fn(() => ({
      first: vi.fn(() => editor)
    }))
  };
  const composerTrigger = createLocator({
    visibleAfterMs: options.cssTriggerVisibleAfterMs ?? 5_000,
    clickFailures: options.cssTriggerClickFailures
  });
  const textTrigger = createLocator({ visibleAfterMs: options.textTriggerVisibleAfterMs });
  const genericLocator = createLocator();
  const mainLocator = createLocator();

  return {
    composerTrigger,
    textTrigger,
    keyboard: {
      press: vi.fn(async () => undefined)
    },
    reload: vi.fn(async () => undefined),
    getByRole: vi.fn((role: string) => {
      if (role === "dialog") {
        return {
          last: vi.fn(() => dialog)
        };
      }

      return textTrigger;
    }),
    locator: vi.fn((selector: string) => {
      if (selector === "main") {
        return mainLocator;
      }

      if (selector.includes("share-box-feed-entry__trigger")) {
        return composerTrigger;
      }

      if (selector === "button, [role='button']") {
        return textTrigger;
      }

      return genericLocator;
    }),
    url: vi.fn(() => "https://www.linkedin.com/feed/")
  };
}

function createLocator(options: { visibleAfterMs?: number; clickFailures?: number } = {}) {
  let clickCount = 0;

  return {
    first: vi.fn(function (this: unknown) {
      return this;
    }),
    filter: vi.fn(function (this: unknown) {
      return this;
    }),
    waitFor: vi.fn(async (waitOptions?: { timeout?: number }) => {
      if (options.visibleAfterMs && (waitOptions?.timeout ?? 0) < options.visibleAfterMs) {
        return new Promise(() => undefined);
      }
    }),
    scrollIntoViewIfNeeded: vi.fn(async () => undefined),
    click: vi.fn(async () => {
      clickCount += 1;
      if (options.clickFailures && clickCount <= options.clickFailures) {
        throw new Error("Element is not attached to the DOM");
      }
    })
  };
}
