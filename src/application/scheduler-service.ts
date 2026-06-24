import { randomUUID } from "node:crypto";
import { assertValidScheduleInput } from "../domain/validation.js";
import type { DirectPostInput, LinkedInStatus, PostRecord, ScheduleEvidence, SchedulePostInput } from "../domain/types.js";
import type { LinkedInAutomationAdapter } from "../linkedin/adapter.js";

export class SchedulerService {
  constructor(private readonly adapter: LinkedInAutomationAdapter) {}

  async schedulePost(input: SchedulePostInput): Promise<{ post: PostRecord; evidence: ScheduleEvidence }> {
    assertValidScheduleInput(input.publishAt, input.timezone);
    const post = createPost(input, "scheduling", input.publishAt, input.timezone);
    const evidence = await this.adapter.schedulePost(post, input.publishAt, input.timezone);

    return {
      post: { ...post, linkedinStatus: evidence.status, updatedAt: new Date().toISOString() },
      evidence
    };
  }

  async publishPost(input: DirectPostInput): Promise<{ post: PostRecord; evidence: ScheduleEvidence }> {
    const post = createPost(input, "publishing");
    const evidence = await this.adapter.publishPost(post);

    return {
      post: { ...post, linkedinStatus: evidence.status, updatedAt: new Date().toISOString() },
      evidence
    };
  }
}

function createPost(
  input: DirectPostInput,
  linkedinStatus: LinkedInStatus,
  scheduledAt: string | null = null,
  timezone: string | null = null
): PostRecord {
  const now = new Date().toISOString();

  return {
    id: `direct-${randomUUID()}`,
    content: input.content,
    mediaPath: input.mediaPath ?? null,
    scheduledAt,
    timezone,
    linkedinStatus,
    createdAt: now,
    updatedAt: now
  };
}
