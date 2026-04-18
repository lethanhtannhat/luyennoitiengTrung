# Plan: Streak Calendar Upgrade (Duolingo-Style)

**Date:** 2026-04-17
**Branch:** master
**Status:** DRAFT
**Owner:** lethanhtannhat@gmail.com

## Problem Statement

Streak hiện tại (`src/components/ui/StreakCalendar.tsx`) chỉ hiển thị 7 ngày trong tuần hiện tại với highlight đơn giản. Trải nghiệm thiếu động lực, không cho thấy lịch sử dài hạn, không có milestone, không có Freeze/Repair như Duolingo — nên user khó cảm nhận được thành tựu khi streak dài.

## Current State

- Component: `src/components/ui/StreakCalendar.tsx` (83 dòng)
- Store: `src/stores/useProgressStore.ts` lưu `streak: number`, `lastPracticeDate: string`, `weeklyActivity: boolean[]` (độ dài 7).
- Cập nhật streak: `addPracticeTime()` kiểm tra hôm qua → +1, gap → reset về 1.
- Không lưu lịch sử nhiều ngày, không có khái niệm freeze/repair, không có milestone.

## Mục tiêu (Goals)

1. Lịch dạng tháng (month grid) giống Duolingo: hiển thị cả tháng, đánh dấu ngày học, gap, freeze.
2. Điều hướng tháng trước/tháng sau (tối thiểu 6 tháng gần nhất).
3. Hiển thị **best streak** (kỷ lục dài nhất) + streak hiện tại.
4. Milestone/achievement (7, 14, 30, 50, 100, 365 ngày) với icon phần thưởng.
5. **Streak Freeze**: nếu miss 1 ngày mà có freeze, không reset streak (tối đa 2 freeze).
6. Animation khi user hoàn thành ngày mới (flame pulse, confetti milestone).
7. Tooltip khi hover ngày: date + số phút/câu đã học.

## Non-goals

- Không làm social/leaderboard trong phiên này.
- Không build store freeze purchasing (gems/coins) — chỉ auto-grant 2 freeze/tháng.
- Không sync lịch sử cũ lên Supabase ở phiên này (chỉ giữ localStorage; để task sau).

## Alternatives Considered

| Alternative | Effort | Expected Impact | Why Rejected |
|-------------|--------|-----------------|--------------|
| **Enhance 7-day view** với animations + badges | Low | Medium | Không giải quyết vấn đề "không thấy lịch sử dài hạn" |
| **Push notification reminders** thay vì calendar | Medium | High | Bổ sung tốt nhưng không replace được visual motivation |
| **Badge system riêng** không calendar | Low | Low | Streak calendar là expected pattern trong learning apps |
| **Full Duolingo clone** (social, shop, leaderboard) | Very High | Medium | Scope quá lớn, defocus khỏi core chat feature |

**Selected:** Month grid vì nó giải quyết trực tiếp problem statement (user không thấy lịch sử dài hạn).

## Data Model Changes

### `useProgressStore.ts` — thêm:

```ts
interface ProgressState {
  // ... existing fields
  practiceHistory: Record<string, DayActivity>;  // key = 'YYYY-MM-DD'
  bestStreak: number;
  freezesAvailable: number;        // 0-2
  freezesUsedDates: string[];       // các ngày đã dùng freeze
  lastFreezeGrantMonth: string;     // 'YYYY-MM' để cấp freeze mỗi tháng
}

interface DayActivity {
  date: string;                     // 'YYYY-MM-DD'
  practiceMinutes: number;
  sentencesCount: number;
  status: 'active' | 'freeze' | 'miss';
}
```

### Logic mới trong `addPracticeTime(minutes)`:
1. Ghi `practiceHistory[today]`.
2. Nếu có gap > 1 ngày VÀ gap ≤ 2 ngày VÀ còn freeze → consume freeze cho ngày miss, streak giữ nguyên. **Note:** Freeze chỉ áp dụng cho gap tối đa 2 ngày (không phải vô hạn).
3. Cập nhật `bestStreak = max(bestStreak, streak)`.
4. **Kiểm tra grant freeze:** Nếu `lastFreezeGrantMonth !== currentMonth` → reset `freezesAvailable = 2`, update `lastFreezeGrantMonth`.

## UI Design

### Layout (mobile-first, responsive)

```
┌──────────────────────────────────────────┐
│ 🔥 12        Kỷ lục: 45    ❄ 2 freeze   │  ← Header
│ ngày liên tiếp                            │
├──────────────────────────────────────────┤
│  ‹  Tháng 4, 2026  ›                     │  ← Month nav
│  T2 T3 T4 T5 T6 T7 CN                    │
│  ·  ·  1  2  3  4  5                     │
│  6  7  8  9  10 11 12                    │  ← Month grid
│  13 14 15 16 17 ...                       │     (7×N cells)
├──────────────────────────────────────────┤
│ 🏆 Milestone kế tiếp: 14 ngày (còn 2)    │  ← Milestone bar
│ ████████████░░░░░░░  12/14               │
└──────────────────────────────────────────┘
```

### States của mỗi ô ngày:
- **Active** (đã học): nền cam (#FF6B35), flame icon, text trắng.
- **Today + chưa học**: viền sáng pulse (#FF6B35 50% opacity), animation.
- **Freeze**: nền xanh dương (#4A90D9), snowflake icon.
- **Miss**: nền xám nhạt (#E5E5E5), text muted (#999).
- **Future**: text muted (#CCC), không tương tác, pointer-events: none.
- **Milestone day**: badge ⭐ overlay (day 7, 14, 30...).

### Interaction States

- **Loading**: Hiển thị skeleton thay cho calendar grid.
- **Empty**: New user (0 days) → show "Bắt đầu hành trình học tập!" message.
- **Error**: localStorage fail → show error banner, fallback default state.
- **Partial**: History đang load → progressive reveal.

### Accessibility

- ARIA labels cho từng day cell: `aria-label="Ngày 15, đã học 15 phút"`
- Keyboard navigation: Arrow keys di chuyển, Enter để xem chi tiết.
- Focus indicators: 2px solid outline cho selected day.
- `prefers-reduced-motion`: Disable pulse/confetti animations.
- Non-color indicators: Flame/snowflake icons bổ sung cho color states.

### Responsive Breakpoints

| Breakpoint | Cell size | Header layout |
|------------|-----------|---------------|
| 320-375px | 36px | Stack vertical |
| 376-768px | 44px | Horizontal, compact |
| 769px+ | 48px | Full layout |

**Touch targets:** Tối thiểu 44px cho tất cả interactive elements.

### Animation Spec

- **Day reveal:** Fade-in 200ms ease-out.
- **Pulse border:** Keyframes, 1.5s infinite, `prefers-reduced-motion` check.
- **Confetti:** CSS-only using particles, 1.5s duration, trigger on milestone hit.
- **Month transition:** Slide left/right 300ms ease-in-out.

### Tooltip Implementation

- Dùng Radix UI Popover hoặc custom div với `position: absolute`.
- Content: "Ngày [date] • [minutes] phút • [sentences] câu"
- Delay: 300ms before show, instant hide on mouse leave.

## File Structure

```
src/components/ui/
  StreakCalendar.tsx            ← rewrite, giờ là wrapper
  streak/
    StreakHeader.tsx            ← flame + best + freeze count
    MonthGrid.tsx               ← month view với nav
    DayCell.tsx                 ← single day cell + tooltip
    MilestoneBar.tsx            ← progress bar tới milestone tiếp theo
    milestones.ts               ← [7,14,30,50,100,365] + rewards
    useStreakData.ts            ← hook tổng hợp data từ store theo tháng
```

Tách theo coding-standards.md: mỗi file <200 dòng, logic trong hook.

## Migration

- localStorage đã có của user chỉ có `weeklyActivity`, `streak`, `lastPracticeDate`.
- Migration: khi load store lần đầu với schema mới → khởi tạo `practiceHistory` rỗng, seed `practiceHistory[lastPracticeDate] = 'active'` nếu tồn tại; `bestStreak = streak`, `freezesAvailable = 2`.
- Dùng `version` trong zustand persist để tự migrate.
- **Migration logic detail:**
  1. Nếu `weeklyActivity` tồn tại → convert các ngày true trong tuần qua thành `practiceHistory` entries
  2. Nếu `lastPracticeDate` tồn tại → set `practiceHistory[lastPracticeDate].status = 'active'`

## Partialize Implementation

```ts
// Trong useProgressStore.ts
partialize: (state: ProgressState): Partial<ProgressState> => {
  // Chỉ giữ 365 ngày gần nhất
  const entries = Object.entries(state.practiceHistory)
    .sort(([a], [b]) => b.localeCompare(a)) // Sort DESC by date
    .slice(0, 365);
  
  return {
    practiceHistory: Object.fromEntries(entries),
    streak: state.streak,
    bestStreak: state.bestStreak,
    freezesAvailable: state.freezesAvailable,
    lastPracticeDate: state.lastPracticeDate,
  };
}
```

## Error Handling Strategy

- **localStorage parse fail:** Wrap persist config với try-catch middleware, log error, fallback default state.
- **localStorage quota exceeded:** Catch quota error, oldest entries bị dropped, retry.
- **Debug mode:** Set `localStorage.setItem('debug', 'true')` để enable verbose logging.
- **Error boundary:** React error boundary wrapping StreakCalendar component.

## Implementation Steps

1. **Store** — mở rộng `useProgressStore.ts` với history + freeze + bestStreak + migration. Unit-test cơ bản qua console.
2. **milestones.ts** — danh sách milestone + helper `getNextMilestone(streak)`.
3. **useStreakData.ts** — hook: input `monthOffset`, output `{ days: DayActivity[], monthLabel, canGoNext }`.
4. **DayCell.tsx** — presentational, nhận status + date + stats, render tooltip (Radix hoặc custom).
5. **MonthGrid.tsx** — render 6-7 tuần cho tháng hiện tại, với prev/next buttons.
6. **StreakHeader.tsx** — hiển thị current streak, best streak, freeze count.
7. **MilestoneBar.tsx** — progress bar animated tới milestone kế tiếp.
8. **StreakCalendar.tsx** — compose tất cả, giữ API cũ để `page.tsx` không đổi.
9. **Animation** — framer-motion cho day reveal, confetti khi hit milestone (dùng `canvas-confetti` nếu được phép add dep, không thì CSS).
10. **QA** — test: streak 0, streak 1, gap + freeze, month nav, milestone hit, mobile 375px.

## Test Coverage

### Unit Tests (Vitest/Jest)

1. **Store logic (`useProgressStore.ts`)**:
   - `addPracticeTime()`: streak tăng khi practice liên tiếp
   - `addPracticeTime()`: streak reset về 1 khi gap > 1 ngày
   - Freeze consume: giảm `freezesAvailable` khi gap + còn freeze
   - `bestStreak` update: max(current, best) sau mỗi practice
   - Migration: data cũ (`weeklyActivity`, `streak`, `lastPracticeDate`) migrate đúng
   - localStorage parse fail: fallback về default state

2. **Hook (`useStreakData.ts`)**:
   - Trả về đúng `days` cho month offset
   - `canGoNext` = false khi offset = 0
   - `canGoNext` = true khi offset < 0
   - `monthLabel` format đúng ("Tháng 4, 2026")

3. **Helper (`milestones.ts`)**:
   - `getNextMilestone(5)` → 7, còn 2 ngày
   - `getNextMilestone(7)` → 14, vừa đạt 7
   - `getNextMilestone(365)` → null (max milestone)

### Integration Tests

- **StreakCalendar render**: hiển thị đúng current streak + best streak + freeze count
- **Month navigation**: prev/next tháng, giới hạn 6 tháng
- **DayCell states**: active (cam), freeze (xanh), miss (xám), today (pulse border)
- **MilestoneBar**: progress % đúng, milestone badge hiển thị ngày 7/14/30...

### Test Commands

```bash
# Run unit tests
npm run test -- --run src/stores/__tests__/useProgressStore.test.ts
npm run test -- --run src/components/ui/streak/__tests__/useStreakData.test.ts
npm run test -- --run src/components/ui/streak/__tests__/milestones.test.ts
```

## Risks & Edge Cases

- **Timezone**: dùng local date YYYY-MM-DD consistent với logic hiện tại trong store. Cẩn thận lúc qua nửa đêm. **Mitigation:** Dùng `new Date().toISOString().split('T')[0]` thay vì custom format để tránh timezone offset mismatch.
- **Freeze consume**: chỉ trigger khi user quay lại học sau gap — không auto consume khi user không mở app.
- **Persist size**: `practiceHistory` có thể phình to; giới hạn giữ 365 ngày gần nhất trong `partialize`. **Mitigation:** Implement `partialize` để slice chỉ giữ latest 365 entries.
- **Migration backwards-compat**: user cũ không được mất streak hiện tại.
- **localStorage parse fail**: nếu data bị corrupt hoặc JSON.parse fail → fallback về default state, log error. **Mitigation:** Wrap `persist` config với try-catch trong middleware.

## Open Questions

1. ~~Có cần sync `practiceHistory` lên Supabase không?~~ → **Deferred**: phiên này chỉ localStorage.
2. Freeze cấp 2/tháng có đủ không? → **Confirmed**: Default 2/tháng, revisit sau user feedback.
3. ~~Có cho phép user "buy" freeze bằng điểm trong tương lai không?~~ → **Out of scope**.
4. Confetti animation — add `canvas-confetti` (~6KB) hay CSS-only? → **Decided**: CSS-only animation (tránh thêm dependency mới).

## Acceptance Criteria

- [ ] Lịch tháng hiển thị đúng ngày đã học (dựa trên `practiceHistory`).
- [ ] Điều hướng prev/next month smooth, giới hạn 6 tháng về trước.
- [ ] Best streak hiển thị đúng, không giảm khi streak hiện tại reset.
- [ ] Freeze auto-consume khi gap 1 ngày và còn freeze.
- [ ] Milestone bar + animation khi đạt 7/14/30/... ngày.
- [ ] Tooltip hiển thị phút + câu đã học.
- [ ] Responsive 375px → 1440px, không overflow.
- [ ] User cũ (đã có streak) không bị mất data sau migration.
- [ ] No TS errors, no `any`, file <200 dòng.

## Next Steps

1. ~~User review plan này, chốt open questions (đặc biệt câu 1, 3, 4).~~ → **Resolved**: Open questions đã được auto-decided trong review.
2. Implement theo 10 bước trên + viết tests theo Test Coverage section.
3. Chạy `/qa` + `/browse` để dogfood trước khi `/ship`.
