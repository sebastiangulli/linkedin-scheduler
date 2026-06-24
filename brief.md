# LinkedIn Scheduler MCP — Technical Brief

## Objective

Build an internal-only MCP server that schedules posts directly inside LinkedIn using browser automation.

The system does **not** maintain its own delayed publishing queue after scheduling.  
Once a post is scheduled successfully, LinkedIn becomes responsible for publication.

---

# Scope

## Core capabilities

- Import posts from Markdown/CSV/Notion
- Parse publication sequence
- Open authenticated LinkedIn session
- Create post
- Upload media
- Schedule post natively in LinkedIn UI
- Save evidence (screenshots/logs)
- Verify scheduled state

---

# Architecture

```txt
Claude / ChatGPT
        ↓ MCP
linkedin-scheduler-mcp
        ├── content parser
        ├── scheduler engine
        ├── LinkedIn automation adapter
        ├── approval gate
        ├── SQLite state store
        └── logs/screenshots
                ↓
Playwright
                ↓
Chrome persistent session
                ↓
LinkedIn Web UI
```

---

# Tech Stack

| Layer | Stack |
|---|---|
| Runtime | Node.js |
| Language | TypeScript |
| Browser Automation | Playwright |
| MCP | Official MCP TypeScript SDK |
| Database | SQLite |
| ORM | Drizzle ORM |
| Logging | pino |
| Validation | zod |
| Queue | Optional BullMQ |
| Packaging | Docker optional |
| Config | YAML / JSON |

---

# Scheduling Model

## Correct flow

```txt
MCP
 → Opens LinkedIn
 → Creates scheduled post in LinkedIn UI
 → LinkedIn stores schedule internally
 → LinkedIn publishes later
```

## Incorrect flow

```txt
Backend stores future post
 → Cron job later opens browser
 → Publishes at runtime
```

The second model is intentionally avoided.

---

# Browser Strategy

## Required

- Headed browser mode
- Persistent Chrome profile
- Manual authentication bootstrap
- Human approval before final scheduling

## Forbidden

- Stealth plugins
- CAPTCHA bypass
- Headless publishing
- Credential storage
- Multi-account automation

---

# MCP Tools

## import_posts

```ts
import_posts({
  source: "markdown" | "csv" | "notion",
  content: string
})
```

Parses content into normalized scheduled posts.

---

## list_posts

```ts
list_posts()
```

Returns parsed posts and scheduling state.

---

## schedule_post

```ts
schedule_post({
  postId: string,
  publishAt: string,
  timezone: string
})
```

Runs browser automation and schedules post inside LinkedIn.

---

## verify_post

```ts
verify_post({
  postId: string
})
```

Checks whether post exists in LinkedIn scheduled posts UI.

---

## cancel_post

```ts
cancel_post({
  postId: string
})
```

Removes scheduled post from LinkedIn UI.

---

# Database Schema

## posts

```sql
id
content
media_path
scheduled_at
linkedin_status
created_at
updated_at
```

## executions

```sql
id
post_id
started_at
finished_at
status
screenshot_path
error_message
```

---

# Playwright Flow

## Scheduling sequence

1. Launch persistent browser context
2. Navigate to LinkedIn feed
3. Open post composer
4. Paste content
5. Upload media
6. Open scheduling modal
7. Select date/time
8. Confirm scheduling
9. Save screenshot
10. Persist execution result

---

# Selectors Strategy

Avoid brittle CSS selectors.

Prefer:

- aria-label
- role selectors
- visible text
- stable modal structure

Example:

```ts
page.getByRole("button", { name: /schedule/i })
```

---

# Error Handling

## Recoverable

- Temporary modal failure
- Upload timeout
- Slow rendering

## Non-recoverable

- CAPTCHA
- Session expired
- 2FA challenge
- UI structure change

Non-recoverable errors trigger:

```txt
status = needs_manual
```

---

# Logging

Each execution stores:

- Timestamp
- Browser action log
- Screenshot before confirmation
- Screenshot after scheduling
- Error trace

---

# Media Handling

## Supported

- JPG
- PNG
- WEBP

## Constraints

- Validate aspect ratio before upload
- Validate LinkedIn size limits
- Compress automatically if needed

---

# Human Approval Layer

Before final confirmation:

- Show preview
- Show scheduled datetime
- Wait for approval action

This reduces accidental posting risk.

---

# Local Development

## Install

```bash
pnpm install
```

## Run MCP

```bash
pnpm dev
```

## Run browser bootstrap

```bash
pnpm auth
```

---

# Testing

## Unit tests

- Parser
- Date mapping
- State transitions

## Integration tests

- Playwright mocks
- Selector stability

## E2E tests

- Real LinkedIn account
- Real scheduling flow
- Screenshot verification

---

# Deployment Model

## Recommended

Local machine only.

## Not recommended

- Cloud browser farm
- Shared SaaS
- Multi-tenant architecture

---

# Security

## Required

- Local encrypted storage
- No password persistence
- Session isolation
- Manual login bootstrap

## Optional

- OS keychain integration
- Encrypted SQLite

---

# Risks

| Risk | Severity | Mitigation |
|---|---|---|
| LinkedIn UI changes | High | Robust selectors |
| CAPTCHA | Medium | Manual fallback |
| Account restriction | Medium | Human-paced automation |
| Session expiration | Medium | Persistent profile |
| Upload instability | Low | Retry logic |

---

# MVP Definition

## MVP success criteria

- Import Markdown posts
- Schedule posts natively in LinkedIn
- Save screenshots
- Recover gracefully from failures
- Verify scheduled state

---

# Recommended Repository Structure

```txt
/apps
  /mcp-server
  /playwright-runner

/packages
  /linkedin-adapter
  /scheduler-core
  /shared-types

/data
/logs
/screenshots
```

---

# Final Recommendation

This should remain an internal operational tool.

Do not productize it.

The operational burden caused by LinkedIn UI instability is acceptable internally, but poor for a commercial SaaS.
