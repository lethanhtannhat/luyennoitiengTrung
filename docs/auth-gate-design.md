# Auth Gate + User Data Linking — Design Doc

## Problem Statement

1. **Nếu chưa login tài khoản thì sẽ không được học** — tạo một trang giao diện riêng trước khi login
2. **Liên kết thông tin dữ liệu học của user giữa phần học và phần dashboard**

## Current State

- Supabase Auth đã setup (Google OAuth)
- Login page tại `/login`
- Progress stores: `useProgressStore` (local state), `usePronunciationStreak`, `useLessons`
- Dashboard hiện tại: show stats nhưng không user-specific

## Proposed Solution

### 1. Auth Gate - Landing Page

**New Route:** `/` (landing page) → `/app` (dashboard sau login)

**Landing Page Features:**
- Hero section with value prop
- Features showcase (AI chat, pronunciation practice, progress tracking)
- Testimonials/social proof
- CTA: "Bắt đầu học" → sign in with Google

**Flow:**
```
/ → (not logged in) → Landing Page
   → Click "Đăng nhập" → /login → Google OAuth
   → Callback → /app (authenticated dashboard)

/app → (not logged in) → middleware redirects → /login
```

### 2. User Data Linking

**Tables (already created):**
- `profiles` — user info (email, name, avatar)
- `user_settings` — theme, hsk_level, daily_goal
- `user_progress` — lesson_id, completed, score, last_practiced

**Linking Strategy:**
- Practice sessions → `user_progress` table
- Dashboard stats → query from DB, not local store
- Chat sessions → `chat_sessions` table (already created)

### 3. Implementation Scope

| Component | Files | Priority |
|-----------|-------|---------|
| Landing page (`/`) | `src/app/page.tsx` (moved) | P0 |
| Dashboard (`/app`) | `src/app/dashboard/page.tsx` | P0 |
| Middleware update | `src/middleware.ts` | P0 |
| Progress API (CRUD) | `src/app/api/user/progress/route.ts` | P1 |
| Settings sync | `src/stores/useProgressStore` + DB | P1 |

## What's Already Exists

- Supabase setup: `src/lib/supabase.ts`, `src/lib/supabase-server.ts`
- Auth: `src/contexts/AuthContext.tsx`, `src/app/login/page.tsx`
- User stores: `src/stores/useUserStore.ts`

## What's New

- Landing page component
- Dashboard route `/app`
- Progress CRUD API
- Data migration from local store to DB
- Middleware route protection