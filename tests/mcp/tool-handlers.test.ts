import { describe, expect, it } from "vitest";
import type { SchedulerService } from "../../src/application/scheduler-service.js";
import { createToolHandlers } from "../../src/mcp/tool-handlers.js";

describe("createToolHandlers", () => {
  it("returns MCP content and structured content for schedule_post", async () => {
    const service = {
      async schedulePost() {
        return {
          post: {
            id: "direct-1",
            content: "Hello",
            mediaPath: null,
            scheduledAt: "2026-06-01T10:00:00",
            timezone: "America/New_York",
            linkedinStatus: "scheduled",
            createdAt: "2026-01-01T00:00:00.000Z",
            updatedAt: "2026-01-01T00:00:00.000Z"
          },
          evidence: {
            status: "scheduled",
            screenshotPath: "data/screenshots/scheduled.png"
          }
        };
      }
    } as unknown as SchedulerService;

    const handlers = createToolHandlers(service);
    const result = await handlers.schedulePost({
      content: "Hello",
      publishAt: "2026-06-01T10:00:00",
      timezone: "America/New_York"
    });

    expect(result.content[0]?.text).toContain("scheduled");
    expect(result.structuredContent.post.linkedinStatus).toBe("scheduled");
  });

  it("returns MCP content and structured content for publish_post", async () => {
    const service = {
      async publishPost() {
        return {
          post: {
            id: "post-1",
            content: "Hello",
            mediaPath: null,
            scheduledAt: null,
            timezone: null,
            linkedinStatus: "published",
            createdAt: "2026-01-01T00:00:00.000Z",
            updatedAt: "2026-01-01T00:00:00.000Z"
          },
          evidence: {
            status: "published",
            screenshotPath: "data/screenshots/published.png"
          }
        };
      }
    } as unknown as SchedulerService;

    const handlers = createToolHandlers(service);
    const result = await handlers.publishPost({ content: "Hello" });

    expect(result.content[0]?.text).toContain("published");
    expect(result.structuredContent.post.linkedinStatus).toBe("published");
  });
});
