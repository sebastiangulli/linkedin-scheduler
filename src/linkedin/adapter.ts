import type { PostRecord, ScheduleEvidence } from "../domain/types.js";

export interface LinkedInAutomationAdapter {
  schedulePost(post: PostRecord, publishAt: string, timezone: string): Promise<ScheduleEvidence>;
  publishPost(post: PostRecord): Promise<ScheduleEvidence>;
}
