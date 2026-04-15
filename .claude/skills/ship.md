---
name: ship
description: Checklist đầy đủ trước khi merge code vào main: lint, type-check, code review, và chuẩn bị PR description.
---

# /ship

Quy trình chuẩn bị ship code cho chinese-chat.

## Các bước thực hiện

1. **Lint** — Chạy `npm run lint` và fix tất cả lỗi.
2. **Type check** — Chạy `npx tsc --noEmit` và fix type errors.
3. **Code review** — Spawn subagent `code-reviewer` để review các file thay đổi:
   - Chạy `git diff main...HEAD --name-only` để lấy danh sách file.
   - Gửi từng file quan trọng cho code-reviewer.
4. **Tóm tắt thay đổi** — Dựa trên `git log main...HEAD`, tạo PR description:

```
## What changed
- [bullet points]

## Why
[motivation]

## Test plan
- [ ] Tested locally
- [ ] No console errors
- [ ] Works on mobile viewport
```

5. Hỏi user xác nhận trước khi tạo PR.

## Quy tắc

- KHÔNG push nếu có lint errors.
- KHÔNG push nếu type check fails.
- Luôn tạo PR, không push thẳng vào main.
