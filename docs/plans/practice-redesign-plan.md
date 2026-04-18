# Plan: Practice Section Redesign

**Date:** 2026-04-16
**Branch:** master
**Status:** APPROVED

## CEO REVIEW FINDINGS

### Mode: SELECTIVE EXPANSION

### Core Problem Confirmed
**Finding & completing lessons** - Users can't find lessons, get confused mid-practice, and abandon sessions.

### Cherry-Picks Accepted
1. **Streak gamification** - Daily/weekly streak system to encourage daily practice
2. **Focus mode** - Hide sidebar and distractions during practice session

### Scope Boundaries

**IN SCOPE:**
- Practice Hub (new)
- Lesson Picker improvements
- Practice Session redesign
- Session Complete screen
- Streak gamification system
- Focus mode toggle

**NOT IN SCOPE:**
- Sentence difficulty levels (deferred to V2)
- Share progress (deferred to V2)
- Achievement badges (deferred to V2)

---

## Problem Statement

The current Practice section lacks logical structure and UX optimization:
- No clear visual hierarchy
- Navigation between lessons is confusing
- No progress indication within a practice session
- No difficulty/mastery indicators at sentence level
- Mixed UI patterns (inconsistent design)
- No clear "completed" state after finishing a lesson
- History and results panels compete for space

## Current Structure

### LessonSelector (Lesson List)
- Level filter (HSK 1-6)
- Topic filter
- Suggested lesson (highlighted)
- Lesson cards showing:
  - Status badge (Not started / In progress / Mastered)
  - HSK level tag
  - Title + description
  - Meta: estimated time, sentence count, mastery %

### PronunciationPractice (Practice Flow)
- Target sentence card with prev/next navigation
- Pinyin + translation display
- Listen button (TTS)
- Waveform display + record button
- Transcript display
- History panel (fills remaining space)
- Results panel (side)

## User Pain Points

1. **Confusing navigation** - Can't easily go back to lesson list mid-practice
2. **No progress visibility** - Don't know how many sentences completed
3. **Cluttered UI** - Too many panels competing for attention
4. **No session summary** - No clear end-state when finishing a lesson
5. **Inconsistent design** - Some components feel outdated

## Proposed Redesign

### New Flow
1. **Practice Hub** (new) - Central dashboard for all practice activities
2. **Lesson Picker** - Improved lesson selection with better categorization
3. **Practice Session** - Focused, distraction-free practice UI
4. **Session Complete** (new) - Summary screen after completing a lesson

### Component Structure

#### 1. Practice Hub
- Quick stats: Today's practice time, streak, accuracy
- Continue last lesson button
- Suggested next lesson
- Recent activity list
- Category quick-access (Tones, Vocabulary, Conversation)

#### 2. Improved Lesson Picker
- Visual progress bars per lesson
- Category tabs instead of dropdown filters
- Search functionality
- Mastery overview

#### 3. Practice Session (Redesigned)
- **Focus Mode** - Hide unnecessary UI elements
- Progress bar showing current sentence / total
- Single sentence view (not multi-panel)
- Swipe navigation (mobile) or keyboard shortcuts
- Clear completion celebration

#### 4. Session Complete
- Score summary
- Areas for improvement
- Suggested next actions
- Share progress option

---

## ENG REVIEW FINDINGS

### Existing Code Leverage

**useProgressStore.ts** already provides:
- ✅ Goals management (addGoal, toggleGoal, removeGoal)
- ✅ Streak tracking (daily/weekly)
- ✅ Practice time tracking
- ✅ LocalStorage persistence

**useLessons.ts** provides:
- ✅ Lesson data with mastery tracking

### Architecture

**New components needed:**
1. `PracticeHub.tsx` - Entry point, shows stats + quick actions
2. `LessonPicker.tsx` - Refactored from LessonSelector  
3. `PracticeSession.tsx` - Redesigned practice flow
4. `SessionComplete.tsx` - Completion screen

**Data flow:**
```
PracticeHub → LessonPicker → PracticeSession → SessionComplete
                    ↓                 ↓
              useLessons        useProgressStore
              useProgressStore (track progress)
```

### Schema

```typescript
// Extend useProgressStore for practice session
interface PracticeSession {
  lessonId: string;
  currentIndex: number;
  totalSentences: number;
  completed: boolean;
  scores: number[];
  startedAt: number;
  completedAt?: number;
}
```

---

### Files To Modify

- `src/components/chat/LessonSelector.tsx` → refactor thành LessonPicker
- `src/components/chat/PronunciationPractice.tsx` → refactor thành PracticeSession
- `src/components/chat/PracticeHub.tsx` - NEW
- `src/components/chat/SessionComplete.tsx` - NEW
- `src/stores/useProgressStore.ts` - Thêm practice session tracking
- `src/app/page.tsx` - Update practice navigation

---

## TEST COVERAGE

**Codepaths cần test:**
1. PracticeHub: Stats display, quick actions
2. LessonPicker: Filter, search, lesson selection
3. PracticeSession: Recording, scoring, navigation
4. SessionComplete: Score calculation, sharing
5. Streak: Daily reset, streak increment

**User flows cần test:**
- Start practice → Complete lesson → See summary
- Navigate away mid-session → Resume
- Complete all sentences → Session complete screen

---

### RESOLVED ISSUES

**Issue 1:** Missing practice session schema - ✅ RESOLVED: Added PracticeSession interface to useProgressStore

**Issue 2:** No clear navigation flow - ✅ RESOLVED: New PracticeHub as entry point

---

## DESIGN REVIEW FINDINGS

### Initial Rating: 4/10
Plan describes WHAT to build but not HOW it looks. Missing visual details.

### DESIGN.md Status
No DESIGN.md exists. Using universal design principles + existing codebase patterns.

### Existing Design Leverage
Existing components to reuse:
- WaveformDisplay (already exists, good)
- PracticeResultPanel (existing)
- PracticeHistoryPanel (existing)
- Framer-motion animations

---

### Pass 1: Information Architecture

**Proposed Flow:**
PracticeHub → LessonPicker → PracticeSession → SessionComplete

**FINDING:** Clear hierarchy but missing "back" navigation paths.
- Need: How to get back from PracticeSession to LessonPicker?
- Need: How to exit SessionComplete?

**DECISION:** Add explicit navigation to plan.

---

### Pass 2: Empty States

**MISSING empty states:**
- PracticeHub with no recent activity → "Bắt đầu hành trình học tiếng Trung!"
- LessonPicker with no lessons matching filter → "Không có bài học nào phù hợp"
- PracticeSession with no sentences → Show error state
- SessionComplete with no scores → Skip to lesson picker

**DECISION:** Add empty state designs.

---

### Pass 3: Interaction States

**Required states:**
- PracticeHub: Hover on cards, loading states
- LessonPicker: Loading lessons, selected state, filtering
- PracticeSession: Recording, processing, success, error states
- SessionComplete: Animations, share button, restart button

**DECISION:** Add interaction states section.

---

### Pass 4: AI Slop Risk

**Risk areas:**
- PracticeHub stats cards → Generic 3-column layout
- LessonPicker grid → Generic card grid
- SessionComplete → Generic completion screen

**Mitigation:**
- Use existing design patterns (rounded-3xl, shadow-sm, ring-1)
- Add unique visual elements (streak visualization, progress rings)
- Focus mode toggle (unique feature)

---

### Pass 5: Design System Alignment

| Element | Pattern |
|---------|---------|
| Cards | `rounded-3xl bg-white shadow-sm ring-1 ring-gray-100` |
| Buttons | `rounded-2xl bg-brand-primary` |
| Progress | `bg-gradient-to-r from-brand-primary to-brand-secondary` |
| Animations | Framer-motion (existing) |

---

### Pass 6: Responsive & Accessibility

**Mobile (<640px):**
- Stack all elements vertically
- Large touch targets (min 44px)
- Bottom navigation hint

**Desktop (>1024px):**
- Full layout with side panels

**Accessibility:**
- ARIA labels for all interactive elements
- Keyboard navigation (arrow keys for sentence navigation)
- Focus indicators
- Screen reader support

---

### Pass 7: Unresolved Decisions

| Decision | Choice |
|----------|--------|
| PracticeSession layout | Split view (results on right) |
| Focus mode behavior | Hide sidebar only |
| Streak display | Numeric only (flame + day count) |

---

## SPECIFIC DESIGN DECISIONS

### PracticeHub Design
```tsx
// Stats cards in row, lessons in grid
<div className="space-y-6">
  <StatsRow />
  <ContinueCard />
  <LessonsGrid />
</div>
```

### LessonPicker Design
- Use tabs for categories (not dropdown filters)
- Progress bar inside each lesson card
- Search input at top

### PracticeSession Design
- Progress bar at top: "Câu 3/10"
- Single sentence focus
- Results panel below or collapsed
- Focus mode: Toggle to hide sidebar

### SessionComplete Design
- Large score display
- Confetti animation
- "Tiếp tục" and "Làm lại" buttons

---

## SUMMARY

| Gap | Severity | Status |
|-----|----------|--------|
| No visual mockups | HIGH | ⚠️ Designer unavailable |
| Missing empty states | HIGH | 🔧 Added to plan |
| No interaction states | MEDIUM | 🔧 Added to plan |
| No responsive spec | MEDIUM | 🔧 Added to plan |
| No a11y spec | MEDIUM | 🔧 Added to plan |
| Unresolved decisions | HIGH | ✅ Resolved |

---

## GSTACK REVIEW REPORT

| Review | Trigger | Why | Runs | Status | Findings |
|--------|---------|-----|------|--------|----------|
| CEO Review | `/plan-ceo-review` | Scope & strategy | 1 | ✅ PASSED | Cherry-picks: Streak gamification, Focus mode |
| Eng Review | `/plan-eng-review` | Architecture & tests | 1 | ✅ PASSED | Added schema, resolved issues |
| Design Review | `/plan-design-review` | UI/UX gaps | 1 | ✅ PASSED | All 7 passes completed, decisions resolved |

**VERDICT: APPROVED FOR IMPLEMENTATION**
