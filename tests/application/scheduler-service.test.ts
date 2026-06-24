import { describe, expect, it } from "vitest";
import type { LinkedInAutomationAdapter } from "../../src/linkedin/adapter.js";
import { SchedulerService } from "../../src/application/scheduler-service.js";
import type { PostRecord, ScheduleEvidence } from "../../src/domain/types.js";

class FakeLinkedInAdapter implements LinkedInAutomationAdapter {
  public scheduled: Array<{ post: PostRecord; publishAt: string; timezone: string }> = [];
  public published: PostRecord[] = [];

  async schedulePost(post: PostRecord, publishAt: string, timezone: string): Promise<ScheduleEvidence> {
    this.scheduled.push({ post, publishAt, timezone });
    return {
      status: "scheduled",
      screenshotPath: "data/screenshots/post.png",
      message: "Scheduled in LinkedIn"
    };
  }

  async publishPost(post: PostRecord): Promise<ScheduleEvidence> {
    this.published.push(post);
    return {
      status: "published",
      screenshotPath: "data/screenshots/published.png",
      message: "Published in LinkedIn"
    };
  }

  async verifyPost(): Promise<ScheduleEvidence> {
    return { status: "scheduled", screenshotPath: "data/screenshots/verify.png" };
  }

  async cancelPost(): Promise<ScheduleEvidence> {
    return { status: "canceled", screenshotPath: "data/screenshots/cancel.png" };
  }
}

describe("SchedulerService", () => {
  it("schedules a post directly through the adapter", async () => {
    const { service, adapter } = createServiceWithAdapter();

    const result = await service.schedulePost({
      content: "Hello LinkedIn.",
      mediaPath: "asset.png",
      publishAt: "2026-06-01T10:00:00",
      timezone: "America/New_York"
    });

    expect(adapter.scheduled).toHaveLength(1);
    expect(adapter.scheduled[0]?.post.content).toBe("Hello LinkedIn.");
    expect(adapter.scheduled[0]?.post.mediaPath).toBe("asset.png");
    expect(result.post.linkedinStatus).toBe("scheduled");
    expect(result.evidence.screenshotPath).toBe("data/screenshots/post.png");
  });

  it("rejects invalid schedule input before opening LinkedIn", async () => {
    const { service, adapter } = createServiceWithAdapter();

    await expect(
      service.schedulePost({
        content: "Hello LinkedIn.",
        publishAt: "invalid-date",
        timezone: "America/New_York"
      })
    ).rejects.toThrow("Invalid publishAt value");

    expect(adapter.scheduled).toHaveLength(0);
  });

  it("propagates scheduling failures without persisting state", async () => {
    const service = createService({
      async schedulePost() {
        throw new Error("2FA challenge detected");
      },
      async publishPost() {
        return { status: "needs_manual" };
      }
    });

    await expect(
      service.schedulePost({
        content: "Hello LinkedIn.",
        publishAt: "2026-06-01T10:00:00",
        timezone: "America/New_York"
      })
    ).rejects.toThrow("2FA challenge detected");
  });

  it("publishes a post directly through the adapter", async () => {
    const { service, adapter } = createServiceWithAdapter();

    const result = await service.publishPost({ content: "Hello LinkedIn." });

    expect(adapter.published).toHaveLength(1);
    expect(adapter.published[0]?.content).toBe("Hello LinkedIn.");
    expect(result.post.linkedinStatus).toBe("published");
    expect(result.evidence.screenshotPath).toBe("data/screenshots/published.png");
  });

  function createService(adapter: LinkedInAutomationAdapter = new FakeLinkedInAdapter()): SchedulerService {
    return new SchedulerService(adapter);
  }

  function createServiceWithAdapter(): { service: SchedulerService; adapter: FakeLinkedInAdapter } {
    const adapter = new FakeLinkedInAdapter();
    return { service: createService(adapter), adapter };
  }
});
