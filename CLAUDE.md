# chinese-chat

Ứng dụng học tiếng Trung qua chat AI. Next.js App Router + TypeScript + Claude API.

## gstack configuration
Use the `/browse` skill from gstack for all web browsing.
Never use `mcp__claude-in-chrome__*` tools.

## Available Skills
- `/office-hours`, `/plan-ceo-review`, `/plan-eng-review`, `/plan-design-review`, `/design-consultation`, `/design-shotgun`, `/design-html`, `/review`, `/ship`, `/land-and-deploy`, `/canary`, `/benchmark`, `/browse`, `/connect-chrome`, `/qa`, `/qa-only`, `/design-review`, `/setup-browser-cookies`, `/setup-deploy`, `/retro`, `/investigate`, `/document-release`, `/codex`, `/cso`, `/autoplan`, `/plan-devex-review`, `/devex-review`, `/careful`, `/freeze`, `/guard`, `/unfreeze`

---

## Tech Stack
- **Frontend**: Next.js, TypeScript, TailwindCSS
- **State**: Zustand (`src/stores/useChatStore.ts`)
- **AI**: Anthropic Claude API (`src/lib/ai/`)
- **Features**: Chat hội thoại, phát âm (TTS/STT), dịch thuật, phân tích từ vựng

## Cấu trúc src/
```
app/
  api/chat/          ← Chat với Claude
  api/pronunciation/ ← Đánh giá phát âm
  api/translate/     ← Dịch thuật
  api/tts/           ← Text-to-speech
  api/analyze/       ← Phân tích từ vựng
components/
  chat/              ← ChatWindow, MessageBubble, MessageInput, PronunciationPractice
  analysis/          ← Phân tích từ/câu
  layout/            ← Layout chính
  sidebar/           ← Sidebar navigation
  ui/                ← DashboardComponents, RightSidebarComponents
hooks/               ← useAudioRecorder, useSpeechRecognition, useTextToSpeech
lib/ai/              ← prompts.ts, provider.ts, responseParser.ts
services/            ← ai.service.ts
```

## Nguyên tắc
1. Làm đúng yêu cầu, không tự ý mở rộng scope.
2. Hỏi lại khi yêu cầu mơ hồ.
3. Đọc `.claude/rules/` trước khi code.
4. Dùng gstack skills cho các quy trình chuyên sâu — gstack nằm ở `.claude/external/gstack`.

## Rules
@.claude/rules/coding-standards.md
@.claude/rules/nextjs-patterns.md

## Project-specific Skills
- `/commit` — Commit chuẩn Conventional Commits
- `/ship` — Checklist đầy đủ trước khi merge (project-specific, override gstack /ship nếu cần)
- `/add-api-route` — Scaffold API route mới

## Project-specific Agents
- `code-reviewer` — Review code trước khi ship
- `qa` — Chạy test và validate
- `research` — Nghiên cứu sâu, không làm ô nhiễm context
- `frontend-expert` — Chuyên gia UI/UX React/Next.js
