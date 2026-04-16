# Kế hoạch cải thiện hệ thống luyện phát âm tiếng Trung

## 1. Context & Problem Statement

**Project:** chinese-chat - Web app luyện phát âm và giao tiếp tiếng Trung
**Current state:** Người dùng có thể luyện hội thoại tự do với AI, nhưng THIẾU:
- Bài học có cấu trúc từ cơ bản đến nâng cao
- Hệ thống đánh giá phát âm dựa trên chuẩn pinyin (4 thanh điệu, tone sandhi, initials, finals)
- Đề xuất bài học thích nghi theo điểm yếu của người dùng
- Giao diện hiển thị tiến độ và thành tích

**User requirements:**
- Tập trung cải thiện trải nghiệm người dùng (UX)
- Ưu tiên: hướng dẫn luyện tập có cấu trúc
- Đánh giá phát âm dựa trên: 4 thanh điệu chính (平上去入), quy tắc thay đổi thanh điệu (tone sandhi), phụ âm và finals chính xác, nhịp độ và ngắt cú

---

## 2. Proposed Solution

### 2.1 Cấu trúc bài học (Lesson Structure)

Mỗi bài học (`Lesson`) bao gồm:

| Trường | Mô tả |
|--------|-------|
| `id` | Mã duy nhất (ví dụ: `lesson-01`) |
| `title` | Tên ngắn gọn |
| `description` | Mô tả mục tiêu bài |
| `topics` | Chủ đề giao tiếp (tùy chọn) |
| `focus` | Nhóm âm trọng điểm `{initials: [], finals: []}` |
| `toneRules` | Quy tắc thanh điệu trong bài |
| `examples` | Mảng các từ/câu luyện tập |
| `difficulty` | Mức độ (1-5) |
| `prerequisiteIds` | Bài học trước đó |
| `estimatedTime` | Thời gian ước tính (phút) |

### 2.2 Tổ chức bài học theo nhiều chiều

1. **Theo âm vị (Initials):** b, p, m, f | d, t, n, l | g, k, h | j, q, x | zh, ch, sh, r | z, c, s
2. **Theo cuối âm (Finals):** a-series, o-series, e-series, i-series, u-series, ü-series, nasal finals
3. **Theo chủ đề giao tiếp:** chào hỏi, giới thiệu, ăn uống, mua sắm, du lịch...
4. **Theo độ khó tăng dần:** âm đơn → âm kép → cụm từ → câu ngắn

### 2.3 Luồng học tập thích nghi (Adaptive Learning)

1. **Khởi tạo:** Người dùng bắt đầu với bài học difficulty=1
2. **Đánh giá sau mỗi lần luyện:** accuracyScore, toneScore, fluencyScore, rhythmScore
3. **Cập nhật mastery:** Mỗi âm vị/final/tone có mức thành thạo (0-100)
4. **Gợi ý bài học tiếp theo:** Thuật toán chọn bài chưa đạt ngưỡng mastery (<80)
5. **Thăng cấp độ khó:** Khi đạt >85 trên tất cả bài trong nhóm

### 2.4 Tích hợp với hệ thống hiện tại

- `PronunciationPractice.tsx` nhận `lessonId` prop
- Khi có `lessonId`, dùng `examples` từ bài học thay cho danh sách cố định
- UI hiển thị: tiêu đề bài học, thanh tiến độ, nút "Bài học tiếp theo"
- Lưu mastery vào localStorage

### 2.5 Cải thiện UX

- **Điều hướng:** Danh sách bài học dạng cây (âm vị → final → chủ đề)
- **Tiến độ:** Mỗi nút hiện trạng thái (⚪ chưa, 🟠 đang học, ✅ đã thành thạo)
- **Thành tích:** Heatmap theo ngày, thống kê thành thạo, huy hiệu (badges)
- **Gợi ý ngữ cảnh:** Toast thông báo sau mỗi lần luyện

---

## 3. Milestones

| Mốc | Mô tả | Ước tính |
|-----|-------|---------|
| M1 | Tạo dữ liệu bài học JSON (~20 bài đầu) | 2 ngày |
| M2 | Tạo service/hook `useLessons` | 2 ngày |
| M3 | Tích hợp lesson vào PronunciationPractice | 3 ngày |
| M4 | Thêm thanh tiến độ và nút chuyển bài | 2 ngày |
| M5 | Mở rộng lịch sử (heatmap, badges) | 3 ngày |
| M6 | Triển khai thuật toán gợi ý thích nghi | 3 ngày |
| M7 | Thêm toast và gợi ý ngữ cảnh | 2 ngày |
| M8 | Kiểm thử cross-browser | 2 ngày |
| M9 | Tài liệu hướng dẫn | 1 ngày |
| M10 | Tổng hợp, sửa lỗi, release | 2 ngày |

**Tổng:** ~22 ngày (~4-5 tuần)

---

## 4. Success Metrics

- Tăng tỷ lệ người dùng hoàn thành ≥1 bài/ngày (+30%)
- Tăng trung bình toneScore sau 2 tuần (+10 điểm)
- Giảm tỷ lệ bỏ sau lần đầu (<15%)

---

## 5. Out of Scope

- Thay đổi backend API đánh giá phát âm (giữ nguyên)
- Tích hợp thanh toán hoặc auth mới
- Ứng dụng mobile native (chỉ web)

---

## 6. Dependencies

- Next.js 14+ (hiện tại đang dùng)
- Framer Motion (cho animations)
- localStorage cho persistence
- Web Speech API cho nhận dạng giọng nói

---

## 9. Developer Experience Requirements

### 9.1 Getting Started (Target: < 3 min to first lesson)

| Step | Action | UI Element |
|------|--------|-----------|
| 1 | Land on app | Dashboard with lesson categories |
| 2 | See available lessons | Lesson grid/categorized list |
| 3 | Click "Start" on first lesson | Immediate practice mode |

**TTHW Goal:** 3 clicks, < 60 seconds

### 9.2 Error Handling for Developers

| Error State | Developer Message | Action |
|-------------|-------------------|--------|
| Mic permission denied | "Need mic access for pronunciation practice. Click Settings → Allow microphone" | Link to browser settings |
| Speech recognition unsupported | "Your browser doesn't support speech recognition. Try Chrome or Edge." | Show browser recommendation |
| localStorage full | "Storage full. Clear old practice history to continue." | Show storage management UI |
| No lessons loaded | "No lessons available. Check back later or create custom lesson." | Show empty state with guidance |

### 9.3 Lesson Playground/Demo

> **NOT IN SCOPE** - Deferred to future phase

Future enhancement: One-click demo lesson without login/browser permission.

### 9.4 CLI/Developer API (NOT IN SCOPE)

No CLI planned for v1. Consider for future if users want programmatic access.

### 9.5 Developer Onboarding Flow

```
NEW DEVELOPER JOURNEY
=====================
1. Dashboard → See lesson categories (Beginner, Intermediate, Advanced)
2. Click category → See filtered lessons
3. Click lesson → Practice mode with examples
4. Speak → Get pronunciation feedback
5. View score → See areas to improve
6. Next lesson suggested based on weak points
```

### 9.6 Lesson Versioning

Add to lesson JSON:
```json
{
  "id": "lesson-01",
  "version": "1.0.0",
  "lastUpdated": "2026-04-15",
  "compatibility": ">=1.0.0"
}
```

---

## 8. Engineering Requirements

### 8.1 Data Architecture

| Concern | Solution |
|---------|---------|
| Lesson data | Static JSON in `src/data/lessons.json` |
| Mastery storage | Wrapper around localStorage in `src/lib/masteryStorage.ts` |
| State management | React Context (`LessonContext`) - tận dụng existing store pattern |
| No backend changes | Keep existing pronunciation API |

### 8.2 File Structure

```
src/
├── data/
│   └── lessons.json          # Lesson catalog (20 bài đầu)
├── hooks/
│   └── useLessons.ts        # Lesson selection + adaptive logic
├── components/
│   ├── lesson/
│   │   ├── LessonSelector.tsx
│   │   ├── LessonCard.tsx
│   │   └── LessonEmptyState.tsx
│   └── progress/
│       ├── ProgressHeatmap.tsx
│       └── AchievementBadges.tsx
└── lib/
    └── masteryStorage.ts      # localStorage wrapper
```

### 8.3 Test Coverage Requirements

| Component | Test Type | Priority |
|-----------|-----------|----------|
| `useLessons` hook | Unit | Required |
| Mastery calculation | Unit | Required |
| Lesson selector UI | Component | Required |
| Adaptive algorithm | Unit | Required |
| Mastery persistence | Integration | Nice to have |

### 8.4 Error Handling

| Failure State | Handling |
|---------------|----------|
| localStorage full | Graceful degradation, warn user |
| Invalid lesson JSON | Fail fast with error boundary |
| Speech API unavailable | Show fallback UI with instructions |

### 8.5 CI/CD (NOT IN SCOPE)

> Deployment pipeline deferred to future phase.
> Current: Manual deploy via `npm run build && npm run start`

---

## 7. Design Requirements (RATING: 5/10 → 7/10)

### 7.1 Empty States

| State | Design | Component |
|-------|--------|-----------|
| No lessons | Warm welcome + "Browse Lessons" CTA | `LessonEmptyState.tsx` |
| Loading | Skeleton loader with shimmer | `LessonSkeleton.tsx` |
| Search empty | "No results for '[query]'" + clear search | `SearchEmpty.tsx` |
| First time user | Onboarding tooltip + primary lesson highlight | `FirstTimeTooltip.tsx` |

### 7.2 Visual Hierarchy

**Lesson Selection Screen:**
1. ~~Title + difficulty badge~~ → 2. ~~Start button~~ → 3. ~~Progress indicator~~ → 4. ~~Mastery status~~

**Practice Screen:**
1. Target text (largest) → 2. Pinyin → 3. Translation → 4. Mic/Play controls → 5. Score panel

### 7.3 Visual Design System

| Element | Spec |
|---------|------|
| Font | `Geist` (existing) + Chinese fallback |
| Primary color | `#6366F1` (indigo-500) |
| Success | `#22C55E` (green-500) |
| Error | `#EF4444` (red-500) |
| Progress bar | Gradient `#6366F1` → `#8B5CF6` |
| Spacing | 4px base (0.25rem), 16px card padding |

### 7.4 Edge Cases

- **Mic denied**: Show permission denied modal with "Open Settings" button
- **Network offline**: Show offline banner + "Practice Offline" mode
- **Speech timeout (10s)**: Auto-stop + "Try again or speak slower" prompt
- **No audio detected**: "No speech detected. Try speaking closer to mic."

### 7.5 Responsive Breakpoints

| Breakpoint | Layout |
|-----------|-------|
| `<640px` | Single column, stacked cards |
| `640-1024px` | 2-column grid |
| `>1024px` | 3-column + sidebar |

### 7.6 Accessibility

- Keyboard nav: Tab through lesson cards, Enter to select
- Screen reader: `aria-label` on all interactive elements
- Focus visible: `ring-2 ring-primary-500` on focus
- Color contrast: WCAG AA minimum (4.5:1 for text)
- Touch targets: Minimum 44x44px