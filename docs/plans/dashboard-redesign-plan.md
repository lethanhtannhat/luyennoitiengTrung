# Plan: Dashboard Redesign

**Date:** 2026-04-16
**Branch:** master
**Status:** DESIGN_APPROVED

## Problem Statement

The current dashboard works, but user wants a new layout focused on "Goals + Progress" instead of the current structure.

## Current Dashboard Structure (Existing)
- FeaturedBanner (hero with "Start Chatting" CTA)
- Stats Row: HSK Level, Active Sessions, Streak
- Topic Grid: 6 topic buttons
- Sessions Grid: Previous chat sessions
- Right sidebar: Profile + Progress + Study Tip

## User Requirements

1. **New layout structure:** "Goals + progress" as main focus
2. **Rejecting mockup:** User said the mockup I showed looks worse than the current version

## PROPOSED LAYOUT (Goals-First)

### Section 1: Daily Goals (TOP - PRIMARY)
- Large header: "Hôm nay" (Today)
- Checklist with 3-5 daily tasks
- Progress bar showing completion
- Motivational subtitle
- **Empty state:** "Hãy tạo mục tiêu đầu tiên của bạn!" (when no goals)

### Section 2: Progress Stats (SECOND)
- Three cards: Practice Time, Sentences, Accuracy
- Each with goal comparison (e.g., "15m of 30m goal")
- Trending indicator (+5% this week)

### Section 3: Weekly Streak (THIRD)
- 7-day visual calendar
- Current streak count: "3 ngày liên tiếp"
- Active days highlighted

### Section 4: Quick Actions (FOURTH)
- Large action buttons: Practice, Chat, Lessons

## What To Build

1. Keep existing components structure in `DashboardComponents.tsx`
2. Add new components:
   - GoalsList: Daily goals checklist
   - StreakCalendar: Weekly streak visual
   - ProgressCardV2: Enhanced progress cards with progress bars
3. Update `page.tsx` to use new layout

## Open Questions

- Where does user data (goals, progress) get stored?
- How to track daily goal completion?
- Is this for MVP or V2?

## Next Steps

1. Confirm plan
2. Implement new dashboard layout
3. Deploy

## Files To Modify

- `src/components/ui/DashboardComponents.tsx` - Add GoalsList, StreakCalendar + extend StatCard with progress bar
- `src/components/ui/RightSidebarComponents.tsx` - Extend ProgressChart for new stats
- `src/app/page.tsx` - Update dashboard layout
- `src/stores/useProgressStore.ts` - NEW: Progress/goals persistence

### Issue 1A: Missing Store Schema
The plan references creating `useProgressStore.ts` but doesn't define what data it stores.

**Options:**
- A) Add schema now — specify exact fields to store
- B) Defer to implementation — developer will figure it out
- C) Use existing useChatStore — add goals to it instead

**RESOLVED**: Added schema above
```typescript
interface DailyGoal {
  id: string;
  text: string;
  completed: boolean;
  completedAt?: Date;
}

interface ProgressState {
  goals: DailyGoal[];
  practiceTimeMinutes: number;
  sentencesCount: number;
  accuracy: number;
  streak: number;
  lastPracticeDate: string; // ISO date
}
```

## Files To Create (3 vs 4 original)

- `src/components/ui/GoalsList.tsx`
- `src/components/ui/StreakCalendar.tsx`

## GSTACK DESIGN REVIEW REPORT

| Review | Trigger | Why | Runs | Status | Findings |
|--------|---------|-----|------|--------|----------|
| CEO Review | `/plan-ceo-review` | Scope & strategy | 1 | ✅ PASSED | Cherry-picks: circular progress ring + achievement badges |
| Eng Review | `/plan-eng-review` | Architecture & tests | 1 | ✅ PASSED | Added store schema |
| Design Review | `/plan-design-review` | UI/UX gaps | 1 | ✅ COMPLETED | All 7 passes completed, 3 decisions resolved |

---

## DESIGN REVIEW FINDINGS

### Step 0: Initial Rating
**Rating: 5/10** — Plan describes WHAT to build but not HOW it looks.

**What a 10 would include:**
- Visual mockups showing exact layout
- Empty state designs for each section
- Interaction states (hover, loading, error, success)
- Responsive behavior at all breakpoints
- Specific design tokens matching existing system

---

### Pass 1: Information Architecture

**Existing structure in codebase:**
- FeaturedBanner (hero)
- Stats Row: HSK Level, Active Sessions, Streak
- Topic Grid: 6 topic buttons
- Sessions Grid: Previous chat sessions
- Right sidebar: Profile + Progress + Study Tip

**Proposed structure in plan:**
1. Daily Goals (TOP - PRIMARY)
2. Progress Stats (SECOND)
3. Weekly Streak (THIRD)
4. Quick Actions (FOURTH)

**FINDING:** Plan replaces existing structure. Need explicit decision.

**RECOMMENDATION:** A) Full redesign — replace all old components with new goals-first layout. B) Enhancement — add new Goals section while keeping existing structure below it.

**DECISION NEEDED:** [User to decide]

---

### Pass 2: Empty States

**Plan mentions:** Only "Hãy tạo mục tiêu đầu tiên của bạn!" for empty goals.

**MISSING empty states:**
- Empty progress stats (no practice data yet) → Show "Bắt đầu luyện tập để theo dõi tiến độ!"
- Empty streak calendar (first week) → Show "Hoàn thành bài học đầu tiên để bắt đầu streak!"
- Empty quick actions → Not needed (actions are always available)

**DECISION:** Add empty states to Progress Stats and Streak Calendar sections.

---

### Pass 3: Interaction States

**Plan has:** NONE defined.

**REQUIRED interaction states:**
- Goals checklist: hover (slight lift), checked (checkmark animation with confetti)
- Progress cards: hover (shadow increase), loading (skeleton pulse)
- Streak days: hover (scale up), completed (highlight + glow)
- Action buttons: hover (scale + color shift), active (press down), disabled (grayed)

**DECISION:** Add interaction states section to plan.

---

### Pass 4: AI Slop Risk

**Risk areas identified:**
1. Progress stats cards → Risk: generic "3-column stats" SaaS pattern
2. Quick actions → Risk: generic icon grid

**Mitigation:**
- Use existing StatCard pattern with progress bars (already in codebase)
- Make Quick Actions visually distinct: large buttons with icons + labels, not icon-only grid
- Circular progress ring (from cherry-pick) creates visual uniqueness

**DECISION:** Add visual uniqueness requirements to plan.

---

### Pass 5: Design System Alignment

**Existing design tokens from codebase:**

| Element | Existing Pattern |
|---------|-----------------|
| Cards | `rounded-3xl bg-white shadow-sm ring-1 ring-gray-100` |
| Buttons | `rounded-2xl bg-brand-primary text-white` |
| Typography | `text-xl font-bold` for headings, `text-sm font-medium` for labels |
| Spacing | `p-6`, `gap-4`, `space-y-10` |
| Animations | `framer-motion` with `motion.div`, scale on hover |
| Progress bars | Gradient from brand-primary to brand-secondary |

**DECISION:** All new components MUST use these exact tokens.

---

### Pass 6: Responsive & Accessibility

**Plan mentions:** NONE.

**REQUIRED:**

| Breakpoint | Layout |
|------------|--------|
| Mobile (<640px) | Single column stack |
| Tablet (640-1024px) | 2-column for stats |
| Desktop (>1024px) | Full layout |

**Accessibility requirements:**
- Keyboard navigation for goals checklist (tab + space to toggle)
- ARIA labels for progress indicators (`aria-valuenow`, `aria-valuemin`, `aria-valuemax`)
- Screen reader announcements for goal completion
- Focus visible states on all interactive elements
- Touch targets minimum 44x44px on mobile

**DECISION:** Add responsive + a11y section to plan.

---

### Pass 7: Unresolved Decisions

1. **Data persistence:** Where do goals/progress data come from?
   - Option A: LocalStorage (MVP, no auth required)
   - Option B: Backend API (V2, requires auth)

2. **Goal completion tracking:**
   - Option A: Manual toggle (user clicks checkbox)
   - Option B: Auto-tracked from completed lessons/chats

3. **Full redesign vs enhancement:**
   - Option A: Full replace — Goals-first layout replaces ALL old components
   - Option B: Hybrid — Goals section added ABOVE existing structure

---

## DESIGN DECISIONS (CONFIRMED)

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Data storage | LocalStorage | MVP, no auth required |
| Goal tracking | Manual toggle | Simple, immediate user feedback |
| Layout scope | Hybrid | Add Goals at top, keep existing structure |

### Implementation Notes

**LocalStorage schema:**
```typescript
interface LocalStorageData {
  goals: DailyGoal[];
  progress: {
    practiceTimeMinutes: number;
    sentencesCount: number;
    accuracy: number;
    lastPracticeDate: string;
  };
  streak: number;
}
```

**Manual toggle flow:**
1. User clicks checkbox → toggle `completed` state
2. Show confetti animation on completion
3. Update progress bar immediately
4. Save to LocalStorage on every change

**Hybrid layout order:**
1. Daily Goals (NEW - PRIMARY)
2. Progress Stats (NEW - SECOND)
3. Weekly Streak (NEW - THIRD)
4. FeaturedBanner (EXISTING - unchanged)
5. Stats Row (EXISTING - unchanged)
6. Topic Grid (EXISTING - unchanged)
7. Sessions Grid (EXISTING - unchanged)

---

## SPECIFIC DESIGN DECISIONS (Added to Plan)

### Goals Section Design
```tsx
// Match existing patterns exactly
<div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
  <h3 className="text-xl font-bold text-text-main mb-4">Hôm nay</h3>
  {/* Goal items with checkbox */}
</div>
```

### Progress Cards Design (Enhanced StatCard)
- Add progress bar showing goal completion (e.g., "15m of 30m goal")
- Use existing gradient: `bg-gradient-to-r from-brand-primary to-brand-secondary`

### Streak Calendar Design
- 7-day horizontal row
- Completed days: `bg-brand-primary text-white`
- Missed days: `bg-gray-100 text-text-muted`
- Today: `ring-2 ring-brand-secondary`

### Empty State Design (ALL sections)
```tsx
// Use warm, encouraging tone
<div className="text-center py-8">
  <span className="text-4xl mb-4 block">🎯</span>
  <p className="text-text-main font-medium">Hãy tạo mục tiêu đầu tiên của bạn!</p>
  <button className="mt-4 ...">Tạo mục tiêu</button>
</div>
```

### Interaction States
- Hover: `whileHover={{ scale: 1.02, y: -2 }}`
- Checked: `whileTap={{ scale: 0.95 }}` + confetti
- Loading: Skeleton with `animate-pulse`

---

## SUMMARY

| Gap | Severity | Status |
|-----|----------|--------|
| No visual mockups | HIGH | ⚠️ Designer unavailable |
| Missing empty states | HIGH | 🔧 Added to plan |
| No interaction states | HIGH | 🔧 Added to plan |
| No responsive spec | MEDIUM | 🔧 Added to plan |
| No a11y spec | MEDIUM | 🔧 Added to plan |
| AI slop risk | MEDIUM | ⚠️ Mitigated with design decisions |
| Unresolved decisions | HIGH | ❓ Need user input |

**VERDICT:** Plan needs user input on 3 unresolved decisions before implementation can proceed.