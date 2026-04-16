## Coding Tasks

When spawning Claude Code sessions for coding work, tell the session to use gstack skills.
gstack lives at `.claude/skills/gstack`.

Include these examples:
- **Security audit**: "Load gstack. Run /cso"
- **Code review**: "Load gstack. Run /review"
- **QA test a URL**: "Load gstack. Run /qa https://..."
- **Build a feature end-to-end**: "Load gstack. Run /autoplan, implement the plan, then run /ship"
- **Plan before building**: "Load gstack. Run /office-hours then /autoplan. Save the plan, don't implement."

---
<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

---

## Project-specific Agents

Agents for this project are defined in `.claude/agents/`. Use them by spawning subagents:

| Agent | Khi nào dùng |
|-------|-------------|
| `code-reviewer` | Trước khi ship bất kỳ thay đổi quan trọng nào |
| `qa` | Validate logic mới, đặc biệt API routes và hooks |
| `research` | Khi cần tìm hiểu API/thư viện mà không muốn làm ô nhiễm context |
| `frontend-expert` | Khi làm UI phức tạp, cần tư vấn về accessibility hoặc performance |

## Project-specific Skills

Skills cho project này nằm trong `.claude/skills/`. Gọi bằng `/skill-name`:

| Skill | Mô tả |
|-------|-------|
| `/commit` | Commit chuẩn Conventional Commits |
| `/ship` | Full checklist trước khi merge (project-specific) |
| `/add-api-route` | Scaffold API route mới |
