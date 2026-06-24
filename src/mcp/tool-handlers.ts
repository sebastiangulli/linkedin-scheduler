import type { SchedulerService } from "../application/scheduler-service.js";
import {
  publishPostInputSchema,
  schedulePostInputSchema
} from "../domain/validation.js";

export interface McpToolResult<T> {
  [key: string]: unknown;
  content: Array<{ type: "text"; text: string }>;
  structuredContent: T;
}

export function createToolHandlers(service: SchedulerService) {
  return {
    async schedulePost(input: unknown) {
      const parsed = schedulePostInputSchema.parse(input);
      const result = await service.schedulePost(parsed);
      return toolResult(`Post ${result.post.id} is ${result.post.linkedinStatus}.`, result);
    },

    async publishPost(input: unknown) {
      const parsed = publishPostInputSchema.parse(input);
      const result = await service.publishPost(parsed);
      return toolResult(`Post ${result.post.id} is ${result.post.linkedinStatus}.`, result);
    }
  };
}

function toolResult<T>(text: string, structuredContent: T): McpToolResult<T> {
  return {
    content: [{ type: "text", text }],
    structuredContent
  };
}
