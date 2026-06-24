export type LinkedInStatus =
  | "scheduling"
  | "scheduled"
  | "publishing"
  | "published"
  | "needs_manual"
  | "failed"
  | "canceled";

export interface DirectPostInput {
  content: string;
  mediaPath?: string;
}

export interface PostRecord {
  id: string;
  content: string;
  mediaPath: string | null;
  scheduledAt: string | null;
  timezone: string | null;
  linkedinStatus: LinkedInStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SchedulePostInput extends DirectPostInput {
  publishAt: string;
  timezone: string;
}

export interface ScheduleEvidence {
  status: LinkedInStatus;
  screenshotPath?: string;
  message?: string;
}
