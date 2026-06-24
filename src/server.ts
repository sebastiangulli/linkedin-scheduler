import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createApp } from "./app.js";
import {
  publishPostInputSchema,
  schedulePostInputSchema
} from "./domain/validation.js";
import { createToolHandlers } from "./mcp/tool-handlers.js";

const app = createApp();
const handlers = createToolHandlers(app.service);

const server = new McpServer({
  name: "linkedin-scheduler-mcp",
  version: "0.1.0"
});

server.registerTool(
  "schedule_post",
  {
    title: "Schedule Post",
    description: "Schedule a LinkedIn post directly from the provided content.",
    inputSchema: schedulePostInputSchema.shape
  },
  handlers.schedulePost
);

server.registerTool(
  "publish_post",
  {
    title: "Publish Post",
    description: "Publish a LinkedIn post directly from the provided content.",
    inputSchema: publishPostInputSchema.shape
  },
  handlers.publishPost
);

const transport = new StdioServerTransport();
await server.connect(transport);

process.on("SIGINT", () => {
  process.exit(0);
});
