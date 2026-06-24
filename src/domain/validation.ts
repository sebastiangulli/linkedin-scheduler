import { z } from "zod";

export const schedulePostInputSchema = z.object({
  content: z.string().min(1),
  mediaPath: z.string().min(1).optional(),
  publishAt: z.string().min(1),
  timezone: z.string().min(1)
});

export const publishPostInputSchema = z.object({
  content: z.string().min(1),
  mediaPath: z.string().min(1).optional()
});

export function assertValidScheduleInput(publishAt: string, timezone: string): void {
  const timestamp = Date.parse(publishAt);

  if (Number.isNaN(timestamp)) {
    throw new Error(`Invalid publishAt value: ${publishAt}`);
  }

  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone }).format(new Date(timestamp));
  } catch {
    throw new Error(`Invalid timezone value: ${timezone}`);
  }
}
